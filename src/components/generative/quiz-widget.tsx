"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  X,
  Sparkles,
  RotateCcw,
  Volume2,
  VolumeX,
  Flame,
  HelpCircle,
  Brain,
  BookmarkPlus,
  ArrowUpRight,
} from "lucide-react";
import {
  recordQuizAttempt,
  saveCardsToRecallDeck,
} from "@/lib/analytics/mastery-engine";

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  level?: 1 | 2 | 3 | number;
  levelLabel?: string;
  keyTakeaway?: string;
  pitfall?: string;
  hint?: string;
}

export interface QuizWidgetProps {
  title?: string;
  topic?: string;
  questions: QuizQuestion[];
  onComplete?: (score: number, total: number, xpEarned: number) => void;
}

export function QuizWidget({
  title = "Knowledge check",
  topic = "Concept Mastery",
  questions = [],
  onComplete,
}: QuizWidgetProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [totalXp, setTotalXp] = useState(0);
  const [streak, setStreak] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [savedToDeck, setSavedToDeck] = useState(false);
  const [answerHistory, setAnswerHistory] = useState<
    { questionIndex: number; selected: number; isCorrect: boolean; xp: number }[]
  >([]);

  // Safety fallback if empty
  const safeQuestions: QuizQuestion[] =
    questions && questions.length > 0
      ? questions
      : [
          {
            question: "What is the primary benefit of type-safe Generative UI?",
            options: [
              "It eliminates the need for any backend server",
              "It ensures runtime LLM payloads match validated React component interfaces",
              "It automatically compresses image files on the GPU",
              "It replaces CSS with raw binary strings",
            ],
            correctIndex: 1,
            explanation:
              "Type-safe Generative UI uses Zod schemas to validate streamed JSON chunks before rendering, preventing client-side crashes.",
            level: 1,
            levelLabel: "Foundation",
            keyTakeaway: "Guarantees zero hydration errors and type-safe streaming.",
            pitfall: "Assuming LLMs always generate syntactically valid JSON without schema guards.",
            hint: "Think about runtime schema validation vs LLM hallucinations.",
          },
        ];

  const currentQ = safeQuestions[currentIndex] || safeQuestions[0];
  const currentLevel = currentQ?.level || Math.min(currentIndex + 1, 3);
  const levelNames = ["Foundation", "Architecture & Analysis", "Deep Mastery & Edge Cases"];
  const levelLabel = currentQ?.levelLabel || levelNames[Math.min(currentLevel - 1, 2)];
  const questionXp = currentLevel === 1 ? 100 : currentLevel === 2 ? 250 : 500;

  // Speech synthesis
  const speakText = useCallback(
    (text: string) => {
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
    },
    [isSpeaking]
  );

  // Handle Option Selection
  const handleSelectOption = (index: number) => {
    if (isAnswered) return;
    setSelectedOption(index);
    setIsAnswered(true);

    const isCorrect = index === currentQ.correctIndex;
    let earnedXp = 0;

    if (isCorrect) {
      earnedXp = questionXp + streak * 50;
      setScore((prev) => prev + 1);
      setStreak((prev) => prev + 1);
      setTotalXp((prev) => prev + earnedXp);
    } else {
      setStreak(0);
    }

    setAnswerHistory((prev) => [
      ...prev,
      { questionIndex: currentIndex, selected: index, isCorrect, xp: earnedXp },
    ]);
  };

  // Move to next question
  const handleNext = () => {
    if (currentIndex + 1 < safeQuestions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
      setShowHint(false);
    } else {
      setIsCompleted(true);
      recordQuizAttempt({
        topic,
        score,
        total: safeQuestions.length,
        xpEarned: totalXp,
      });
      if (onComplete) {
        onComplete(score, safeQuestions.length, totalXp);
      }
    }
  };

  const handleSaveToRecallDeck = () => {
    saveCardsToRecallDeck(
      topic,
      safeQuestions.map((q, idx) => ({
        concept: q.levelLabel ? `${topic} • ${q.levelLabel}` : `${topic} Q${idx + 1}`,
        question: q.question,
        answer: `${q.options[q.correctIndex]} — ${q.explanation}`,
        socraticHint: q.hint,
        difficultyTier: q.level === 3 ? "Mastery" : q.level === 2 ? "Deepening" : "Foundation",
      }))
    );
    setSavedToDeck(true);
  };

  // Restart quiz
  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setShowHint(false);
    setScore(0);
    setTotalXp(0);
    setStreak(0);
    setAnswerHistory([]);
    setIsCompleted(false);
  };

  const progressPercent = Math.round(((currentIndex + 1) / safeQuestions.length) * 100);

  // ─── End-of-Quiz Summary Screen ──────────────────────────────
  if (isCompleted) {
    const accuracy = Math.round((score / safeQuestions.length) * 100);
    const tier =
      accuracy >= 90
        ? { rank: "S", title: "Mastery Architect" }
        : accuracy >= 70
        ? { rank: "A", title: "Proficient Engineer" }
        : { rank: "B", title: "Building Foundation" };

    return (
      <div className="w-full pt-4 pb-6 border-b border-white/[0.08] my-3 animate-in fade-in duration-300">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-white/[0.06]">
          <div className="flex items-center gap-3">
            <span className="nothing-dot-red shrink-0" />
            <div>
              <span className="font-bricolage text-[18px] sm:text-[20px] font-bold text-white uppercase tracking-wider block">
                {topic} Assessment Complete
              </span>
              <span className="font-mono text-[11px] text-zinc-400">
                Rank: {tier.rank} • {tier.title}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={handleSaveToRecallDeck}
              disabled={savedToDeck}
              className={`inline-flex items-center gap-1.5 font-mono text-[11px] transition-colors ${
                savedToDeck ? "text-[#49F112] font-bold" : "text-zinc-300 hover:text-white"
              }`}
            >
              <BookmarkPlus className="size-3.5" />
              <span>{savedToDeck ? "SAVED TO RECALL QUEUE ✓" : "SAVE TO RECALL QUEUE"}</span>
            </button>

            <Link
              href="/analytics"
              className="inline-flex items-center gap-1 font-mono text-[11px] text-[#00C3FF] hover:text-white transition-colors"
            >
              <span>PROGRESS</span>
              <ArrowUpRight className="size-3" />
            </Link>

            <button
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 font-mono text-[12px] text-white hover:text-zinc-300 transition-colors"
            >
              <RotateCcw className="size-3.5" />
              <span>[ RETAKE QUIZ ]</span>
            </button>
          </div>
        </div>

        {/* Fluidic Metrics Row */}
        <div className="divide-y divide-white/[0.06] mb-4">
          <div className="py-3 flex items-center justify-between font-bricolage text-[16px]">
            <span className="text-zinc-500 font-mono text-[11px]">01 // ACCURACY</span>
            <span className="text-white font-bold">{accuracy}% ({score} / {safeQuestions.length} Correct)</span>
          </div>
          <div className="py-3 flex items-center justify-between font-bricolage text-[16px]">
            <span className="text-zinc-500 font-mono text-[11px]">02 // TOTAL XP EARNED</span>
            <span className="text-white font-bold">+{totalXp} XP</span>
          </div>
          <div className="py-3 flex items-center justify-between font-bricolage text-[16px]">
            <span className="text-zinc-500 font-mono text-[11px]">03 // MAX STREAK</span>
            <span className="text-white font-bold">🔥 {streak}</span>
          </div>
        </div>

        {/* Question Breakdown List */}
        <div className="divide-y divide-white/[0.06]">
          {safeQuestions.map((q, idx) => {
            const hist = answerHistory.find((h) => h.questionIndex === idx);
            const passed = hist?.isCorrect;
            return (
              <div
                key={idx}
                className="py-3 flex items-center justify-between text-[15px] font-bricolage"
              >
                <div className="flex items-center gap-3">
                  <span className={`font-mono text-[11px] ${passed ? "text-white" : "text-zinc-500"}`}>
                    0{idx + 1} {"//"}
                  </span>
                  <span className="text-zinc-200 truncate max-w-lg">
                    {q.question}
                  </span>
                </div>
                <span className={`font-mono text-[11px] font-bold ${passed ? "text-white" : "text-zinc-500"}`}>
                  {passed ? `+${hist?.xp} XP` : "0 XP"}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ─── Active Level-Wise Quiz Screen ───────────────────────────
  return (
    <div className="w-full pt-4 pb-6 border-b border-white/[0.08] my-3 animate-in fade-in transition-all">
      {/* Header Topic & Level Indicators */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-3">
          <span className="nothing-dot-red shrink-0" />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bricolage text-[17px] sm:text-[19px] font-bold text-white uppercase tracking-wider">
                {topic}
              </span>
              <span className="font-mono text-[11px] font-semibold text-zinc-400">
                [ LEVEL 0{currentLevel} • {levelLabel} ]
              </span>
            </div>
            <span className="font-mono text-[11px] text-zinc-500">
              +{questionXp} XP {streak > 1 ? `(+${streak * 50} Combo Bonus)` : ""}
            </span>
          </div>
        </div>

        {/* Streaks & Progress */}
        <div className="flex items-center gap-3 font-mono text-[11px]">
          {streak > 0 && (
            <div className="flex items-center gap-1 font-bold text-white">
              <Flame className="size-3.5 text-white" />
              <span>{streak} STREAK</span>
            </div>
          )}

          <div className="text-zinc-400">
            [ 0{currentIndex + 1} {"//"} 0{safeQuestions.length} ]
          </div>
        </div>
      </div>

      {/* Progress Line */}
      <div className="relative mb-5 h-1 w-full overflow-hidden bg-white/[0.06]">
        <motion.div
          className="h-full bg-white"
          initial={{ width: "0%" }}
          animate={{ width: `${progressPercent}%` }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        />
      </div>

      {/* Question & Audio */}
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <h4 className="font-bricolage text-[19px] sm:text-[22px] font-bold text-white leading-snug">
            {currentQ.question}
          </h4>

          <button
            onClick={() => speakText(currentQ.question)}
            className="p-1.5 text-zinc-500 hover:text-white transition-colors shrink-0 mt-0.5"
            title="Read Question Aloud"
          >
            {isSpeaking ? <VolumeX className="size-4 text-white" /> : <Volume2 className="size-4" />}
          </button>
        </div>

        {/* Fluidic Options Stream with Bricolage Grotesque & Larger Font Size */}
        <div className="divide-y divide-white/[0.06] pt-1">
          {currentQ.options.map((option, idx) => {
            const letters = ["A", "B", "C", "D"];
            const isSelected = selectedOption === idx;
            const isCorrect = idx === currentQ.correctIndex;

            let rowClasses = "text-zinc-200 hover:text-white";
            if (isAnswered) {
              if (isCorrect) {
                rowClasses = "text-white font-bold";
              } else if (isSelected) {
                rowClasses = "text-red-400 line-through opacity-80";
              } else {
                rowClasses = "text-zinc-600 opacity-40";
              }
            }

            return (
              <button
                key={idx}
                onClick={() => handleSelectOption(idx)}
                disabled={isAnswered}
                className={`w-full py-3.5 flex items-center justify-between text-left transition-colors font-bricolage text-[16px] sm:text-[17.5px] leading-relaxed ${rowClasses}`}
              >
                <div className="flex items-center gap-3.5">
                  <span className="font-mono text-[12px] text-zinc-500 select-none font-semibold">
                    {letters[idx]} {"//"}
                  </span>
                  {isAnswered && isCorrect && <span className="nothing-dot-white shrink-0" />}
                  <span>{option}</span>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-3 font-mono text-[11px]">
                  {isAnswered && isCorrect && (
                    <span className="text-white flex items-center gap-1 font-bold">
                      <Check className="size-3.5 text-white stroke-[3]" /> CORRECT
                    </span>
                  )}
                  {isAnswered && isSelected && !isCorrect && (
                    <span className="text-red-400 flex items-center gap-1 font-bold">
                      <X className="size-3.5 text-red-400 stroke-[3]" /> INCORRECT
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Expandable Hint */}
        {!isAnswered && currentQ.hint && (
          <div className="pt-1">
            {showHint ? (
              <div className="py-2.5 text-left flex items-start gap-2.5 border-t border-white/[0.04]">
                <Sparkles className="size-4 text-white shrink-0 mt-0.5" />
                <div>
                  <span className="font-mono text-[10px] uppercase font-bold text-zinc-400 block mb-0.5">
                    {"//"} ARCHITECTURAL CLUE
                  </span>
                  <span className="font-bricolage text-[15px] sm:text-[16px] text-zinc-300 leading-relaxed">
                    {currentQ.hint}
                  </span>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowHint(true)}
                className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-500 hover:text-white transition-colors"
              >
                <HelpCircle className="size-3.5" />
                <span>Need a hint?</span>
              </button>
            )}
          </div>
        )}

        {/* Pedagogical Breakdown (Revealed on Answer) */}
        <AnimatePresence>
          {isAnswered && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-3.5 pt-3.5 border-t border-white/[0.06] space-y-2.5 text-left"
            >
              <div className="flex items-center justify-between pb-1 font-mono text-[11px] text-zinc-500 uppercase">
                <div className="flex items-center gap-1.5">
                  <Brain className="size-3.5 text-white" />
                  <span>Pedagogical Analysis</span>
                </div>
                <span>
                  {selectedOption === currentQ.correctIndex
                    ? `+${questionXp} XP Awarded`
                    : "0 XP"}
                </span>
              </div>

              <p className="font-bricolage text-[15.5px] sm:text-[17px] text-zinc-100 leading-[1.8]">
                {currentQ.explanation}
              </p>

              {currentQ.pitfall && (
                <div className="py-1 font-bricolage text-[15px] sm:text-[16px] text-zinc-300">
                  <strong className="text-white font-mono text-[11px] uppercase block mb-0.5">
                    ⚠️ Engineering Pitfall:
                  </strong>
                  {currentQ.pitfall}
                </div>
              )}

              <div className="pt-3">
                <button
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 font-mono text-[13px] text-white hover:text-zinc-300 transition-colors font-bold border-b border-white pb-0.5"
                >
                  <span>
                    {currentIndex + 1 < safeQuestions.length
                      ? "NEXT LEVEL →"
                      : "VIEW FINAL SUMMARY →"}
                  </span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
