"use client";

import React, { useEffect, useState } from "react";
import { Plus, MessageSquare, Trash2, X, Flame, Layers } from "lucide-react";
import { StoredSession } from "@/lib/storage/session-store";
import { getMasterySummary } from "@/lib/analytics/mastery-engine";
import { BrandLogo } from "./brand-logo";

interface SessionSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: StoredSession[];
  activeSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewSession: () => void;
  onDeleteSession: (id: string, e: React.MouseEvent) => void;
}

export function SessionSidebar({
  isOpen,
  onClose,
  sessions,
  activeSessionId,
  onSelectSession,
  onNewSession,
  onDeleteSession,
}: SessionSidebarProps) {
  const [stats, setStats] = useState(() => getMasterySummary());

  useEffect(() => {
    if (!isOpen) return;
    const id = window.requestAnimationFrame(() => setStats(getMasterySummary()));
    return () => window.cancelAnimationFrame(id);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <>
      {/* ─── Backdrop Blur Overlay ─────────────────────────────────── */}
      <div
        onClick={onClose}
        className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm transition-opacity duration-300"
      />

      {/* ─── Sliding Drawer ────────────────────────────────────────── */}
      <aside className="fixed inset-y-0 left-0 z-50 flex w-80 max-w-[85vw] flex-col bg-[#070709]/95 p-5 shadow-[0_25px_70px_rgba(0,0,0,0.95)] backdrop-blur-2xl border-r border-white/[0.08] animate-in slide-in-from-left duration-300">
        {/* Drawer Header */}
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/[0.06]">
          <BrandLogo size="sm" showSubtitle={false} />
          <button
            onClick={onClose}
            className="grid size-8 place-items-center text-zinc-400 hover:text-white transition-colors"
            aria-label="Close sidebar"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* New Session Trigger Button */}
        <button
          onClick={() => {
            onNewSession();
            onClose();
          }}
          className="mb-5 flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 font-sans text-[13px] font-semibold text-black shadow-lg shadow-white/5 transition-all hover:bg-zinc-200 active:scale-95"
        >
          <Plus className="size-4 stroke-[2.5]" />
          <span>New Session</span>
        </button>

        {/* Sessions List Header */}
        <div className="flex items-center justify-between px-1 pb-2 text-zinc-400">
          <span className="font-mono text-[11px] uppercase tracking-wider font-semibold">
            Learning History
          </span>
          <span className="font-mono text-[10px] text-zinc-500">
            {sessions.length} Saved
          </span>
        </div>

        {/* Scrollable Sessions List */}
        <div className="flex-1 space-y-1 overflow-y-auto pr-1">
          {sessions.length === 0 ? (
            <div className="py-12 text-center text-zinc-500 font-bricolage text-sm">
              <MessageSquare className="size-6 mx-auto mb-2 opacity-40" />
              <p>No saved sessions yet.</p>
              <p className="text-[12px] mt-1 text-zinc-600">Ask a question to start recording.</p>
            </div>
          ) : (
            sessions.map((session) => {
              const isActive = session.id === activeSessionId;
              const messageCount = session.messages.filter((m) => m.role === "user").length;

              return (
                <div
                  key={session.id}
                  onClick={() => {
                    onSelectSession(session.id);
                    onClose();
                  }}
                  className={`group relative flex cursor-pointer items-center justify-between py-3 px-2 transition-colors border-b ${
                    isActive
                      ? "border-white text-white font-medium"
                      : "border-white/[0.06] text-zinc-400 hover:text-white hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center gap-2.5 overflow-hidden pr-2">
                    <MessageSquare
                      className={`size-3.5 shrink-0 ${
                        isActive ? "text-white" : "text-zinc-500 group-hover:text-zinc-300"
                      }`}
                    />
                    <div className="overflow-hidden">
                      <p className="truncate font-bricolage text-[14px] font-medium leading-snug">
                        {session.title || "Untitled Session"}
                      </p>
                      <div className="flex items-center gap-2 font-mono text-[10px] text-zinc-500 mt-0.5">
                        <span>{messageCount} turn{messageCount !== 1 ? "s" : ""}</span>
                        <span>•</span>
                        <span>{new Date(session.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
                      </div>
                    </div>
                  </div>

                  {/* Delete Trigger */}
                  <button
                    onClick={(e) => onDeleteSession(session.id, e)}
                    className="grid size-6 shrink-0 place-items-center opacity-0 transition-opacity group-hover:opacity-100 text-zinc-500 hover:text-red-400"
                    title="Delete session"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Sidebar Footer (Dynamic Learner Telemetry) */}
        <div className="mt-4 pt-4 border-t border-white/[0.08] flex items-center justify-between text-[11px] font-mono text-zinc-400">
          <div className="flex items-center gap-2">
            <Flame className="size-3.5 text-[#49F112]" />
            <span>{stats.currentStreakDays}d streak</span>
          </div>
          <div className="flex items-center gap-2">
            <Layers className="size-3.5 text-[#00C3FF]" />
            <span>{stats.dueCardsCount} due • {stats.totalRecallCards} cards</span>
          </div>
        </div>
      </aside>
    </>
  );
}
