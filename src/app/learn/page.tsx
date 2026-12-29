"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { useChatStream } from "@/hooks/use-chat-stream";
import { useVoiceInteraction } from "@/hooks/use-voice-interaction";
import { ArrowLeft, ArrowUpRight, Check, Download, History, Plus, RotateCcw } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { ChatBubble } from "@/components/ui/chat-bubble";
import { ChatInput } from "@/components/ui/chat-input";
import { VoiceVisualizer } from "@/components/ui/voice-visualizer";
import { SessionSidebar } from "@/components/ui/session-sidebar";
import { SessionStore, StoredSession } from "@/lib/storage/session-store";
import { getMasterySummary } from "@/lib/analytics/mastery-engine";
import { VectorMatrixSymbol, SwarmConsensusSymbol } from "@/components/ui/custom-symbols";

type LearningDepth = "first-principles" | "builder" | "deep-internals";
type OutputMode = "auto" | "diagram" | "code" | "quiz" | "recall" | "3d";
type TrackCategory = "All" | "AI & Agents" | "Web & Runtimes" | "Distributed Systems" | "Databases";

const DEPTH_OPTIONS: { id: LearningDepth; label: string; hint: string; modifier: string }[] = [
  {
    id: "first-principles",
    label: "First Principles",
    hint: "Intuitive mental models & step-by-step foundations",
    modifier:
      "Learner Depth: First Principles. Prioritize clear mental models, concrete analogies, and build intuition before jargon.",
  },
  {
    id: "builder",
    label: "Builder",
    hint: "Practical implementation patterns & working code",
    modifier:
      "Learner Depth: Practical Builder. Focus on how engineers apply this in real codebases, APIs, and common implementation pitfalls.",
  },
  {
    id: "deep-internals",
    label: "Deep Internals",
    hint: "Memory layout, latency, concurrency & failure modes",
    modifier:
      "Learner Depth: Deep Internals. Focus on runtime mechanics, memory/CPU overhead, concurrency bottlenecks, and edge-case failure modes.",
  },
];

const OUTPUT_MODES: { id: OutputMode; label: string; instruction: string }[] = [
  { id: "auto", label: "Adaptive", instruction: "" },
  {
    id: "diagram",
    label: "Flow Map",
    instruction: "Include an interactive concept-diagram payload showing the step-by-step execution stages.",
  },
  {
    id: "code",
    label: "Code Lab",
    instruction: "Include a runnable code-sandbox payload (prefer javascript, typescript, redis, or python) with hands-on code.",
  },
  {
    id: "quiz",
    label: "Quiz",
    instruction: "Provide a 3-question progressive quiz payload (levels 1, 2, 3) to test understanding.",
  },
  {
    id: "recall",
    label: "Recall Deck",
    instruction: "Generate a 3-card spaced-repetition payload tailored to this exact topic with hints and clozeTokens.",
  },
  {
    id: "3d",
    label: "3D Model",
    instruction: "Explain this as a spatial architecture suitable for a 3D interactive model.",
  },
];

const LEARNING_TRACKS: {
  title: string;
  desc: string;
  prompt: string;
  tag: Exclude<TrackCategory, "All">;
}[] = [
  {
    title: "Agentic RAG & Tool-Use Loops",
    desc: "How modern AI agents combine vector retrieval, tool execution, and context pruning.",
    prompt: "Teach me Agentic RAG and tool-calling loops with a step-by-step concept-diagram.",
    tag: "AI & Agents",
  },
  {
    title: "Context Engineering & LLM Evals",
    desc: "Design deterministic guardrails, structured outputs, and automated eval harnesses.",
    prompt: "Explain Context Engineering and LLM evaluation pipelines with practical tradeoffs and a quiz.",
    tag: "AI & Agents",
  },
  {
    title: "JavaScript Event Loop & Microtasks",
    desc: "Trace the call stack, Promise microtasks, timers, and browser frame commits in order.",
    prompt: "Teach the JavaScript event loop with a runnable JavaScript code-sandbox predicting log order.",
    tag: "Web & Runtimes",
  },
  {
    title: "React 19 Fiber & Server Actions",
    desc: "Follow state updates through concurrent transition lanes, reconciliation, and DOM commit.",
    prompt: "Explain React 19 concurrent rendering, Fiber lanes, and Server Actions with a concept-diagram.",
    tag: "Web & Runtimes",
  },
  {
    title: "Rate Limiters Under Burst Traffic",
    desc: "Compare token bucket vs sliding-window algorithms and build a working JS implementation.",
    prompt: "Compare token bucket and sliding-window rate limiters with a runnable JavaScript code-sandbox.",
    tag: "Distributed Systems",
  },
  {
    title: "Raft Consensus & Split-Brain Recovery",
    desc: "Understand leader elections, term numbers, log replication, and network partitions.",
    prompt: "Teach Raft consensus, leader election, and log replication with a 3-question progressive quiz.",
    tag: "Distributed Systems",
  },
  {
    title: "Redis Internals & Live CLI Lab",
    desc: "Explore SDS strings, listpacks, ZSets, and TTL eviction directly in an interactive Redis CLI.",
    prompt: "Teach Redis data structures and memory encodings with an interactive redis code-sandbox.",
    tag: "Databases",
  },
  {
    title: "PostgreSQL B-Tree Indexes & WAL",
    desc: "See how page lookups, write-ahead logs, and checkpoints keep transactions fast and durable.",
    prompt: "Explain PostgreSQL B-Tree indexes and Write-Ahead Logging with a 3-card spaced-repetition recall deck.",
    tag: "Databases",
  },
];

