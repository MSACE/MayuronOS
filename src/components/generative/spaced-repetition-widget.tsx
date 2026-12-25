"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  RotateCcw,
  CheckCircle2,
  Volume2,
  VolumeX,
  Lightbulb,
  Sparkles,
  Flame,
  Zap,
  Layers,
  Code2,
  Copy,
  Check,
  AlertTriangle,
  TrendingUp,
  Eye,
  EyeOff,
  Trophy,
  Brain,
  Cpu,
  Clock,
  ShieldAlert,
  Activity,
  ArrowRight,
  ChevronRight,
  Shuffle,
} from "lucide-react";
import {
  computeNextReview,
  createCard,
  SpacedRepetitionCard,
} from "@/lib/ai/spaced-repetition";
import {
  saveCardsToRecallDeck,
  gradeRecallCard,
} from "@/lib/analytics/mastery-engine";
import {
  SpacedMemoryCrystalSymbol,
  VectorMatrixSymbol,
  TypeGuardShieldSymbol,
  CognitiveFocusSymbol,
} from "@/components/ui/custom-symbols";

/**
 * 🎴 Spaced Memory Card Interface
 */
export interface SpacedMemoryCardItem {
  id: string;
  concept: string;
  question: string;
  answer: string;
  socraticHint?: string;
  mnemonic?: string;
  deepAnalysis?: string;
  commonTrap?: string;
  codeSnippet?: string;
  clozeTokens?: string[];
  difficultyTier?: "Foundation" | "Building" | "Deepening" | "Mastery";
  category?: string;
}

export interface SpacedRepetitionWidgetProps {
  deckTitle?: string;
  cards?: SpacedMemoryCardItem[];
}

/**
 * ⚡ 4 Default High-Signal Engineering Knowledge Cards
 */
export const DEFAULT_ENGINEERING_CARDS: SpacedMemoryCardItem[] = [
  {
    id: "sr-wal-1",
    concept: "PostgreSQL WAL & Durability",
    category: "Database Internals & Storage Engines",
    difficultyTier: "Deepening",
    question:
      "How does Write-Ahead Logging (WAL) guarantee durability in high-throughput transactional database engines without incurring catastrophic random I/O overhead?",
    answer:
      "PostgreSQL appends sequential delta records to the WAL ring buffer before dirty shared buffers are flushed to heap tables. During fsync, only sequential log segments hit disk. In the event of a crash, the engine performs ARIES-style REDO recovery from the last checkpoint, replaying committed transactions onto pages without needing immediate random disk writes.",
    socraticHint:
      "Think about the performance difference between sequential append writes vs random disk page flushes, and what happens at CHECKPOINT boundaries.",
    mnemonic: "W.A.L.T.Z. -> Write Append Log To Zero-out corruption",
    deepAnalysis:
      "The WAL mechanism decouples transaction commit latency from dirty buffer pool eviction. Shared buffers remain in RAM and are periodically flushed in bulk by the checkpointer background worker using OS-friendly fsync sweeps. Redo logs are split into 16MB LSN (Log Sequence Number) segments, enabling physical streaming replication and Point-In-Time Recovery (PITR).",
    commonTrap:
      "Assuming that COMMIT immediately writes modified rows to the table's disk data files (.dbf/heap). In reality, only the WAL record is fsync'd; dirty heap pages remain in RAM buffer pool until the next CHECKPOINT or background writer sweep.",
    codeSnippet: `-- Inspecting WAL write activity & background checkpoints
SELECT checkpoints_timed, checkpoints_req, 
       checkpoint_write_time, checkpoint_sync_time,
       buffers_checkpoint, buffers_clean
FROM pg_stat_bgwriter;`,
    clozeTokens: [
      "sequential delta records",
      "fsync",
      "REDO recovery",
      "checkpoint",
      "random disk writes",
      "buffer pool",
    ],
  },
  {
    id: "sr-react19-2",
    concept: "React 19 Concurrent Actions & UI Tearing",
    category: "Frontend Architecture & Distributed State",
    difficultyTier: "Building",
    question:
      "Why do React 19 Server Actions paired with useActionState & startTransition eliminate UI tearing and race conditions during async optimistic state transitions?",
    answer:
      "React 19 executes Server Actions inside low-priority concurrent transition lanes. When an optimistic state update is triggered, React holds the current UI interactive in one lane while rendering the next virtual tree asynchronously in the background. If another action starts before resolution, React reconciles or aborts stale work atomically, avoiding torn frames where partial intermediate state is painted.",
    socraticHint:
      "How does React Fiber prioritize microtasks across concurrent lanes when an async promise is pending?",
    mnemonic: "L.A.N.E. -> Low-latency Asynchronous Non-blocking Execution",
    deepAnalysis:
      "Traditional setState inside async thunks leaves components vulnerable to tearing if an external store or re-render interrupts midway. With useActionState and useOptimistic, React establishes an immutable pending state branch. If the Server Action fails, React automatically discards the optimistic branch and rolls back to the verified server state without imperative error handling boilerplate.",
    commonTrap:
      "Using useEffect or naked useState to synchronize server action responses with local UI. This causes double-rendering, waterfall flicker, and state tearing when multiple concurrent requests resolve out of order.",
    codeSnippet: `const [state, formAction, isPending] = useActionState(
  async (prevState: State, formData: FormData) => {
    const res = await mutateUserData(formData);
    return res.ok ? res.data : prevState;
  },
  initialState
);`,
    clozeTokens: [
      "concurrent transition lanes",
      "optimistic state update",
      "useActionState",
      "UI tearing",
      "rolls back",
      "stale work",
    ],
  },
  {
    id: "sr-hnsw-3",
    concept: "HNSW Vector Indexing in pgvector",
    category: "AI & High-Dimensional Nearest Neighbors",
    difficultyTier: "Mastery",
    question:
      "What makes Hierarchical Navigable Small World (HNSW) graphs mathematically superior to IVF-Flat inverted indexes for billion-scale high-dimensional semantic vector search?",
    answer:
      "HNSW constructs a multi-layer geometric graph resembling a probabilistic Skip List. Top layers have sparse, long-range skip edges allowing O(log N) logarithmic routing across vector space, while bottom layers contain dense clusters for fine-grained Cosine/Euclidean neighborhood convergence. Unlike IVF-Flat, HNSW requires no periodic re-clustering (Voronoi centroids) and retains >98% recall under heavy incremental writes.",
    socraticHint:
      "Recall how a Skip List provides O(log N) search on a 1D linked list. How does HNSW generalize this into N-dimensional vector space?",
    mnemonic: "S.K.I.P. -> Small-world Kinetic Indexed Proximity",
    deepAnalysis:
      "The graph construction algorithm uses heuristic edge selection governed by two hyperparameters: m (maximum connections per element) and ef_construction (size of dynamic candidate list). During query time, greedy routing traverses from the top entry point downward. pgvector's HNSW implementation keeps the graph in memory-mapped shared buffers, providing microsecond search latencies even on 1536-dimensional embeddings.",
    commonTrap:
      "Setting ef_search too low during query execution. While indexing might succeed with large m and ef_construction, querying with ef_search < 40 severely degrades recall percentage even though latency appears low.",
    codeSnippet: `-- Create HNSW index with optimal cosine distance hyperparameters
CREATE INDEX ON documents 
USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);

-- Tune query candidate depth per session
SET hnsw.ef_search = 100;`,
    clozeTokens: [
      "multi-layer geometric graph",
      "Skip List",
      "O(log N)",
      "ef_construction",
      "Voronoi centroids",
      "m (maximum connections)",
    ],
  },
  {
    id: "sr-ebpf-4",
    concept: "Linux eBPF Kernel Bypass & XDP",
    category: "Operating Systems & Network Telemetry",
    difficultyTier: "Mastery",
    question:
      "How does eBPF eXpress Data Path (XDP) achieve line-rate 100Gbps packet filtering without the overhead and memory copies of traditional Linux TCP/IP socket buffers (sk_buff)?",
    answer:
      "XDP runs a sandboxed eBPF bytecode program inside the network device driver layer at the earliest possible RX point, before the kernel allocates a socket buffer (sk_buff) or handles hardware interrupts. It operates directly on raw DMA packet frames, allowing immediate actions like XDP_DROP, XDP_TX, or XDP_REDIRECT to pass packets in zero-copy mode directly to user space via AF_XDP ring buffers.",
    socraticHint:
      "At what exact point in the Linux kernel network pipeline does sk_buff allocation occur, and how does XDP intercept packets prior to that?",
    mnemonic: "D.R.O.P. -> Direct RX Operating Packet-filter",
    deepAnalysis:
      "The Linux kernel verifier guarantees safety by proving eBPF programs cannot crash the kernel, contain unbounded loops, or perform out-of-bounds memory accesses. XDP achieves near-hardware throughput because dropped DDoS packets consume zero kernel heap allocations. Programs can update shared eBPF maps in atomic lockless ring buffers, enabling sub-microsecond observability and dynamic firewalling.",
    commonTrap:
      "Thinking eBPF XDP bypasses the Linux kernel using DPDK user-space drivers. Unlike DPDK, which requires dedicated CPU cores running busy-polling and monopolizing NIC hardware, XDP remains fully integrated with Linux kernel security, drivers, and network namespaces.",
    codeSnippet: `SEC("xdp")
int xdp_firewall(struct xdp_md *ctx) {
    void *data = (void *)(long)ctx->data;
    void *data_end = (void *)(long)ctx->data_end;
    // Fast boundary check & direct packet inspection
    if (data + sizeof(struct ethhdr) > data_end)
        return XDP_PASS;
    return XDP_DROP;
}`,
    clozeTokens: [
      "eXpress Data Path (XDP)",
      "sk_buff",
      "raw DMA packet frames",
      "AF_XDP ring buffers",
      "kernel verifier",
      "zero-copy mode",
    ],
  },
];

