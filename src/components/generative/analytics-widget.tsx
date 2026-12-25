"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Flame, ArrowUpRight } from "lucide-react";
import { getMasterySummary, MasterySummary } from "@/lib/analytics/mastery-engine";

export interface AnalyticsWidgetProps {
  title?: string;
  flowScore?: number;
  streakDays?: number;
}

export function AnalyticsWidget({
  title = "Learning progress",
  flowScore,
  streakDays,
}: AnalyticsWidgetProps) {
  const [summary, setSummary] = useState<MasterySummary>(() => getMasterySummary());

  useEffect(() => {
    const sync = () => setSummary(getMasterySummary());
    sync();
    window.addEventListener("mayuron:progress-updated", sync);
    return () => window.removeEventListener("mayuron:progress-updated", sync);
  }, []);

  const displayFlow = flowScore ?? summary.averageFlowScore;
  const displayStreak = streakDays ?? summary.currentStreakDays;

  return (
    <div className="w-full pt-4 pb-6 border-b border-white/[0.08]">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-2.5">
          <span className="nothing-dot-red" />
          <h3 className="font-bricolage text-[17px] font-bold text-white uppercase tracking-wider">
            {title}
          </h3>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 font-mono text-[11px] text-zinc-300">
            <Flame className="size-3 text-[#49F112]" />
            <span>{displayStreak}d Streak</span>
          </div>

          <Link
            href="/analytics"
            className="flex items-center gap-1 font-mono text-[11px] text-zinc-400 hover:text-white transition-colors"
          >
            <span>Full Dashboard</span>
            <ArrowUpRight className="size-3" />
          </Link>
        </div>
      </div>

      {/* High-Level Overview (Floating Columns) */}
      <div className="grid grid-cols-3 gap-4 pb-4 mb-4 border-b border-white/[0.06]">
        <div>
          <span className="font-mono text-[10px] text-zinc-500 uppercase block">Accuracy</span>
          <span className="font-ndot text-[22px] font-bold text-white">{displayFlow}%</span>
        </div>
        <div>
          <span className="font-mono text-[10px] text-zinc-500 uppercase block">Mastered</span>
          <span className="font-ndot text-[22px] font-bold text-white">{summary.conceptsMastered} Topics</span>
        </div>
        <div>
          <span className="font-mono text-[10px] text-zinc-500 uppercase block">Due Recall</span>
          <span className="font-ndot text-[22px] font-bold text-[#49F112]">{summary.dueCardsCount} Cards</span>
        </div>
      </div>

      {/* Topic Competency Progress Bars (Fluidic) */}
      {summary.topicCompetencies.length > 0 ? (
        <div className="space-y-3">
          {summary.topicCompetencies.slice(0, 4).map((topic) => (
            <div key={topic.id} className="py-1">
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bricolage text-[15px] font-medium text-white truncate max-w-[240px]">
                  {topic.topic}
                </span>
                <span className="font-mono text-[11px] text-zinc-400">
                  [{topic.level}] {topic.masteryScore}%
                </span>
              </div>

              <div className="h-1 w-full overflow-hidden bg-white/[0.06]">
                <div
                  className="h-full bg-[#49F112] transition-all duration-500"
                  style={{ width: `${topic.masteryScore}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="font-bricolage text-[14px] text-zinc-400">
          Complete a quiz or save a recall deck to populate your live mastery bars.
        </p>
      )}
    </div>
  );
}
