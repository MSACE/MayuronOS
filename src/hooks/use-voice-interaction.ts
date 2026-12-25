"use client";

import { useState, useEffect, useRef, useCallback } from "react";

/**
 * ==============================================================================
 * 🎙️ Session 8: Voice Interaction & Audio Synthesis Engine
 * ==============================================================================
 *
 * Full-duplex speech engine:
 * 1. Web Speech Recognition (STT): In-browser real-time transcription with interim streaming.
 * 2. Web Speech Synthesis (TTS): Low-latency neural speech playback with voice selection.
 * 3. Web Audio API Analyser: Generates real-time 32-bin frequency waveform data
 *    for reactive audio visualizations.
 */

export interface VoiceState {
  isListening: boolean;
  isSpeaking: boolean;
  transcript: string;
  interimTranscript: string;
  audioFrequencies: number[];
  error: string | null;
  supported: boolean;
}

export function useVoiceInteraction() {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [audioFrequencies, setAudioFrequencies] = useState<number[]>(new Array(16).fill(0));
  const [error, setError] = useState<string | null>(null);
  const [supported, setSupported] = useState(true);

  const recognitionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // ─── Initialize Speech Recognition ─────────────────────────
  useEffect(() => {
    if (typeof window === "undefined") return;

    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSupported(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      recognition.onstart = () => {
        setIsListening(true);
        setError(null);
      };

      recognition.onresult = (event: any) => {
        let currentInterim = "";
        let finalTranscript = "";

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            currentInterim += event.results[i][0].transcript;
          }
        }

        if (finalTranscript) {
          setTranscript((prev) => (prev ? `${prev} ${finalTranscript}` : finalTranscript));
        }
        setInterimTranscript(currentInterim);
      };

      recognition.onerror = (event: any) => {
        if (event.error !== "no-speech") {
          console.warn("[Voice Recognition Error]:", event.error);
          setError(event.error);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
        stopAudioAnalysis();
      };

      recognitionRef.current = recognition;
    } catch (err: any) {
      console.warn("[Speech Recognition Init Failed]:", err);
      setSupported(false);
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      stopAudioAnalysis();
    };
  }, []);

  // ─── Web Audio API Frequency Analysis ───────────────────────
  const startAudioAnalysis = async () => {
    try {
      if (typeof window === "undefined" || !navigator.mediaDevices) return;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const updateFrequencies = () => {
        analyser.getByteFrequencyData(dataArray);
        // Sample down to 16 normalized values (0.0 to 1.0)
        const samples: number[] = [];
        const step = Math.floor(bufferLength / 16);
        for (let i = 0; i < 16; i++) {
          samples.push(dataArray[i * step] / 255);
        }
        setAudioFrequencies(samples);
        animFrameRef.current = requestAnimationFrame(updateFrequencies);
      };

      updateFrequencies();
    } catch (err) {
      console.warn("[Microphone Stream Error]:", err);
    }
  };

  const stopAudioAnalysis = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    setAudioFrequencies(new Array(16).fill(0));
  };

  // ─── Control Handlers ──────────────────────────────────────
  const startListening = useCallback(async () => {
    if (!recognitionRef.current) return;
    try {
      setTranscript("");
      setInterimTranscript("");
      recognitionRef.current.start();
      await startAudioAnalysis();
    } catch (err) {
      console.warn("[Start Listening Error]:", err);
    }
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    stopAudioAnalysis();
    setIsListening(false);
  }, []);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  // ─── Text to Speech (Neural Synthesis) ─────────────────────
  const speakText = useCallback((text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel(); // Stop ongoing speech

    // Clean markdown and payload markers from spoken text
    const cleanText = text
      .replace(/__GEN_UI_PAYLOAD__[\s\S]*?__END_PAYLOAD__/g, "")
      .replace(/[*#_`~\[\]]/g, "")
      .replace(/\n+/g, " ")
      .trim();

    if (!cleanText) return;

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.05;
    utterance.pitch = 1.0;

    // Pick best English voice available
    const voices = window.speechSynthesis.getVoices();
    const naturalVoice =
      voices.find((v) => v.name.includes("Natural") || v.name.includes("Google") || v.name.includes("Neural")) ||
      voices.find((v) => v.lang.startsWith("en")) ||
      voices[0];

    if (naturalVoice) utterance.voice = naturalVoice;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, []);

  return {
    isListening,
    isSpeaking,
    transcript,
    interimTranscript,
    audioFrequencies,
    error,
    supported,
    startListening,
    stopListening,
    toggleListening,
    speakText,
    stopSpeaking,
    setTranscript,
  };
}
