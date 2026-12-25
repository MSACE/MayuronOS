"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Flame,
  MessageSquare,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Eye,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { MasteryHeatmap } from "@/components/analytics/mastery-heatmap";
import {
  getDueRecallCards,
  getMasterySummary,
  getRecallDeck,
  gradeRecallCard,
  MasterySummary,
  removeRecallCard,
  StoredRecallCard,
} from "@/lib/analytics/mastery-engine";

export default function AnalyticsPage() {
  const [summary, setSummary] = useState<MasterySummary>(() => getMasterySummary());
  const [dueCards, setDueCards] = useState<StoredRecallCard[]>(() => getDueRecallCards());
  const [allCards, setAllCards] = useState<StoredRecallCard[]>(() => getRecallDeck());
  const [reviewIndex, setReviewIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);

  const refresh = () => {
    setSummary(getMasterySummary());
    setDueCards(getDueRecallCards());
    setAllCards(getRecallDeck());
  };

  useEffect(() => {
    const id = window.requestAnimationFrame(refresh);
    window.addEventListener("mayuron:progress-updated", refresh);
    return () => {
      window.cancelAnimationFrame(id);
      window.removeEventListener("mayuron:progress-updated", refresh);
    };
  }, []);

  const activeCard = dueCards[reviewIndex] || dueCards[0];

  const handleGrade = (quality: number) => {
    if (!activeCard) return;
    gradeRecallCard(activeCard.id, quality);
    setShowAnswer(false);
    setReviewIndex(0);
    refresh();
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#000000] text-white selection:bg-white selection:text-black">
      {/* ─── Top Header ────────────────────────────────────────────── */}
      <header className="sticky top-0 mx-auto flex h-16 w-full max-w-7xl shrink-0 items-center justify-between px-6 lg:px-12 bg-[#000000]/80 backdrop-blur-2xl z-20 border-b border-white/[0.06]">
        <div className="flex items-center gap-4">
          <BrandLogo size="md" />
          <span className="text-white/15 hidden sm:inline">/</span>
          <span className="hidden sm:inline text-[13px] font-medium text-zinc-400">
            Progress & Recall
          </span>
        </div>

        <nav className="flex items-center gap-5 text-[13px]">
          <Link href="/learn" className="text-zinc-400 hover:text-white transition-colors inline-flex items-center gap-1.5">
            <ArrowLeft className="size-3.5" />
            <span>Studio</span>
          </Link>
          <Link href="/visualize" className="text-zinc-400 hover:text-white transition-colors hidden sm:inline">
            Visualize
          </Link>
          <Link href="/swarm" className="text-zinc-400 hover:text-white transition-colors hidden sm:inline">
            Design Review
          </Link>
        </nav>
      </header>

      {/* ─── Main Viewport ─────────────────────────────────────────── */}
      <main className="flex-1 px-6 py-8 lg:px-12 max-w-7xl mx-auto w-full space-y-10">
        {/* Title Header */}
        <div className="border-b border-white/[0.08] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="nothing-dot-red" />
              <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                Cognitive telemetry & retention
              </span>
            </div>
            <h1 className="font-bricolage text-[32px] font-bold tracking-tight text-white sm:text-[42px]">
              Learning Progress
            </h1>
            <p className="mt-2 max-w-2xl font-bricolage text-[16px] font-normal leading-relaxed text-zinc-400">
              Live tracking of your sessions, quiz scores, and SM-2 spaced repetition queue—stored locally so your recall schedule stays accurate.
            </p>
          </div>

          <Link
            href="/learn"
            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-semibold text-black hover:bg-zinc-200 transition-colors w-fit shrink-0"
          >
            <span>Open Studio</span>
            <ArrowUpRight className="size-4" />
          </Link>
        </div>

        {/* ─── High-Level Metric Stream (Frameless Columns) ──────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-2 border-b border-white/[0.08] pb-8">
          <div className="py-2">
            <div className="flex items-center justify-between text-zinc-400 mb-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Interactions</span>
              <MessageSquare className="size-3.5 text-white" />
            </div>
            <div className="font-ndot text-[30px] sm:text-[36px] font-bold text-white">
              {summary.totalInteractions}
            </div>
            <span className="font-mono text-[11px] text-zinc-400 mt-1 block">
              Questions, quizzes & reviews
            </span>
          </div>

          <div className="py-2">
            <div className="flex items-center justify-between text-zinc-400 mb-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Active streak</span>
              <Flame className="size-3.5 text-[#49F112]" />
            </div>
            <div className="font-ndot text-[30px] sm:text-[36px] font-bold text-white">
              {summary.currentStreakDays} <span className="text-[14px] font-normal text-zinc-500">days</span>
            </div>
            <span className="font-mono text-[11px] text-zinc-400 mt-1 block">
              Longest: {summary.longestStreakDays} days
            </span>
          </div>

          <div className="py-2">
            <div className="flex items-center justify-between text-zinc-400 mb-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Saved sessions</span>
              <BookOpen className="size-3.5 text-white" />
            </div>
            <div className="font-ndot text-[30px] sm:text-[36px] font-bold text-white">
              {summary.sessionCount}
            </div>
            <span className="font-mono text-[11px] text-zinc-400 mt-1 block">
              {summary.totalRecallCards} recall cards saved
            </span>
          </div>

          <div className="py-2">
            <div className="flex items-center justify-between text-zinc-400 mb-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Recall checks</span>
              <CalendarDays className="size-3.5 text-[#00C3FF]" />
            </div>
            <div className="font-ndot text-[30px] sm:text-[36px] font-bold text-white">
              {summary.recallChecksCompleted}
            </div>
            <span className="font-mono text-[11px] text-zinc-400 mt-1 block">
              {summary.retentionVelocity}
            </span>
          </div>
        </div>

        {/* ─── Due for Recall Interactive SM-2 Runner ─────────────── */}
        <section className="py-4 border-b border-white/[0.08] pb-8">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-white/[0.06]">
            <div className="flex items-center gap-2.5">
              <span className="nothing-dot-red" />
              <div>
                <h2 className="font-bricolage text-[20px] font-bold text-white">
                  Due for Active Recall ({dueCards.length})
                </h2>
                <p className="font-bricolage text-[14px] text-zinc-400">
                  Cards scheduled by the SM-2 algorithm right before your memory decays.
                </p>
              </div>
            </div>
            {dueCards.length > 0 && (
              <span className="font-mono text-[11px] text-[#49F112]">
                [ CARD 01 // {String(dueCards.length).padStart(2, "0")} DUE ]
              </span>
            )}
          </div>

          {activeCard ? (
            <div className="space-y-5 py-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-400">
                  <span className="text-[#00C3FF] uppercase font-bold">{activeCard.category}</span>
                  <span>•</span>
                  <span>{activeCard.concept}</span>
                  <span>•</span>
                  <span>Interval: {activeCard.sm2.intervalDays}d</span>
                </div>
                <button
                  onClick={() => {
                    removeRecallCard(activeCard.id);
                    setShowAnswer(false);
                    refresh();
                  }}
                  className="text-zinc-500 hover:text-red-400 transition-colors"
                  title="Remove card from deck"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>

              <p className="font-bricolage text-[20px] sm:text-[22px] font-semibold text-white leading-snug">
                {activeCard.question}
              </p>

              {!showAnswer ? (
                <button
                  onClick={() => setShowAnswer(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-semibold text-black hover:bg-zinc-200 transition-colors"
                >
                  <Eye className="size-4" />
                  <span>Reveal Answer</span>
                </button>
              ) : (
                <div className="space-y-5 pt-4 border-t border-white/[0.06] animate-in fade-in duration-200">
                  <p className="font-bricolage text-[17px] leading-[1.8] text-zinc-100">
                    {activeCard.answer}
                  </p>
                  {activeCard.mnemonic && (
                    <p className="font-mono text-[12px] text-zinc-400">
                      Mnemonic: {activeCard.mnemonic}
                    </p>
                  )}

                  <div className="pt-2">
                    <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500 block mb-3">
                      Rate your recall to update SM-2 schedule:
                    </span>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        onClick={() => handleGrade(1)}
                        className="rounded-full border border-red-400/30 px-4 py-2 font-mono text-[12px] text-red-300 hover:bg-red-400/10 transition-colors"
                      >
                        Again (1d reset)
                      </button>
                      <button
                        onClick={() => handleGrade(3)}
                        className="rounded-full border border-amber-300/30 px-4 py-2 font-mono text-[12px] text-amber-200 hover:bg-amber-300/10 transition-colors"
                      >
                        Hard
                      </button>
                      <button
                        onClick={() => handleGrade(4)}
                        className="rounded-full border border-[#00C3FF]/40 px-4 py-2 font-mono text-[12px] text-[#00C3FF] hover:bg-[#00C3FF]/10 transition-colors"
                      >
                        Good
                      </button>
                      <button
                        onClick={() => handleGrade(5)}
                        className="rounded-full border border-[#49F112]/40 bg-[#49F112]/10 px-4 py-2 font-mono text-[12px] font-bold text-[#49F112] hover:bg-[#49F112]/20 transition-colors"
                      >
                        Easy (Mastered)
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="size-5 text-[#49F112] shrink-0" />
                <div>
                  <p className="font-bricolage text-[16px] font-medium text-white">
                    {allCards.length > 0
                      ? "You're caught up on every scheduled recall card."
                      : "No recall cards saved yet."}
                  </p>
                  <p className="font-bricolage text-[14px] text-zinc-400">
                    {allCards.length > 0
                      ? `${allCards.length} total cards scheduled across your topics.`
                      : "In Studio, click 'Recall Deck' on any lesson to build your spaced repetition queue."}
                  </p>
                </div>
              </div>
              <Link
                href="/learn"
                className="inline-flex items-center gap-1.5 font-mono text-[12px] text-[#49F112] hover:text-white transition-colors shrink-0"
              >
                <RotateCcw className="size-3.5" />
                <span>Practice in Studio →</span>
              </Link>
            </div>
          )}
        </section>

        {/* ─── 90-Day Activity Matrix ─────────────────────── */}
        <MasteryHeatmap days={summary.heatmapDays} currentStreak={summary.currentStreakDays} />

        {/* ─── Detailed Topic Competencies Breakdown (Fluid Rows) ── */}
        <div className="space-y-6 pt-4">
          <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
            <div>
              <h3 className="font-bricolage text-[20px] font-bold text-white">
                Mastery by Topic
              </h3>
              <p className="font-bricolage text-[14px] text-zinc-400 mt-0.5">
                Combines quiz accuracy and Ebbinghaus retention probability.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {summary.topicCompetencies.length === 0 && (
              <div className="md:col-span-2 py-8 border-b border-white/[0.08]">
                <p className="font-bricolage text-[17px] font-medium text-white">No recall results yet</p>
                <p className="mt-2 max-w-lg font-bricolage text-[15px] leading-relaxed text-zinc-400">
                  Complete an interactive quiz or save a recall deck in the studio. Real mastery scores and memory decay curves appear here automatically.
                </p>
                <Link href="/learn?q=Quiz%20me%20on%20Redis%20architecture" className="mt-4 inline-flex font-mono text-[12px] font-semibold text-[#49F112] hover:text-white">
                  Try a quick Redis quiz →
                </Link>
              </div>
            )}

            {summary.topicCompetencies.map((topic) => (
              <div
                key={topic.id}
                className="py-4 border-b border-white/[0.08] transition-all"
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <span className="font-mono text-[10px] text-zinc-500 uppercase tracking-wider block">
                      [{topic.category}]
                    </span>
                    <h4 className="font-bricolage text-[18px] font-bold text-white mt-1">
                      {topic.topic}
                    </h4>
                  </div>

                  <span className="font-mono text-[11px] text-[#00C3FF] uppercase font-semibold">
                    {topic.level}
                  </span>
                </div>

                {/* Progress Bar with Score */}
                <div className="mb-4">
                  <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 mb-1.5">
                    <span>MASTERY INDEX</span>
                    <span className="font-bold text-white">{topic.masteryScore}%</span>
                  </div>
                  <div className="h-1 w-full overflow-hidden bg-white/[0.08]">
                    <div
                      className="h-full bg-[#49F112] transition-all duration-700"
                      style={{ width: `${topic.masteryScore}%` }}
                    />
                  </div>
                </div>

                {/* Micro Stats Row */}
                <div className="flex items-center justify-between pt-3 border-t border-white/[0.04] text-[12px] font-mono text-zinc-400">
                  <div>
                    <span className="text-zinc-500 text-[10px] block uppercase">Checks</span>
                    <span className="text-white font-semibold">{topic.questionsAttempted}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 text-[10px] block uppercase">Accuracy</span>
                    <span className="text-white font-semibold">
                      {Math.round(topic.accuracy * 100)}%
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500 text-[10px] block uppercase">Retention</span>
                    <span className="text-white font-semibold">
                      {Math.round(topic.retentionProbability * 100)}%
                    </span>
                  </div>
                  <Link
                    href={`/learn?q=${encodeURIComponent(`Quiz me on ${topic.topic}`)}`}
                    className="text-[11px] text-zinc-400 hover:text-white transition-colors"
                  >
                    Drill again →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
