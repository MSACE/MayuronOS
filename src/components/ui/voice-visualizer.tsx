"use client";

import { motion } from "framer-motion";
import { Mic, MicOff, Volume2, X, Sparkles } from "lucide-react";

interface VoiceVisualizerProps {
  isListening: boolean;
  isSpeaking: boolean;
  frequencies: number[];
  transcript: string;
  interimTranscript: string;
  onStop: () => void;
  onSend: (text: string) => void;
}

export function VoiceVisualizer({
  isListening,
  isSpeaking,
  frequencies,
  transcript,
  interimTranscript,
  onStop,
  onSend,
}: VoiceVisualizerProps) {
  if (!isListening && !isSpeaking) return null;

  const currentSpeech = `${transcript} ${interimTranscript}`.trim();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 w-full max-w-lg px-4"
    >
      <div className="rounded-[28px] bg-[#070709]/95 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.08)] backdrop-blur-2xl border border-white/[0.08]">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.04]">
          <div className="flex items-center gap-2">
            <div className="grid size-6 place-items-center rounded-full bg-[#49F112]/20 text-[#49F112]">
              {isListening ? (
                <Mic className="size-3.5 animate-pulse" />
              ) : (
                <Volume2 className="size-3.5 animate-pulse" />
              )}
            </div>
            <span className="font-heading text-[13px] font-semibold text-white">
              {isListening ? "Listening..." : "Speaking..."}
            </span>
          </div>

          <button
            onClick={onStop}
            className="grid size-6 place-items-center rounded-full bg-white/[0.05] text-zinc-400 hover:bg-white/[0.1] hover:text-white transition-all"
          >
            <X className="size-3" />
          </button>
        </div>

        {/* Live Audio Frequency Waveform */}
        <div className="flex items-center justify-center gap-1.5 py-4 h-14">
          {frequencies.map((freq, i) => {
            const height = Math.max(6, Math.min(48, Math.round(freq * 52)));
            return (
              <motion.div
                key={i}
                animate={{ height }}
                transition={{ duration: 0.05 }}
                className="w-1.5 rounded-full bg-gradient-to-t from-[#49F112] via-[#00C3FF] to-[#A855F7]"
                style={{
                  opacity: Math.max(0.3, freq),
                  boxShadow: freq > 0.4 ? "0 0 8px rgba(73, 241, 18, 0.4)" : "none",
                }}
              />
            );
          })}
        </div>

        {/* Live Transcript Display */}
        {currentSpeech && (
          <div className="rounded-[18px] bg-white/[0.03] p-3 mb-3 border border-white/[0.03]">
            <p className="font-sans text-[13px] text-zinc-200 leading-relaxed italic">
              "{currentSpeech}"
            </p>
          </div>
        )}

        {/* Bottom Actions */}
        {isListening && (
          <div className="flex items-center justify-between pt-1">
            <span className="font-mono text-[10px] text-zinc-500 flex items-center gap-1">
              <Sparkles className="size-2.5 text-[#49F112]" /> Voice input
            </span>

            <div className="flex items-center gap-2">
              <button
                onClick={onStop}
                className="rounded-full bg-white/[0.05] px-3 py-1 font-mono text-[11px] text-zinc-400 hover:text-white hover:bg-white/[0.1] transition-all"
              >
                Cancel
              </button>
              {currentSpeech && (
                <button
                  onClick={() => onSend(currentSpeech)}
                  className="rounded-full bg-[#49F112] px-4 py-1 font-heading text-[12px] font-semibold text-black hover:bg-[#49F112]/90 transition-all shadow-[0_0_15px_rgba(73,241,18,0.3)]"
                >
                  Send
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
