"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Volume2,
  VolumeX,
  Flame,
  CheckCircle2,
  Clock,
  Zap,
  Award,
  Layers,
  HelpCircle,
  Keyboard,
  RotateCcw,
} from "lucide-react";

export interface FlashcardItem {
  front: string;
  back: string;
  hint?: string;
  tag?: string;
  keyTakeaway?: string;
}

export interface FlashcardWidgetProps {
  deckTitle?: string;
  cards: FlashcardItem[];
}

export function FlashcardWidget({
  deckTitle = "Active Recall Deck",
  cards = [],
}: FlashcardWidgetProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [streak, setStreak] = useState(0);
  const [masteredCards, setMasteredCards] = useState<Set<number>>(new Set());
  const [feedbackGrade, setFeedbackGrade] = useState<string | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);

  // Safety fallback if no cards passed
  const safeCards = cards.length > 0 ? cards : [
    {
      front: "What is Active Recall?",
      back: "Actively stimulating memory during the learning process by testing retrieval rather than passively reading.",
      hint: "Retrieval practice vs passive reading",
      tag: "Cognitive Science",
      keyTakeaway: "Increases long-term retention by up to 200%.",
    },
  ];

  const currentCard = safeCards[currentIndex];

  // Speech synthesis for pronunciation
  const speakText = useCallback((text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();
    if (isSpeaking) {
      setIsSpeaking(false);
      return;
    }

    const clean = text.replace(/[`*_~#]/g, "");
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  }, [isSpeaking]);

  // Flip card
  const handleFlip = useCallback(() => {
    setIsFlipped((prev) => !prev);
    setShowHint(false);
  }, []);

  // Next / Previous navigation
  const handleNext = useCallback(() => {
    setIsFlipped(false);
    setShowHint(false);
    setFeedbackGrade(null);
    setCurrentIndex((prev) => (prev + 1) % safeCards.length);
  }, [safeCards.length]);

  const handlePrev = useCallback(() => {
    setIsFlipped(false);
    setShowHint(false);
    setFeedbackGrade(null);
    setCurrentIndex((prev) => (prev - 1 + safeCards.length) % safeCards.length);
  }, [safeCards.length]);

  // SM-2 Active Recall Grading Action
  const handleGrade = useCallback((grade: "again" | "hard" | "good" | "easy", label: string) => {
    setFeedbackGrade(label);

    if (grade === "good" || grade === "easy") {
      setStreak((prev) => prev + 1);
      setMasteredCards((prev) => new Set(prev).add(currentIndex));
    } else {
      setStreak(0);
    }

    setTimeout(() => {
      setFeedbackGrade(null);
      if (currentIndex + 1 >= safeCards.length) {
        setIsCompleted(true);
      } else {
        handleNext();
      }
    }, 450);
  }, [currentIndex, safeCards.length, handleNext]);

  // Keyboard navigation shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      if (["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        handleFlip();
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        handleNext();
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        handlePrev();
      } else if (isFlipped) {
        if (e.key === "1") handleGrade("again", "Review in 1m");
        if (e.key === "2") handleGrade("hard", "Review in 10m");
        if (e.key === "3") handleGrade("good", "Scheduled: 1 Day");
        if (e.key === "4") handleGrade("easy", "Scheduled: 4 Days");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleFlip, handleNext, handlePrev, handleGrade, isFlipped]);

  const progressPercent = Math.round(((currentIndex + 1) / safeCards.length) * 100);

  // Deck Complete Screen
  if (isCompleted) {
    return (
      <div className="w-full overflow-hidden bg-[#050508]/95 p-7 shadow-[0_20px_70px_rgba(0,0,0,0.95)] backdrop-blur-2xl border border-white/[0.08] border-l-2 border-l-[#49F112] text-center animate-in fade-in zoom-in-95 duration-300">
        <div className="mx-auto mb-4 grid size-14 place-items-center bg-[#49F112]/15 border border-[#49F112]/30 shadow-[0_0_25px_rgba(73,241,18,0.3)]">
          <Award className="size-7 text-[#49F112]" />
        </div>

        <h3 className="font-heading text-[20px] font-bold text-white mb-2">
          Deck Complete!
        </h3>
        <p className="font-sans text-[13px] text-zinc-300 max-w-md mx-auto leading-relaxed mb-6">
          You reviewed all {safeCards.length} cards in <span className="text-white font-semibold">{deckTitle}</span>. Your recall decay schedule has been updated.
        </p>

        {/* Stats Bento */}
        <div className="grid grid-cols-3 gap-2.5 max-w-md mx-auto mb-6">
          <div className="bg-white/[0.03] p-3 border border-white/[0.04]">
            <span className="font-mono text-[10px] text-zinc-400 block mb-1">REVIEWED</span>
            <span className="font-heading text-[16px] font-bold text-white">{safeCards.length} Cards</span>
          </div>
          <div className="bg-white/[0.03] p-3 border border-white/[0.04]">
            <span className="font-mono text-[10px] text-zinc-400 block mb-1">MASTERED</span>
            <span className="font-heading text-[16px] font-bold text-[#49F112]">{masteredCards.size} Cards</span>
          </div>
          <div className="bg-white/[0.03] p-3 border border-white/[0.04]">
            <span className="font-mono text-[10px] text-zinc-400 block mb-1">MAX STREAK</span>
            <span className="font-heading text-[16px] font-bold text-[#FFE600]">🔥 {streak}</span>
          </div>
        </div>

        <button
          onClick={() => {
            setIsCompleted(false);
            setCurrentIndex(0);
            setIsFlipped(false);
            setMasteredCards(new Set());
          }}
          className="inline-flex items-center gap-2 bg-white px-6 py-2.5 font-heading text-[13px] font-bold text-black hover:bg-zinc-200 transition-all shadow-lg active:scale-95 border border-white/20"
        >
          <RotateCcw className="size-4" />
          <span>Review Deck Again</span>
        </button>
      </div>
    );
  }

  return (
    <div className="w-full pt-4 pb-6 border-b border-white/[0.08] transition-all">
      {/* Header Deck Info & Streaks */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-3">
          <span className="nothing-dot-red shrink-0" />
          <div>
            <span className="font-ndot text-[15px] font-bold text-white block uppercase tracking-wider">
              {deckTitle}
            </span>
            <span className="font-mono text-[10px] text-zinc-400">
              Active recall · spaced review
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {streak > 0 && (
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-white animate-in fade-in">
              <Flame className="size-3 text-white" />
              <span>{streak} STREAK</span>
            </div>
          )}

          <div className="font-mono text-zinc-400 text-[10px]">
            [ 0{currentIndex + 1} // 0{safeCards.length} ]
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="relative mb-5 h-1 w-full overflow-hidden bg-white/[0.04]">
        <motion.div
          className="h-full bg-white"
          initial={{ width: "0%" }}
          animate={{ width: `${progressPercent}%` }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        />
      </div>

      {/* 3D Motion Perspective Card Container */}
      <div className="relative h-[240px] w-full [perspective:1400px]">
        <motion.div
          className="relative h-full w-full cursor-pointer [transform-style:preserve-3d]"
          animate={{ rotateY: isFlipped ? 180 : 0 }}
          transition={{ duration: 0.55, type: "spring", stiffness: 220, damping: 22 }}
          onClick={handleFlip}
        >
          {/* ─── FRONT FACE (Concept / Question) ──────────────── */}
          <div
            className="absolute inset-0 flex flex-col justify-between py-4 px-2 hover:bg-white/[0.02] transition-colors border-b border-white/[0.08] [backface-visibility:hidden]"
          >
            {/* Front Header */}
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase font-bold text-zinc-400">
                [{currentCard.tag || "Concept Recall"}]
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    speakText(currentCard.front);
                  }}
                  className="grid size-7 place-items-center text-zinc-400 hover:text-white transition-colors"
                  title="Listen to question"
                >
                  {isSpeaking ? <VolumeX className="size-3 text-white" /> : <Volume2 className="size-3" />}
                </button>

                <div className="flex items-center gap-1 font-mono text-[10px] text-zinc-500">
                  <RotateCw className="size-3" />
                  <span>Flip</span>
                </div>
              </div>
            </div>

            {/* Question Text */}
            <div className="my-auto px-2 text-center">
              <p className="font-ndot text-[17px] sm:text-[18px] font-bold text-white leading-snug">
                {currentCard.front}
              </p>

              {currentCard.hint && showHint && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 font-mono text-[11px] text-zinc-300 border-b border-white/20"
                >
                  <Sparkles className="size-3 text-white" />
                  <span>Hint: {currentCard.hint}</span>
                </motion.div>
              )}
            </div>

            {/* Front Footer */}
            <div className="flex items-center justify-between text-zinc-500 font-mono text-[10px]">
              {currentCard.hint ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowHint(!showHint);
                  }}
                  className="text-zinc-400 hover:text-white transition-colors flex items-center gap-1"
                >
                  <HelpCircle className="size-3" />
                  <span>{showHint ? "Hide Hint" : "Reveal Hint"}</span>
                </button>
              ) : (
                <span />
              )}

              <span className="flex items-center gap-1 text-zinc-500">
                <Keyboard className="size-3" />
                <span>Space to flip</span>
              </span>
            </div>
          </div>

          {/* ─── BACK FACE (Explanation & Active Recall) ──────── */}
          <div
            className="absolute inset-0 flex flex-col justify-between py-4 px-2 bg-black hover:bg-white/[0.02] border-b border-white/[0.08] [transform:rotateY(180deg)] [backface-visibility:hidden]"
          >
            {/* Back Header */}
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase font-bold text-zinc-300">
                ✓ Recall Target
              </span>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  speakText(currentCard.back);
                }}
                className="grid size-7 place-items-center text-zinc-400 hover:text-white transition-colors"
                title="Listen to answer"
              >
                {isSpeaking ? <VolumeX className="size-3 text-white" /> : <Volume2 className="size-3" />}
              </button>
            </div>

            {/* Answer & Key Takeaway */}
            <div className="my-auto px-2">
              <p className="font-sans text-[14px] sm:text-[15px] font-medium text-zinc-200 leading-relaxed">
                {currentCard.back}
              </p>

              {currentCard.keyTakeaway && (
                <div className="mt-2.5 pt-2 border-t border-white/[0.06] text-left">
                  <span className="font-mono text-[9px] uppercase text-zinc-400 block font-bold mb-0.5">
                    💡 Key Takeaway:
                  </span>
                  <span className="font-mono text-[11px] text-zinc-300">
                    {currentCard.keyTakeaway}
                  </span>
                </div>
              )}
            </div>

            {/* Grade Feedback Toast */}
            {feedbackGrade && (
              <div className="text-center font-mono text-[11px] font-bold text-white animate-pulse">
                ✓ {feedbackGrade}
              </div>
            )}

            {/* Back Footer Active Recall SM-2 Grading Bar */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="grid grid-cols-4 gap-2 pt-2 border-t border-white/[0.04]"
            >
              <button
                onClick={() => handleGrade("again", "Review in 1m")}
                className="py-1 px-2 text-center border-b border-white/20 hover:border-white transition-colors"
                title="Forgot (Shortcut: 1)"
              >
                <span className="font-mono text-[10px] font-bold text-zinc-400 block">Again</span>
                <span className="font-mono text-[8px] text-zinc-500 block">1 min</span>
              </button>

              <button
                onClick={() => handleGrade("hard", "Review in 10m")}
                className="py-1 px-2 text-center border-b border-white/20 hover:border-white transition-colors"
                title="Hesitant (Shortcut: 2)"
              >
                <span className="font-mono text-[10px] font-bold text-zinc-300 block">Hard</span>
                <span className="font-mono text-[8px] text-zinc-500 block">10 min</span>
              </button>

              <button
                onClick={() => handleGrade("good", "Scheduled: 1 Day")}
                className="py-1 px-2 text-center border-b border-white/20 hover:border-white transition-colors"
                title="Good Recall (Shortcut: 3)"
              >
                <span className="font-mono text-[10px] font-bold text-white block">Good</span>
                <span className="font-mono text-[8px] text-zinc-500 block">1 day</span>
              </button>

              <button
                onClick={() => handleGrade("easy", "Scheduled: 4 Days")}
                className="py-1 px-2 text-center border-b border-white/20 hover:border-white transition-colors"
                title="Instant Recall (Shortcut: 4)"
              >
                <span className="font-mono text-[10px] font-bold text-white block">Mastered</span>
                <span className="font-mono text-[8px] text-zinc-500 block">4 days</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Navigation Footer */}
      <div className="mt-4 flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-mono text-[10px] text-zinc-500">
          <Keyboard className="size-3" />
          <span>Keys: Space (Flip) • 1-4 (Grade) • Arrows (Nav)</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handlePrev}
            className="text-zinc-400 hover:text-white transition-colors p-1"
            title="Previous Card (←)"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            onClick={handleNext}
            className="text-zinc-400 hover:text-white transition-colors p-1"
            title="Next Card (→)"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