type RevisionMode = "flip" | "cloze" | "decay";

export function SpacedRepetitionWidget({
  deckTitle = "Review cards",
  cards = DEFAULT_ENGINEERING_CARDS,
}: SpacedRepetitionWidgetProps) {
  const activeDeck = cards.length > 0 ? cards : DEFAULT_ENGINEERING_CARDS;

  // Deck navigation state
  const [deck, setDeck] = useState<SpacedMemoryCardItem[]>(activeDeck);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [mode, setMode] = useState<RevisionMode>("flip");
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [completed, setCompleted] = useState(false);

  // Gamification & Telemetry
  const [streak, setStreak] = useState(0);
  const [xp, setXp] = useState(0);
  const [recentXpGain, setRecentXpGain] = useState<number | null>(null);
  const [weakCardIds, setWeakCardIds] = useState<Set<string>>(new Set());
  const [masteredCardIds, setMasteredCardIds] = useState<Set<string>>(new Set());

  // Cloze Mode state
  const [revealedClozeIndices, setRevealedClozeIndices] = useState<Set<number>>(new Set());

  // Decay curve interactive day point
  const [decayTimelineDay, setDecayTimelineDay] = useState<number>(3);

  // SM-2 State per card
  const [cardStats, setCardStats] = useState<Record<string, SpacedRepetitionCard>>(() => {
    const initial: Record<string, SpacedRepetitionCard> = {};
    activeDeck.forEach((c) => {
      initial[c.id] = createCard(c.id, c.concept);
    });
    return initial;
  });

  // Sync if cards prop updates and persist into user's recall queue
  useEffect(() => {
    setDeck(activeDeck);
    setCurrentIndex(0);
    setIsFlipped(false);
    setShowHint(false);
    setCompleted(false);
    setRevealedClozeIndices(new Set());
    if (cards && cards.length > 0) {
      saveCardsToRecallDeck(deckTitle, cards);
    }
  }, [cards, deckTitle]);

  const currentCard = deck[currentIndex] || deck[0];
  const activeStat = currentCard
    ? cardStats[currentCard.id] || createCard(currentCard.id, currentCard.concept)
    : null;

  // Speech Synthesis
  const handleSpeak = useCallback(
    (text: string) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

      window.speechSynthesis.cancel();
      if (isSpeaking) {
        setIsSpeaking(false);
        return;
      }

      const clean = text.replace(/[`*_~#\-]/g, "");
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.rate = 0.95;
      utterance.pitch = 1.0;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    },
    [isSpeaking]
  );

  // Stop speech on unmount or card change
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [currentIndex, mode]);

  // Copy code helper
  const handleCopyCode = (snippet: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(snippet);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  // Live SM-2 Projection Projections
  const sm2Projections = useMemo(() => {
    if (!activeStat) {
      return { again: "10m", hard: "1d", good: "3d", easy: "6d" };
    }
    const currentInterval = activeStat.intervalDays;
    const ef = activeStat.easeFactor;

    // Again (q=1) -> reset
    const againProj = "10m / 1d";

    // Hard (q=3)
    const hardDays =
      currentInterval === 0
        ? 1
        : currentInterval === 1
        ? 2
        : Math.max(1, Math.round(currentInterval * 1.2));
    const hardProj = `${hardDays}d`;

    // Good (q=4)
    const goodDays =
      currentInterval === 0
        ? 1
        : currentInterval === 1
        ? 6
        : Math.round(currentInterval * ef);
    const goodProj = `${goodDays}d`;

    // Mastered (q=5)
    const easyDays =
      currentInterval === 0
        ? 3
        : currentInterval === 1
        ? 8
        : Math.round(currentInterval * ef * 1.35);
    const easyProj = `${easyDays}d+`;

    return { again: againProj, hard: hardProj, good: goodProj, easy: easyProj };
  }, [activeStat]);

  // Recall Rating Handler
  const handleRateRecall = (quality: number) => {
    if (!currentCard || !activeStat) return;

    const updated = computeNextReview(activeStat, quality);
    setCardStats((prev) => ({
      ...prev,
      [currentCard.id]: updated,
    }));

    // Persist review to SM-2 local recall store for Progress & Analytics
    saveCardsToRecallDeck(deckTitle, [currentCard]);
    gradeRecallCard(currentCard.id, quality);

    // XP & Streak Calculation
    let earnedXp = 0;
    if (quality >= 4) {
      earnedXp = 50 + streak * 10;
      setStreak((s) => s + 1);
      setMasteredCardIds((prev) => new Set(prev).add(currentCard.id));
      setWeakCardIds((prev) => {
        const next = new Set(prev);
        next.delete(currentCard.id);
        return next;
      });
    } else if (quality === 3) {
      earnedXp = 25;
      setWeakCardIds((prev) => new Set(prev).add(currentCard.id));
    } else {
      earnedXp = 10;
      setStreak(0);
      setWeakCardIds((prev) => new Set(prev).add(currentCard.id));
    }

    setXp((prev) => prev + earnedXp);
    setRecentXpGain(earnedXp);
    setTimeout(() => setRecentXpGain(null), 1800);

    // Reset card view states
    setIsFlipped(false);
    setShowHint(false);
    setRevealedClozeIndices(new Set());

    // Advance or Complete
    if (currentIndex < deck.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setCompleted(true);
    }
  };

  // Restart Handlers
  const handleRestartFull = () => {
    setDeck(activeDeck);
    setCurrentIndex(0);
    setIsFlipped(false);
    setShowHint(false);
    setCompleted(false);
    setRevealedClozeIndices(new Set());
  };

  const handleReinforceWeak = () => {
    const weakList = activeDeck.filter((c) => weakCardIds.has(c.id));
    if (weakList.length > 0) {
      setDeck(weakList);
    } else {
      setDeck(activeDeck);
    }
    setCurrentIndex(0);
    setIsFlipped(false);
    setShowHint(false);
    setCompleted(false);
    setRevealedClozeIndices(new Set());
  };

  // Cloze Token Extraction
  const clozeParts = useMemo(() => {
    if (!currentCard) return [];
    const tokens =
      currentCard.clozeTokens && currentCard.clozeTokens.length > 0
        ? currentCard.clozeTokens
        : currentCard.concept.split(" ");

    // Build regex pattern matching all tokens
    const escaped = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const regex = new RegExp(`(${escaped.join("|")})`, "gi");

    const segments: { text: string; isCloze: boolean; tokenIndex?: number }[] = [];
    const parts = currentCard.answer.split(regex);

    let clozeCount = 0;
    parts.forEach((part) => {
      const matchIndex = tokens.findIndex(
        (t) => t.toLowerCase() === part.toLowerCase()
      );
      if (matchIndex !== -1) {
        segments.push({ text: part, isCloze: true, tokenIndex: clozeCount++ });
      } else if (part.length > 0) {
        segments.push({ text: part, isCloze: false });
      }
    });

    return segments;
  }, [currentCard]);

  const totalClozes = clozeParts.filter((p) => p.isCloze).length;

  const toggleClozeToken = (idx: number) => {
    setRevealedClozeIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  };

  const handleRevealAllClozes = () => {
    if (revealedClozeIndices.size === totalClozes) {
      setRevealedClozeIndices(new Set());
    } else {
      const all = new Set<number>();
      for (let i = 0; i < totalClozes; i++) all.add(i);
      setRevealedClozeIndices(all);
    }
  };

  // Rank / Title based on XP
  const getXpTitle = (points: number) => {
    if (points >= 300) return "Well practised";
    if (points >= 150) return "Building confidence";
    if (points >= 75) return "Making progress";
    return "Getting started";
  };

  // Ebbinghaus Math
  // R(t) = exp(-t / S) * 100
  // S = intervalDays * easeFactor (or default baseline)
  const stability = useMemo(() => {
    if (!activeStat) return 2.5;
    const base = Math.max(1, activeStat.intervalDays || 1);
    return Math.round(base * (activeStat.easeFactor || 2.5) * 10) / 10;
  }, [activeStat]);

  const calculateRetention = (days: number, s: number) => {
    const r = Math.exp(-days / s) * 100;
    return Math.max(5, Math.min(100, Math.round(r * 10) / 10));
  };

  // SVG Chart Dimensions
  const chartWidth = 520;
  const chartHeight = 180;
  const paddingLeft = 45;
  const paddingRight = 25;
  const paddingTop = 20;
  const paddingBottom = 30;

  const scaleX = (day: number) =>
    paddingLeft + (day / 30) * (chartWidth - paddingLeft - paddingRight);
  const scaleY = (retention: number) =>
    paddingTop + (1 - retention / 100) * (chartHeight - paddingTop - paddingBottom);

  // Generate SVG Path for a given stability S
  const generateDecayPath = (sVal: number) => {
    const points: string[] = [];
    for (let d = 0; d <= 30; d += 1) {
      const r = calculateRetention(d, sVal);
      const x = scaleX(d);
      const y = scaleY(r);
      points.push(`${d === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return points.join(" ");
  };

  // ---------------------------------------------------------------------------
  // 🏆 Celebratory Completion Screen
  // ---------------------------------------------------------------------------
  if (completed) {
    const totalCards = activeDeck.length;
    const masteredCount = masteredCardIds.size;
    const retentionRate = Math.round(
      (masteredCount / Math.max(1, totalCards)) * 100
    );

    return (
      <div className="my-4 pt-4 pb-6 border-b border-white/[0.08] relative overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/[0.06] relative z-10">
          <div className="flex items-center gap-2.5">
            <span className="nothing-dot-red" />
            <div>
              <span className="font-heading text-[14px] font-bold text-white block uppercase tracking-wider">
                Review complete
              </span>
              <span className="font-mono text-[10px] text-zinc-400">
                Review intervals updated from your answers
              </span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 text-white border border-white/20 font-mono text-[11px] font-semibold">
            <CheckCircle2 className="size-3.5" />
            100% COVERED
          </span>
        </div>

        {/* Main Result Bento */}
        <div className="py-8 grid grid-cols-1 md:grid-cols-3 gap-6 items-center relative z-10">
          {/* Circular Retention Ring */}
          <div className="flex flex-col items-center justify-center p-6 bg-white/[0.02] border border-white/[0.06]">
            <div className="relative size-32 grid place-items-center mb-3">
              <svg className="size-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  className="stroke-white/[0.06]"
                  strokeWidth="8"
                  fill="transparent"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="#FFFFFF"
                  strokeWidth="8"
                  strokeDasharray={2 * Math.PI * 40}
                  strokeDashoffset={
                    2 * Math.PI * 40 * (1 - (retentionRate || 85) / 100)
                  }
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-1000 ease-out"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="font-heading text-2xl font-bold text-white tracking-tight">
                  {retentionRate}%
                </span>
                <span className="font-mono text-[9px] uppercase tracking-wider text-zinc-400">
                  PROJECTED
                </span>
              </div>
            </div>
            <span className="font-heading text-[12px] font-bold text-zinc-300 uppercase tracking-wider">
              SM-2 Retention Index
            </span>
          </div>

          {/* Gamified Stats */}
          <div className="md:col-span-2 space-y-3">
            <div className="p-4 bg-white/[0.02] border border-white/[0.06] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-10 bg-white/10 border border-white/20 grid place-items-center text-white">
                  <Flame className="size-5" />
                </div>
                <div>
                  <span className="font-mono text-[10px] uppercase text-zinc-400 block font-semibold">
                    Recall Streak
                  </span>
                  <span className="font-heading text-[16px] font-bold text-white">
                    {streak} Consecutive Perfects
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span className="font-mono text-[10px] uppercase text-zinc-400 block font-semibold">
                  Practice points
                </span>
                <span className="font-mono text-[16px] font-bold text-white">
                  +{xp} XP
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 bg-white/[0.02] border border-white/[0.06]">
                <span className="font-mono text-[10px] text-zinc-400 block uppercase">
                  Mastered Concepts
                </span>
                <span className="font-heading text-[15px] font-bold text-white">
                  {masteredCount} of {totalCards}
                </span>
              </div>
              <div className="p-3.5 bg-white/[0.02] border border-white/[0.06]">
                <span className="font-mono text-[10px] text-zinc-400 block uppercase">
                  Progress
                </span>
                <span className="font-heading text-[14px] font-bold text-white">
                  {getXpTitle(xp)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="pt-4 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-3 relative z-10">
          <div className="flex items-center gap-2">
            {weakCardIds.size > 0 && (
              <button
                onClick={handleReinforceWeak}
                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 px-4 py-2 font-heading text-[12px] font-bold text-white border border-white/20 transition-all active:scale-95 shadow-sm"
              >
                <Zap className="size-3.5" />
                <span>Reinforce Weak Cards ({weakCardIds.size})</span>
              </button>
            )}
            <button
              onClick={handleRestartFull}
              className="inline-flex items-center gap-2 bg-white px-5 py-2 font-heading text-[12px] font-bold text-black hover:bg-zinc-200 transition-all shadow-md active:scale-95 border border-white/20"
            >
              <RotateCcw className="size-3.5" />
              <span>Restart Full Deck</span>
            </button>
          </div>

          <span className="font-mono text-[11px] text-zinc-400">
            Next optimal review in:{" "}
            <span className="text-white font-semibold">24 hours</span>
          </span>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 🖥️ Active Deck View
  // ---------------------------------------------------------------------------
  return (
    <div className="my-4 pt-4 pb-6 border-b border-white/[0.08] relative overflow-hidden transition-all">
      {/* Dynamic XP floating gain badge */}
      <AnimatePresence>
        {recentXpGain && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.8 }}
            animate={{ opacity: 1, y: -15, scale: 1.1 }}
            exit={{ opacity: 0, y: -30 }}
            className="absolute top-6 right-8 z-30 pointer-events-none px-3 py-1 bg-white text-black font-mono text-[12px] font-bold"
          >
            +{recentXpGain} XP
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Telemetry & Mode Nav */}
      <div className="flex flex-wrap items-center justify-between pb-4 mb-5 border-b border-white/[0.06] gap-3">
        {/* Left: Emblem & Deck Title */}
        <div className="flex items-center gap-3">
          <div className="size-8 bg-white/5 border border-white/10 grid place-items-center">
            <span className="nothing-dot-red" />
          </div>
          <div>
            <h3 className="font-ndot text-[15px] font-bold text-white tracking-wide flex items-center gap-2 uppercase">
              {deckTitle}
            </h3>
            <div className="flex items-center gap-2 font-mono text-[10px] text-zinc-400">
              <span>Spaced review</span>
              <span className="text-zinc-600">•</span>
              <span className="text-zinc-300">
                CARD 0{currentIndex + 1} // 0{deck.length}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Gamified Telemetry & Mode Tabs */}
        <div className="flex items-center gap-2.5">
          {/* Flame Streak */}
          <div
            className={`flex items-center gap-1.5 px-3 py-1 border transition-all ${
              streak > 0
                ? "bg-white/10 border-white/30 text-white font-bold"
                : "bg-white/[0.03] border-white/[0.08] text-zinc-400"
            }`}
          >
            <Flame className="size-3.5" />
            <span className="font-mono text-[11px]">
              {streak} STREAK
            </span>
          </div>

          {/* XP Pill */}
          <div className="flex items-center gap-1.5 px-3 py-1 bg-white/5 border border-white/10 text-white">
            <Zap className="size-3.5" />
            <span className="font-mono text-[11px] font-bold">{xp} XP</span>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setMode("flip");
                setIsFlipped(false);
              }}
              className={`py-1 font-mono text-[11px] uppercase transition-colors ${
                mode === "flip"
                  ? "text-white font-bold border-b border-white"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              [ FLIP ]
            </button>
            <button
              onClick={() => {
                setMode("cloze");
                setRevealedClozeIndices(new Set());
              }}
              className={`py-1 font-mono text-[11px] uppercase transition-colors ${
                mode === "cloze"
                  ? "text-white font-bold border-b border-white"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              [ CLOZE ]
            </button>
            <button
              onClick={() => setMode("decay")}
              className={`py-1 font-mono text-[11px] uppercase transition-colors ${
                mode === "decay"
                  ? "text-white font-bold border-b border-white"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              [ DECAY ]
            </button>
          </div>
        </div>
      </div>

      {/* Concept Header & Tier Badges */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.04] pb-2">
        <div className="flex items-center gap-3">
          <span className="nothing-dot-red shrink-0" />
          <span className="font-mono text-[11px] uppercase font-bold text-white tracking-wider">
            [ {currentCard.concept} ]
          </span>
          {currentCard.category && (
            <span className="font-mono text-[10px] text-zinc-500">
              // {currentCard.category}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {currentCard.difficultyTier && (
            <span className="font-mono text-[10px] font-semibold text-zinc-400 uppercase">
              {currentCard.difficultyTier} Tier
            </span>
          )}
          <span className="font-mono text-[10px] text-zinc-500">
            EASINESS:{" "}
            <span className="text-zinc-200 font-semibold">
              {activeStat ? activeStat.easeFactor.toFixed(2) : "2.50"}
            </span>
          </span>
        </div>
      </div>

      {/* ======================================================================= */}
      {/* 🚀 MODE 1: HOLOGRAPHIC 3D FLIP                                          */}
      {/* ======================================================================= */}
      {mode === "flip" && (
        <div className="space-y-4">
          {/* 3D Perspective Card Container */}
          <div
            style={{ perspective: "1200px" }}
            className="w-full select-none cursor-pointer"
            onClick={() => setIsFlipped(!isFlipped)}
          >
            <motion.div
              animate={{ rotateY: isFlipped ? 180 : 0 }}
              transition={{ duration: 0.6, type: "spring", stiffness: 260, damping: 25 }}
              style={{ transformStyle: "preserve-3d" }}
              className="relative min-h-[280px] w-full border-b border-white/[0.08] hover:border-white/20 transition-colors"
            >
              {/* ---------------- FRONT FACE (Question) ---------------- */}
              <div
                style={{ backfaceVisibility: "hidden" }}
                className={`absolute inset-0 p-6 flex flex-col justify-between ${
                  isFlipped ? "pointer-events-none" : ""
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400 font-semibold flex items-center gap-1.5">
                      <span className="nothing-dot-red" />
                      Active Retrieval Question
                    </span>

                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      {/* Socratic Hint Toggle */}
                      {currentCard.socraticHint && (
                        <button
                          onClick={() => setShowHint(!showHint)}
                          className={`p-1.5 border transition-all ${
                            showHint
                              ? "bg-white text-black border-white"
                              : "bg-white/[0.03] text-zinc-400 hover:text-white border-white/[0.06]"
                          }`}
                          title="Toggle Socratic Hint"
                        >
                          <Lightbulb className="size-4" />
                        </button>
                      )}

                      {/* Text-to-Speech */}
                      <button
                        onClick={() => handleSpeak(currentCard.question)}
                        className={`p-1.5 border transition-all ${
                          isSpeaking
                            ? "bg-white text-black border-white"
                            : "bg-white/[0.03] text-zinc-400 hover:text-white border-white/[0.06]"
                        }`}
                        title="Pronounce Question"
                      >
                        {isSpeaking ? (
                          <VolumeX className="size-4" />
                        ) : (
                          <Volume2 className="size-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Socratic Hint Dropdown */}
                  <AnimatePresence>
                    {showHint && currentCard.socraticHint && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mb-4 overflow-hidden bg-white/[0.04] border border-white/10 p-3.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-start gap-2 text-zinc-200">
                          <Lightbulb className="size-4 shrink-0 mt-0.5 text-zinc-400" />
                          <div>
                            <span className="font-mono text-[10px] uppercase font-bold tracking-wider block mb-1 text-zinc-400">
                              // SOCRATIC HINT
                            </span>
                            <p className="font-sans text-[12px] leading-relaxed text-zinc-300">
                              {currentCard.socraticHint}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <p className="font-heading text-[17px] sm:text-[18px] font-bold text-white leading-relaxed">
                    {currentCard.question}
                  </p>
                </div>

                <div className="pt-6 flex items-center justify-between border-t border-white/[0.04] font-mono text-[11px] text-zinc-400">
                  <span className="flex items-center gap-1.5 text-zinc-400">
                    <Brain className="size-3.5 text-zinc-400" />
                    Recall target architecture before flipping
                  </span>
                  <span className="text-white font-semibold flex items-center gap-1">
                    INSPECT ANSWER →
                  </span>
                </div>
              </div>

              {/* ---------------- BACK FACE (Rich Bento) ---------------- */}
              <div
                style={{
                  backfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                }}
                className={`absolute inset-0 p-6 flex flex-col justify-between overflow-y-auto max-h-[580px] custom-scrollbar ${
                  !isFlipped ? "pointer-events-none" : ""
                }`}
              >
                <div className="space-y-4">
                  {/* Top Back Header */}
                  <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-white font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="size-3.5" />
                      Target answer
                    </span>

                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleSpeak(currentCard.answer)}
                        className="p-1.5 bg-white/[0.03] text-zinc-400 hover:text-white border border-white/[0.06] transition-all"
                        title="Pronounce Answer"
                      >
                        <Volume2 className="size-4" />
                      </button>
                    </div>
                  </div>

                  {/* Core Answer */}
                  <p className="font-heading text-[15px] font-bold text-white leading-relaxed pb-3 border-b border-white/[0.06]">
                    {currentCard.answer}
                  </p>

                  {/* Fluidic Detail Modules */}
                  <div className="divide-y divide-white/[0.06] pt-1" onClick={(e) => e.stopPropagation()}>
                    {/* Module 1: Mnemonic Anchor */}
                    {currentCard.mnemonic && (
                      <div className="py-3">
                        <div className="flex items-center gap-1.5 text-zinc-500 font-mono text-[10px] uppercase mb-1">
                          <Brain className="size-3 text-zinc-400" />
                          <span>// MNEMONIC ANCHOR</span>
                        </div>
                        <p className="font-heading text-[13px] font-bold text-white">
                          {currentCard.mnemonic}
                        </p>
                      </div>
                    )}

                    {/* Module 2: Deep Analysis */}
                    {currentCard.deepAnalysis && (
                      <div className="py-3">
                        <div className="flex items-center gap-1.5 text-zinc-500 font-mono text-[10px] uppercase mb-1">
                          <Layers className="size-3 text-zinc-400" />
                          <span>// DEEP ANALYSIS</span>
                        </div>
                        <p className="font-sans text-[12px] text-zinc-300 leading-relaxed">
                          {currentCard.deepAnalysis}
                        </p>
                      </div>
                    )}

                    {/* Module 3: Interview / Common Trap */}
                    {currentCard.commonTrap && (
                      <div className="py-3">
                        <div className="flex items-center gap-1.5 text-zinc-500 font-mono text-[10px] uppercase mb-1">
                          <ShieldAlert className="size-3 text-zinc-400" />
                          <span>// CRITICAL PITFALL</span>
                        </div>
                        <p className="font-sans text-[12px] text-zinc-300 leading-relaxed">
                          {currentCard.commonTrap}
                        </p>
                      </div>
                    )}

                    {/* Module 4: Code Snippet */}
                    {currentCard.codeSnippet && (
                      <div className="py-3">
                        <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-white/[0.04]">
                          <span className="font-mono text-[10px] text-zinc-500 flex items-center gap-1.5">
                            <Code2 className="size-3 text-zinc-400" />
                            <span>// VERIFICATION SNIPPET</span>
                          </span>
                          <button
                            onClick={() => handleCopyCode(currentCard.codeSnippet!)}
                            className="flex items-center gap-1 font-mono text-[10px] text-zinc-400 hover:text-white transition-colors"
                          >
                            {copiedCode ? (
                              <>
                                <Check className="size-3 text-white" />
                                <span className="text-white">COPIED</span>
                              </>
                            ) : (
                              <>
                                <Copy className="size-3" />
                                <span>COPY</span>
                              </>
                            )}
                          </button>
                        </div>
                        <pre className="font-mono text-[11px] text-zinc-300 overflow-x-auto leading-relaxed">
                          <code>{currentCard.codeSnippet}</code>
                        </pre>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-white/[0.04] flex items-center justify-between font-mono text-[10px] text-zinc-500">
                  <span>Rate recall quality to schedule interval</span>
                  <span className="text-zinc-400 hover:text-white">
                    FLIP BACK ↺
                  </span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* SM-2 Recall Rating Actions */}
          <div className="pt-3 border-t border-white/[0.06]">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/[0.04]">
              <span className="font-mono text-[10px] text-zinc-500 uppercase tracking-wider">
                Projected Intervals (SM-2):
              </span>
              <span className="font-mono text-[10px] text-zinc-400">
                Live Interval Engine
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {/* Again (q=1) */}
              <button
                onClick={() => handleRateRecall(1)}
                className="group py-2 text-left transition-colors border-b border-white/10 hover:border-red-400"
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className="font-heading text-[12px] font-bold text-zinc-300 group-hover:text-red-400">
                    Again
                  </span>
                  <span className="font-mono text-[10px] text-zinc-500">
                    {sm2Projections.again}
                  </span>
                </div>
                <span className="font-sans text-[10px] text-zinc-500 block">
                  Total reset
                </span>
              </button>

              {/* Hard (q=3) */}
              <button
                onClick={() => handleRateRecall(3)}
                className="group py-2 text-left transition-colors border-b border-white/10 hover:border-white"
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className="font-heading text-[12px] font-bold text-zinc-300 group-hover:text-white">
                    Hard
                  </span>
                  <span className="font-mono text-[10px] text-zinc-500">
                    {sm2Projections.hard}
                  </span>
                </div>
                <span className="font-sans text-[10px] text-zinc-500 block">
                  With hesitation
                </span>
              </button>

              {/* Good (q=4) */}
              <button
                onClick={() => handleRateRecall(4)}
                className="group py-2 text-left transition-colors border-b border-white/10 hover:border-white"
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className="font-heading text-[12px] font-bold text-zinc-200 group-hover:text-white">
                    Good
                  </span>
                  <span className="font-mono text-[10px] text-zinc-500">
                    {sm2Projections.good}
                  </span>
                </div>
                <span className="font-sans text-[10px] text-zinc-500 block">
                  Standard recall
                </span>
              </button>

              {/* Mastered / Easy (q=5) */}
              <button
                onClick={() => handleRateRecall(5)}
                className="group py-2 text-left transition-colors border-b border-white hover:border-white"
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className="font-heading text-[12px] font-bold text-white">
                    Mastered
                  </span>
                  <span className="font-mono text-[10px] text-zinc-400">
                    {sm2Projections.easy}
                  </span>
                </div>
                <span className="font-sans text-[10px] text-zinc-500 block">
                  Quick answer
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================= */}
      {/* 🧩 MODE 2: INTERACTIVE CLOZE DRILL                                     */}
      {/* ======================================================================= */}
      {mode === "cloze" && (
        <div className="space-y-4 py-2">
          <div className="space-y-4">
            {/* Header / Question Context */}
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
              <span className="font-mono text-[11px] text-zinc-400 uppercase tracking-wider font-semibold flex items-center gap-2">
                <Brain className="size-3.5 text-white" />
                Fill in the blank
              </span>

              <button
                onClick={handleRevealAllClozes}
                className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-400 hover:text-white transition-colors"
              >
                {revealedClozeIndices.size === totalClozes ? (
                  <>
                    <EyeOff className="size-3.5" />
                    <span>[ HIDE ALL ]</span>
                  </>
                ) : (
                  <>
                    <Eye className="size-3.5" />
                    <span>[ REVEAL ALL ({revealedClozeIndices.size}/{totalClozes}) ]</span>
                  </>
                )}
              </button>
            </div>

            {/* Question prompt */}
            <div>
              <span className="font-mono text-[10px] uppercase text-zinc-500 block mb-1">
                Context Question:
              </span>
              <p className="font-heading text-[14px] text-zinc-300 font-semibold">
                {currentCard.question}
              </p>
            </div>

            {/* Cloze Masked Answer Area */}
            <div className="py-3 border-t border-b border-white/[0.06] leading-loose text-[15px] font-sans text-white">
              {clozeParts.map((part, index) => {
                if (!part.isCloze || part.tokenIndex === undefined) {
                  return <span key={index}>{part.text} </span>;
                }

                const isRevealed = revealedClozeIndices.has(part.tokenIndex);

                return (
                  <button
                    key={index}
                    onClick={() => toggleClozeToken(part.tokenIndex!)}
                    className={`inline-flex items-center gap-1 mx-1 px-2 py-0.5 font-mono text-[13px] font-bold transition-all border-b ${
                      isRevealed
                        ? "text-white border-white"
                        : "text-zinc-500 border-white/20 hover:text-zinc-300 cursor-pointer"
                    }`}
                  >
                    {isRevealed ? (
                      <>
                        <Check className="size-3 text-white" />
                        <span>{part.text}</span>
                      </>
                    ) : (
                      <span className="tracking-widest">
                        [ {part.text.replace(/[a-zA-Z0-9]/g, "•")} ]
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Completion Progress */}
            <div className="flex items-center justify-between pt-1 font-mono text-[10px] text-zinc-500">
              <div className="flex items-center gap-2">
                <div className="h-1 w-32 bg-white/[0.06] overflow-hidden">
                  <div
                    className="h-full bg-white transition-all duration-300"
                    style={{
                      width: `${
                        totalClozes > 0
                          ? (revealedClozeIndices.size / totalClozes) * 100
                          : 100
                      }%`,
                    }}
                  />
                </div>
                <span>
                  {revealedClozeIndices.size} / {totalClozes} Unmasked
                </span>
              </div>

              <span>Click any redacted token to toggle</span>
            </div>
          </div>

          {/* Rate Button Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-white/[0.06]">
            <button
              onClick={() => handleRateRecall(1)}
              className="py-2 text-left transition-colors border-b border-white/10 hover:border-red-400 text-zinc-400 hover:text-red-300 font-heading text-[12px] font-bold"
            >
              Again ({sm2Projections.again})
            </button>
            <button
              onClick={() => handleRateRecall(3)}
              className="py-2 text-left transition-colors border-b border-white/10 hover:border-white text-zinc-300 font-heading text-[12px] font-bold"
            >
              Hard ({sm2Projections.hard})
            </button>
            <button
              onClick={() => handleRateRecall(4)}
              className="py-2 text-left transition-colors border-b border-white/10 hover:border-white text-white font-heading text-[12px] font-bold"
            >
              Good ({sm2Projections.good})
            </button>
            <button
              onClick={() => handleRateRecall(5)}
              className="py-2 text-left transition-colors border-b border-white text-white font-heading text-[12px] font-bold"
            >
              Mastered ({sm2Projections.easy})
            </button>
          </div>
        </div>
      )}

      {/* ======================================================================= */}
      {/* 📈 MODE 3: EBBINGHAUS DECAY CURVE                                      */}
      {/* ======================================================================= */}
      {mode === "decay" && (
        <div className="space-y-4 py-2">
          <div className="space-y-4">
            {/* Chart Title & Formula */}
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
              <div className="flex items-center gap-2">
                <TrendingUp className="size-3.5 text-white" />
                <span className="font-heading text-[13px] font-bold text-white uppercase tracking-wider">
                  Ebbinghaus Retention Decay Curve (R = e^(-t/S))
                </span>
              </div>
              <span className="font-mono text-[10px] text-zinc-500">
                Stability S = {stability} days
              </span>
            </div>

            {/* Interactive SVG Chart */}
            <div className="relative w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                className="w-full h-auto select-none"
              >
                {/* Horizontal Grid lines */}
                {[100, 75, 50, 25, 0].map((ret) => {
                  const y = scaleY(ret);
                  return (
                    <g key={ret}>
                      <line
                        x1={paddingLeft}
                        y1={y}
                        x2={chartWidth - paddingRight}
                        y2={y}
                        stroke="rgba(255, 255, 255, 0.05)"
                        strokeDasharray="2 2"
                      />
                      <text
                        x={paddingLeft - 8}
                        y={y + 3}
                        fill="rgba(255, 255, 255, 0.3)"
                        fontSize="9"
                        fontFamily="monospace"
                        textAnchor="end"
                      >
                        {ret}%
                      </text>
                    </g>
                  );
                })}

                {/* Vertical Day Lines (0, 5, 10, 15, 20, 25, 30) */}
                {[0, 5, 10, 15, 20, 25, 30].map((d) => {
                  const x = scaleX(d);
                  return (
                    <g key={d}>
                      <line
                        x1={x}
                        y1={paddingTop}
                        x2={x}
                        y2={chartHeight - paddingBottom}
                        stroke="rgba(255, 255, 255, 0.04)"
                      />
                      <text
                        x={x}
                        y={chartHeight - paddingBottom + 14}
                        fill="rgba(255, 255, 255, 0.35)"
                        fontSize="9"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        D{d}
                      </text>
                    </g>
                  );
                })}

                {/* Curve 1: Zero Review Baseline (S = 1.2 days) */}
                <path
                  d={generateDecayPath(1.2)}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.2)"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />

                {/* Curve 2: Standard 1st Review (S = 4.0 days) */}
                <path
                  d={generateDecayPath(4.0)}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.4)"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />

                {/* Curve 3: Dynamic Current Card Curve (S = stability) */}
                <path
                  d={generateDecayPath(stability)}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />

                {/* Cursor marker for decayTimelineDay */}
                {(() => {
                  const x = scaleX(decayTimelineDay);
                  const retVal = calculateRetention(decayTimelineDay, stability);
                  const y = scaleY(retVal);
                  return (
                    <g>
                      <line
                        x1={x}
                        y1={paddingTop}
                        x2={x}
                        y2={chartHeight - paddingBottom}
                        stroke="rgba(255, 255, 255, 0.3)"
                        strokeDasharray="2 2"
                      />
                      <circle
                        cx={x}
                        cy={y}
                        r="4.5"
                        fill="#FFFFFF"
                        stroke="#000000"
                        strokeWidth="1.5"
                      />
                    </g>
                  );
                })()}
              </svg>
            </div>

            {/* Interactive Timeline Slider & Telemetry */}
            <div className="pt-2 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase text-zinc-400 font-semibold">
                  Simulate Days Elapsed (t):
                </span>
                <span className="font-mono text-[11px] font-bold text-white">
                  Day {decayTimelineDay} →{" "}
                  {calculateRetention(decayTimelineDay, stability)}% Retention
                </span>
              </div>

              <input
                type="range"
                min="0"
                max="30"
                value={decayTimelineDay}
                onChange={(e) => setDecayTimelineDay(Number(e.target.value))}
                className="w-full accent-white cursor-pointer"
              />

              {/* SM-2 Telemetry Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                <div className="p-2.5 bg-white/[0.02] border border-white/[0.06]">
                  <span className="font-mono text-[9px] uppercase text-zinc-500 block">
                    Repetitions (n)
                  </span>
                  <span className="font-mono text-[12px] font-bold text-white">
                    {activeStat ? activeStat.repetitions : 0}
                  </span>
                </div>
                <div className="p-2.5 bg-white/[0.02] border border-white/[0.06]">
                  <span className="font-mono text-[9px] uppercase text-zinc-500 block">
                    Ease Factor (EF)
                  </span>
                  <span className="font-mono text-[12px] font-bold text-white">
                    {activeStat ? activeStat.easeFactor.toFixed(2) : "2.50"}
                  </span>
                </div>
                <div className="p-2.5 bg-white/[0.02] border border-white/[0.06]">
                  <span className="font-mono text-[9px] uppercase text-zinc-500 block">
                    Stability (S)
                  </span>
                  <span className="font-mono text-[12px] font-bold text-white">
                    {stability}d
                  </span>
                </div>
                <div className="p-2.5 bg-white/[0.02] border border-white/[0.06]">
                  <span className="font-mono text-[9px] uppercase text-zinc-500 block">
                    Next Due
                  </span>
                  <span className="font-mono text-[12px] font-bold text-zinc-300">
                    {sm2Projections.good}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Rating Action in Decay mode */}
          <div className="flex items-center justify-between pt-1">
            <button
              onClick={() => handleRateRecall(4)}
              className="w-full py-2.5 bg-white hover:bg-zinc-200 text-black font-heading text-[12px] font-bold transition-all"
            >
              Verify Memory & Advance to Next Card →
            </button>
          </div>
        </div>
      )}

      {/* Bottom Navigation Strip */}
      <div className="mt-5 pt-4 border-t border-white/[0.06] flex items-center justify-between">
        <button
          onClick={() => {
            if (currentIndex > 0) {
              setCurrentIndex((prev) => prev - 1);
              setIsFlipped(false);
              setShowHint(false);
              setRevealedClozeIndices(new Set());
            }
          }}
          disabled={currentIndex === 0}
          className="font-mono text-[11px] text-zinc-400 hover:text-white disabled:opacity-30 disabled:hover:text-zinc-400 transition-colors"
        >
          ← Previous Concept
        </button>

        <span className="font-mono text-[10px] text-zinc-500">
          MayuronOS SuperMemo-2 Spaced Retrieval Kernel
        </span>

        <button
          onClick={() => {
            if (currentIndex < deck.length - 1) {
              setCurrentIndex((prev) => prev + 1);
              setIsFlipped(false);
              setShowHint(false);
              setRevealedClozeIndices(new Set());
            } else {
              setCompleted(true);
            }
          }}
          className="font-mono text-[11px] text-white hover:underline transition-colors"
        >
          {currentIndex < deck.length - 1 ? "Next Concept →" : "Finish Session ✓"}
        </button>
      </div>
    </div>
  );
}
