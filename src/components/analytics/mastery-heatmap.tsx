"use client";

import { useState } from "react";
import { DayActivity } from "@/lib/analytics/mastery-engine";
import { Flame, Calendar } from "lucide-react";

interface MasteryHeatmapProps {
  days: DayActivity[];
  currentStreak?: number;
}

export function MasteryHeatmap({ days, currentStreak = 0 }: MasteryHeatmapProps) {
  const [hoveredDay, setHoveredDay] = useState<DayActivity | null>(null);

  const weeks: DayActivity[][] = [];
  let currentWeek: DayActivity[] = [];

  days.forEach((day, index) => {
    currentWeek.push(day);
    if (currentWeek.length === 7 || index === days.length - 1) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  });

  const getCellColor = (level: DayActivity["level"]) => {
    switch (level) {
      case 4:
        return "bg-[#49F112] shadow-[0_0_8px_rgba(73,241,18,0.5)]";
      case 3:
        return "bg-[#49F112]/75";
      case 2:
        return "bg-[#49F112]/45";
      case 1:
        return "bg-[#49F112]/20";
      default:
        return "bg-white/[0.05]";
    }
  };

  return (
    <section className="py-6 border-b border-white/[0.08]">
      {/* Fluid Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-white/[0.06]">
        <div className="flex items-center gap-3">
          <span className="nothing-dot-red" />
          <div>
            <h3 className="font-bricolage text-[18px] font-bold text-white flex items-center gap-2">
              <Calendar className="size-4 text-zinc-400" />
              <span>90-Day Cognitive Activity</span>
            </h3>
            <span className="font-mono text-[11px] text-zinc-500">
              Prompts, quiz completions, and SM-2 recall reviews
            </span>
          </div>
        </div>

        {/* Streak Indicator (Frameless) */}
        <div className="flex items-center gap-2 font-mono text-[12px]">
          <Flame className="size-4 text-[#49F112]" />
          <span className="font-bold text-[#49F112]">{currentStreak} day streak</span>
        </div>
      </div>

      {/* Heatmap Matrix */}
      <div className="overflow-x-auto pb-2">
        <div className="flex gap-1.5 min-w-[640px]">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="flex flex-col gap-1.5">
              {week.map((day) => (
                <div
                  key={day.date}
                  onMouseEnter={() => setHoveredDay(day)}
                  onMouseLeave={() => setHoveredDay(null)}
                  className={`size-3.5 rounded-full transition-all duration-200 hover:scale-125 cursor-pointer ${getCellColor(
                    day.level
                  )}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Hover Information / Legend Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-white/[0.04] text-[12px] font-mono text-zinc-400">
        <div>
          {hoveredDay ? (
            <span className="text-zinc-200">
              <strong className="text-white">{hoveredDay.count} activities</strong> on {hoveredDay.date}
              {hoveredDay.topics.length > 0 ? ` — ${hoveredDay.topics.join(", ")}` : ""}
            </span>
          ) : (
            <span>Hover over any node to inspect daily focus</span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-zinc-500 text-[10px]">Less</span>
          <div className="size-2.5 rounded-full bg-white/[0.05]" />
          <div className="size-2.5 rounded-full bg-[#49F112]/20" />
          <div className="size-2.5 rounded-full bg-[#49F112]/45" />
          <div className="size-2.5 rounded-full bg-[#49F112]/75" />
          <div className="size-2.5 rounded-full bg-[#49F112]" />
          <span className="text-zinc-500 text-[10px]">More</span>
        </div>
      </div>
    </section>
  );
}