const CATEGORIES: TrackCategory[] = [
  "All",
  "AI & Agents",
  "Web & Runtimes",
  "Distributed Systems",
  "Databases",
];

function LearnWorkspace() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q");

  const [activeSessionId, setActiveSessionId] = useState<string>("");
  const [sessions, setSessions] = useState<StoredSession[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [depth, setDepth] = useState<LearningDepth>("builder");
  const [outputMode, setOutputMode] = useState<OutputMode>("auto");
  const [selectedCategory, setSelectedCategory] = useState<TrackCategory>("All");
  const [dueCount, setDueCount] = useState(0);
  const [exported, setExported] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const handledQueryRef = useRef<string | null>(null);

  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    isLoading,
    stop,
    append,
    setMessages,
  } = useChatStream({
    api: "/api/chat",
  });

  const voice = useVoiceInteraction();

  const buildDifficultyModifier = (modeOverride?: OutputMode) => {
    const depthCfg = DEPTH_OPTIONS.find((d) => d.id === depth);
    const modeCfg = OUTPUT_MODES.find((m) => m.id === (modeOverride ?? outputMode));
    return [depthCfg?.modifier, modeCfg?.instruction].filter(Boolean).join("\n");
  };

  // Sync due recall count
  useEffect(() => {
    const syncStats = () => setDueCount(getMasterySummary().dueCardsCount);
    syncStats();
    window.addEventListener("mayuron:progress-updated", syncStats);
    return () => window.removeEventListener("mayuron:progress-updated", syncStats);
  }, []);

  // Load Sessions + Handle ?q= Deep Link
  useEffect(() => {
    let cancelled = false;
    async function loadSessions() {
      const list = await SessionStore.getSessions();
      if (cancelled) return;

      if (initialQuery && handledQueryRef.current !== initialQuery) {
        handledQueryRef.current = initialQuery;
        const fresh = await SessionStore.createSession(initialQuery.slice(0, 56), "Deep Dive");
        if (cancelled) return;
        setSessions([fresh, ...list]);
        setActiveSessionId(fresh.id);
        setMessages([]);
        append({ role: "user", content: initialQuery }, { difficultyModifier: buildDifficultyModifier() });
        return;
      }

      if (list.length > 0) {
        setSessions(list);
        setActiveSessionId(list[0].id);
        setMessages(list[0].messages);
        return;
      }

      const newSession = await SessionStore.createSession();
      if (cancelled) return;
      setSessions([newSession]);
      setActiveSessionId(newSession.id);
      setMessages([]);
    }

    void loadSessions();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  // Save session state on message update (after stream completes)
  useEffect(() => {
    if (messages.length === 0 || !activeSessionId || isLoading) return;
    const firstQuestion = messages.find((message) => message.role === "user")?.content;
    const title = firstQuestion
      ? `${firstQuestion.slice(0, 56)}${firstQuestion.length > 56 ? "…" : ""}`
      : "New session";
    const timeout = window.setTimeout(async () => {
      await SessionStore.saveSessionMessages(activeSessionId, messages, title);
      setSessions(await SessionStore.getSessions());
    }, 500);
    return () => window.clearTimeout(timeout);
  }, [messages, activeSessionId, isLoading]);

  // Auto-scroll chat on message updates
  useEffect(() => {
    if (scrollRef.current && messages.length > 0) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleNewSession = async () => {
    const newSession = await SessionStore.createSession();
    setActiveSessionId(newSession.id);
    setMessages([]);
    setSessions((current) => [newSession, ...current]);
  };

  const handleSelectSession = (id: string) => {
    const s = sessions.find((session) => session.id === id);
    if (s) {
      setActiveSessionId(s.id);
      setMessages(s.messages);
    }
  };

  const handleDeleteSession = async (id: string) => {
    await SessionStore.deleteSession(id);
    const updated = sessions.filter((session) => session.id !== id);
    setSessions(updated);
    if (activeSessionId === id) {
      if (updated.length > 0) {
        handleSelectSession(updated[0].id);
      } else {
        await handleNewSession();
      }
    }
  };

  const handleAdaptiveSubmit = (e?: React.FormEvent<HTMLFormElement>) => {
    if (e) e.preventDefault();
    if (!input.trim()) return;
    const modifier = buildDifficultyModifier();
    handleSubmit(e, { difficultyModifier: modifier });
  };

  const handlePromptClick = (promptText: string) => {
    append({ role: "user", content: promptText }, { difficultyModifier: buildDifficultyModifier() });
  };

  const handleExportMarkdown = () => {
    if (messages.length === 0) return;
    const firstQuestion = messages.find((m) => m.role === "user")?.content || "study-notes";
    const slug = firstQuestion
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || "mayuron-notes";

    const lines: string[] = [
      `# MayuronOS Study Notes`,
      ``,
      `- **Topic**: ${firstQuestion.slice(0, 100)}`,
      `- **Depth**: ${depth}`,
      `- **Exported**: ${new Date().toISOString()}`,
      ``,
      `---`,
      ``,
    ];

    messages.forEach((msg) => {
      lines.push(msg.role === "user" ? `## Question` : `### Mayuron`);
      lines.push(``);
      if (msg.content) lines.push(msg.content);
      if (msg.generativePayload?.componentType) {
        lines.push(``);
        lines.push(`> Interactive module: \`${msg.generativePayload.componentType}\``);
      }
      lines.push(``);
    });

    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${slug}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExported(true);
    window.setTimeout(() => setExported(false), 2000);
  };

  const hasMessages = messages.length > 0;
  const visibleTracks =
    selectedCategory === "All"
      ? LEARNING_TRACKS
      : LEARNING_TRACKS.filter((t) => t.tag === selectedCategory);

  const lastUserPrompt = [...messages].reverse().find((m) => m.role === "user")?.content;

  return (
    <div
      className={`w-full bg-[#000000] text-white selection:bg-white selection:text-black ${
        hasMessages ? "flex h-screen flex-col overflow-hidden" : "min-h-screen"
      }`}
    >
      <SessionSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={handleSelectSession}
        onNewSession={handleNewSession}
        onDeleteSession={handleDeleteSession}
      />

      <VoiceVisualizer
        isListening={voice.isListening}
        isSpeaking={voice.isSpeaking}
        frequencies={voice.audioFrequencies}
        transcript={voice.transcript}
        interimTranscript={voice.interimTranscript}
        onStop={() => {
          voice.stopListening();
          voice.stopSpeaking();
        }}
        onSend={(spokenText: string) => {
          voice.stopListening();
          append({ role: "user", content: spokenText }, { difficultyModifier: buildDifficultyModifier() });
        }}
      />

      {/* ─── Top Navigation Bar ──────────────────────────────────────── */}
      <header className="sticky top-0 mx-auto flex h-16 w-full max-w-7xl shrink-0 items-center justify-between px-6 lg:px-12 bg-[#000000]/80 backdrop-blur-2xl z-50 border-b border-white/[0.06]">
        <div className="flex items-center gap-6">
          <BrandLogo size="md" />

          <span className="text-white/10 hidden sm:inline">•</span>

          <button
            onClick={() => setIsSidebarOpen(true)}
            className="flex items-center gap-1.5 font-ndot text-[13px] text-zinc-400 hover:text-white transition-colors"
            title="Open Session History"
          >
            <History className="size-3.5 text-zinc-400" />
            <span className="hidden sm:inline">History</span>
            <span className="font-mono text-[11px] text-zinc-500">({sessions.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-5">
          <Link
            href="/visualize"
            className="hidden md:flex items-center gap-1.5 font-ndot text-[13px] text-zinc-400 hover:text-white transition-colors"
          >
            <span>3D Lab</span>
          </Link>

          <Link
            href="/analytics"
            className="flex items-center gap-1.5 font-ndot text-[13px] text-zinc-400 hover:text-white transition-colors"
            title="Learning progress & spaced repetition"
          >
            <VectorMatrixSymbol className="size-3.5" />
            <span className="hidden sm:inline">Progress</span>
            {dueCount > 0 && (
              <span className="font-mono text-[10px] font-bold text-[#49F112]">
                ({dueCount} due)
              </span>
            )}
          </Link>

          <Link
            href="/swarm"
            className="flex items-center gap-1.5 font-ndot text-[13px] text-zinc-400 hover:text-white transition-colors"
            title="Architecture & trade-offs review"
          >
            <SwarmConsensusSymbol className="size-3.5" />
            <span className="hidden sm:inline">Review</span>
          </Link>

          {hasMessages && !isLoading && (
            <button
              onClick={handleExportMarkdown}
              className="flex items-center gap-1 font-ndot text-[13px] text-zinc-400 hover:text-white transition-colors"
              title="Export session as Markdown notes (.md)"
            >
              {exported ? <Check className="size-3.5 text-[#49F112]" /> : <Download className="size-3.5" />}
              <span className="hidden sm:inline">{exported ? "Exported" : "Export"}</span>
            </button>
          )}

          <button
            onClick={handleNewSession}
            className="flex items-center gap-1 font-ndot text-[13px] font-bold text-white hover:text-zinc-300 transition-colors"
            title="Start New Session"
          >
            <Plus className="size-3.5" />
            <span className="hidden sm:inline">New</span>
          </button>

          {isLoading && (
            <div className="flex items-center gap-1.5 font-mono text-white text-[10px] uppercase tracking-wider">
              <span className="nothing-dot-red" />
              <span>Writing</span>
            </div>
          )}

          <Link
            href="/"
            className="inline-flex items-center gap-1 text-[13px] font-ndot text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span className="hidden sm:inline">Home</span>
          </Link>
        </div>
      </header>

      {/* ─── Initial Learning Workspace ──────────────────────────────── */}
      {!hasMessages && (
        <main className="mx-auto w-full max-w-4xl space-y-10 px-4 py-12 sm:px-8 sm:py-16">
          <div className="max-w-2xl">
            <p className="mb-3 font-mono text-[11px] uppercase tracking-widest text-[#49F112]">
              Cognitive Learning Studio
            </p>
            <h1 className="font-bricolage text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
              Master modern tech by working with it.
            </h1>
            <p className="mt-4 font-bricolage text-[17px] leading-relaxed text-zinc-400">
              Choose how deep you want to go, pick an interactive format—or just ask. Mayuron adapts into live code labs, flow maps, 3D models, and spaced recall.
            </p>
          </div>

          {/* Due Recall Alert Strip (when cards are waiting) */}
          {dueCount > 0 && (
            <div className="py-3 border-y border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="nothing-dot-red" />
                <span className="font-bricolage text-[15px] text-zinc-200">
                  You have <strong className="text-white">{dueCount} concept{dueCount > 1 ? "s" : ""}</strong> due for SM-2 active recall today.
                </span>
              </div>
              <Link
                href="/analytics"
                className="inline-flex items-center gap-1.5 font-mono text-[12px] font-bold text-[#49F112] hover:text-white transition-colors"
              >
                <RotateCcw className="size-3.5" />
                <span>Review Due Cards →</span>
              </Link>
            </div>
          )}

          {/* Primary Composer with Depth & Output Mode Controls */}
          <div className="space-y-4 pt-2">
            {/* Depth & Output Mode Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500 mr-1">
                  Depth:
                </span>
                {DEPTH_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDepth(opt.id)}
                    title={opt.hint}
                    className={`rounded-full px-3 py-1 font-mono text-[11px] transition-all border ${
                      depth === opt.id
                        ? "border-white bg-white text-black font-bold"
                        : "border-white/10 text-zinc-400 hover:text-white hover:border-white/30"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500 mr-1">
                  Format:
                </span>
                {OUTPUT_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setOutputMode(m.id)}
                    className={`rounded-full px-2.5 py-1 font-mono text-[11px] transition-all border ${
                      outputMode === m.id
                        ? "border-[#49F112]/60 bg-[#49F112]/10 text-[#49F112] font-bold"
                        : "border-white/10 text-zinc-500 hover:text-white"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <ChatInput
              input={input}
              handleInputChange={handleInputChange}
              handleSubmit={handleAdaptiveSubmit}
              isLoading={isLoading}
              stop={stop}
              placeholder="Ask anything (e.g. 'How does KV caching speed up LLM inference?' or 'Quiz me on Docker')..."
              onVoiceToggle={voice.toggleListening}
              isListening={voice.isListening}
            />
          </div>

          {/* Curated Modern Tech Learning Tracks */}
          <div className="pt-4">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-2 border-b border-white/[0.08]">
              <h2 className="font-bricolage text-[19px] font-bold text-white">
                Modern Tech Learning Tracks
              </h2>

              <div className="flex flex-wrap items-center gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`font-mono text-[11px] px-2.5 py-1 transition-colors border-b ${
                      selectedCategory === cat
                        ? "text-white font-bold border-white"
                        : "text-zinc-500 hover:text-zinc-200 border-transparent"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-white/[0.07]">
              {visibleTracks.map((item, i) => (
                <motion.button
                  key={item.title}
                  onClick={() => handlePromptClick(item.prompt)}
                  whileHover={{ x: 4 }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                  className="group w-full py-5 text-left transition-colors hover:bg-white/[0.02] flex items-center justify-between gap-4"
                >
                  <div className="space-y-1 max-w-2xl">
                    <div className="flex items-center gap-2.5">
                      <span className="nothing-dot-red" />
                      <span className="font-mono text-[10px] uppercase font-bold tracking-widest text-zinc-500">
                        0{i + 1} {"//"} {item.tag}
                      </span>
                    </div>

                    <h4 className="font-bricolage text-[18px] sm:text-[19px] font-bold text-white group-hover:text-zinc-200">
                      {item.title}
                    </h4>
                    <p className="font-bricolage text-[15px] font-normal leading-relaxed text-zinc-400">
                      {item.desc}
                    </p>
                  </div>

                  <div className="shrink-0 flex items-center gap-2 font-mono text-[11px] text-zinc-500 group-hover:text-white transition-colors">
                    <span className="hidden sm:inline">Launch</span>
                    <ArrowUpRight className="size-4 text-zinc-500 group-hover:text-white transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </main>
      )}

      {/* ─── Active Chat Stream ──────────────────────────────────────── */}
      {hasMessages && (
        <>
          <main
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-4 py-8 sm:px-8 max-w-4xl mx-auto w-full space-y-6"
          >
            {messages.map((msg, index) => {
              const isLastMessage = index === messages.length - 1;
              const prevUser = [...messages.slice(0, index)]
                .reverse()
                .find((m) => m.role === "user");

              return (
                <ChatBubble
                  key={msg.id}
                  message={msg}
                  isStreaming={isLastMessage && isLoading}
                  onSpeak={voice.speakText}
                  isSpeaking={voice.isSpeaking}
                  topicHint={prevUser?.content || lastUserPrompt}
                  onPivotPrompt={(pivotPrompt) =>
                    append(
                      { role: "user", content: pivotPrompt },
                      { difficultyModifier: buildDifficultyModifier() }
                    )
                  }
                />
              );
            })}
          </main>

          <footer className="shrink-0 bg-[#000000]/90 px-4 py-4 sm:px-8 backdrop-blur-2xl border-t border-white/[0.06]">
            <div className="max-w-4xl mx-auto w-full space-y-2.5">
              {/* Compact Depth & Format Ribbon above active footer input */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {DEPTH_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDepth(opt.id)}
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] transition-colors ${
                        depth === opt.id
                          ? "bg-white text-black font-bold"
                          : "text-zinc-500 hover:text-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {OUTPUT_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setOutputMode(m.id)}
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] transition-colors ${
                        outputMode === m.id
                          ? "text-[#49F112] border border-[#49F112]/40 font-bold"
                          : "text-zinc-500 hover:text-white"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <ChatInput
                input={input}
                handleInputChange={handleInputChange}
                handleSubmit={handleAdaptiveSubmit}
                isLoading={isLoading}
                stop={stop}
                placeholder="Ask a follow-up, switch format above, or click a Next Step..."
                onVoiceToggle={voice.toggleListening}
                isListening={voice.isListening}
              />
            </div>
          </footer>
        </>
      )}
    </div>
  );
}

export default function LearnPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#000000] text-white grid place-items-center font-mono text-xs text-zinc-500">
          Initializing Cognitive Studio...
        </div>
      }
    >
      <LearnWorkspace />
    </Suspense>
  );
}
