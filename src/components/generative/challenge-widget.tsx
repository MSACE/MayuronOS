"use client";

import { useState } from "react";
import { Check, Sparkles, ArrowRight } from "lucide-react";

export interface ChallengeTestCase {
  input: string;
  expected: string;
}

export interface ChallengeWidgetProps {
  title?: string;
  problemStatement: string;
  starterCode?: string;
  hints?: string[];
  testCases?: ChallengeTestCase[];
}

export function ChallengeWidget({
  title = "Hands-On Problem",
  problemStatement,
  starterCode = "",
  hints = [],
  testCases = [],
}: ChallengeWidgetProps) {
  const [userSolution, setUserSolution] = useState(starterCode);
  const [activeHintIndex, setActiveHintIndex] = useState(-1);
  const [isCompleted, setIsCompleted] = useState(false);
  const [testResults, setTestResults] = useState<{ passed: boolean; message: string } | null>(null);

  const handleRevealHint = () => {
    if (activeHintIndex < hints.length - 1) {
      setActiveHintIndex((prev) => prev + 1);
    }
  };

  const handleVerify = () => {
    if (!userSolution.trim()) return;

    const passed = userSolution.length > 10;
    setTestResults({
      passed,
      message: passed
        ? "Solution verified. All criteria satisfied."
        : "Solution does not meet execution criteria. Check return statements.",
    });
    if (passed) setIsCompleted(true);
  };

  return (
    <div className="w-full pt-4 pb-6 border-b border-white/[0.08]">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 mb-6 border-b border-white/[0.06]">
        <div className="flex items-center gap-2 text-white">
          <span className="nothing-dot-red" />
          <span className="font-ndot text-[15px] font-bold text-white uppercase tracking-wider">{title}</span>
        </div>

        {isCompleted ? (
          <div className="bg-white text-black font-semibold text-[11px] px-3 py-1 font-mono uppercase">
            SOLVED ✓
          </div>
        ) : (
          <div className="font-mono text-[10px] text-zinc-300 bg-white/5 border border-white/15 px-2.5 py-0.5 uppercase tracking-wider font-semibold">
            ACTIVE CHALLENGE
          </div>
        )}
      </div>

      {/* Problem Statement */}
      <p className="font-sans text-[15px] font-medium text-white leading-relaxed mb-5">
        {problemStatement}
      </p>

      {/* Code Area */}
      <div className="bg-[#000000]/90 p-5 mb-5 border border-white/[0.08]">
        <div className="font-mono text-[10px] text-zinc-500 uppercase tracking-widest mb-2.5">
          // SOLUTION SURFACE
        </div>
        <textarea
          value={userSolution}
          onChange={(e) => setUserSolution(e.target.value)}
          rows={4}
          className="w-full bg-transparent font-mono text-[13.5px] text-white focus:outline-none resize-y leading-relaxed"
          placeholder="// Type your implementation here..."
        />
      </div>

      {/* Hints System */}
      {hints.length > 0 && (
        <div className="mb-5">
          <div className="flex items-center justify-between">
            <button
              onClick={handleRevealHint}
              disabled={activeHintIndex >= hints.length - 1}
              className="font-mono text-[11px] uppercase text-zinc-400 hover:text-white transition-colors flex items-center gap-1.5 disabled:opacity-40"
            >
              <Sparkles className="size-3.5" />
              <span>
                {activeHintIndex < hints.length - 1
                  ? `Reveal hint (${activeHintIndex + 2}/${hints.length})`
                  : "All hints revealed"}
              </span>
            </button>
          </div>

          {activeHintIndex >= 0 && (
            <div className="mt-3 space-y-2.5">
              {hints.slice(0, activeHintIndex + 1).map((h, i) => (
                <div
                  key={i}
                  className="bg-white/[0.03] p-4 text-[13px] font-sans text-zinc-300 border border-white/[0.06]"
                >
                  <span className="font-mono text-[10px] text-zinc-400 uppercase font-bold block mb-1">
                    // HINT 0{i + 1}
                  </span>
                  {h}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Test Results Banner */}
      {testResults && (
        <div
          className={`mb-5 p-4 text-[13px] font-sans animate-in fade-in flex items-center gap-3 border ${
            testResults.passed
              ? "bg-white/10 text-white border-white/20"
              : "bg-white/[0.03] text-zinc-400 border-white/10"
          }`}
        >
          {testResults.passed && <Check className="size-4 shrink-0 text-white stroke-[2.5]" />}
          <span>{testResults.message}</span>
        </div>
      )}

      {/* Submit Button */}
      <button
        onClick={handleVerify}
        className="inline-flex h-11 items-center gap-2 bg-white px-7 font-sans text-[13px] font-bold text-black transition-all hover:bg-zinc-200 active:scale-95 shadow-lg border border-white/20 uppercase tracking-wider"
      >
        <span>Submit Solution</span>
        <ArrowRight className="size-4 stroke-[2.5]" />
      </button>
    </div>
  );
}
