"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Sparkles, Search } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { ThreeSystemWidget, VisualArchetype } from "@/components/generative/three-system-widget";
import {
  synthesize3DArchitectureForPrompt,
  Spatial3DArchitecture,
} from "@/lib/ai/spatial-architecture-synthesizer";

const ARCHITECTURE_PRESETS = [
  {
    id: "event-loop",
    label: "JavaScript Event Loop",
    sub: "Call stack • Microtasks",
    query: "Explain the JavaScript event loop, call stack, microtask queue, macrotask queue, and rendering cycle",
  },
  {
    id: "raft",
    label: "Raft Consensus",
    sub: "Election • Replication • Safety",
    query: "Teach Raft consensus including leader election, log replication, split votes, and failure recovery",
  },
  {
    id: "kafka",
    label: "Kafka Internals",
    sub: "Partitions • ISR • Consumer groups",
    query: "Teach how Kafka partitions, brokers, replication, consumer groups, offsets, and rebalancing work",
  },
  {
    id: "transformer",
    label: "Transformer Attention",
    sub: "Tokens • QKV • Softmax",
    query: "Explain transformer self-attention from token embeddings through Q, K, V projection, scaled dot product, softmax, and output",
  },
  {
    id: "react-rendering",
    label: "React Rendering",
    sub: "Fiber • Reconciliation • Commit",
    query: "Teach React rendering from state update through Fiber scheduling, reconciliation, render phase, and DOM commit",
  },
];

type LearningLevel = "beginner" | "intermediate" | "advanced";

function VisualizeWorkspace() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q");
  const handledQueryRef = useRef<string | null>(null);

  const [promptInput, setPromptInput] = useState(initialQuery || "");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [learningLevel, setLearningLevel] = useState<LearningLevel>("intermediate");
  const [currentArchitecture, setCurrentArchitecture] = useState<Spatial3DArchitecture>(() =>
    synthesize3DArchitectureForPrompt(initialQuery || "Explain the JavaScript event loop")
  );

  const handleGenerate = async (query: string) => {
    if (!query.trim() || isGenerating) return;
    setIsGenerating(true);
    setGenerationError(null);

    try {
      const res = await fetch("/api/synthesize-3d", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: query, learningLevel }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `AI generation failed (${res.status})`);
      }

      const arch = await res.json();
      setCurrentArchitecture(arch);
    } catch (err: unknown) {
      console.error("[3D Generation Error]:", err);
      setGenerationError(err instanceof Error ? err.message : "Failed to generate 3D architecture");
      const fallback = synthesize3DArchitectureForPrompt(query);
      setCurrentArchitecture(fallback);
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    if (initialQuery && handledQueryRef.current !== initialQuery) {
      handledQueryRef.current = initialQuery;
      setPromptInput(initialQuery);
      void handleGenerate(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#000000] text-white selection:bg-white selection:text-black">
      {/* ─── Top Header ────────────────────────────────────────────── */}
      <header className="sticky top-0 mx-auto flex h-16 w-full max-w-7xl shrink-0 items-center justify-between px-6 lg:px-12 bg-[#000000]/80 backdrop-blur-2xl z-20 border-b border-white/[0.06]">
        <div className="flex items-center gap-4">
          <BrandLogo size="md" />
          <span className="text-white/15 hidden sm:inline">/</span>
          <span className="hidden sm:inline text-[13px] font-medium text-zinc-400">Visualize 3D</span>
        </div>

        <nav className="flex items-center gap-5 text-[13px]">
          <Link
            href="/learn"
            className="inline-flex items-center gap-1.5 font-medium text-zinc-400 transition-colors hover:text-white"
          >
            <ArrowLeft className="size-3.5" />
            <span>Studio</span>
          </Link>
          <Link href="/swarm" className="text-zinc-400 hover:text-white transition-colors hidden sm:inline">
            Design Review
          </Link>
          <Link href="/analytics" className="text-zinc-400 hover:text-white transition-colors hidden sm:inline">
            Progress
          </Link>
        </nav>
      </header>

      {/* ─── Main Viewport ─────────────────────────────────────────── */}
      <main className="flex-1 px-6 py-8 lg:px-12 max-w-7xl mx-auto w-full space-y-8">
        <div className="border-b border-white/[0.08] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="mb-2 font-mono text-[10px] uppercase tracking-widest text-[#00C3FF]">
              Spatial concept explorer
            </p>
            <h1 className="font-bricolage text-[32px] sm:text-[42px] font-bold tracking-[-0.03em] text-white leading-tight">
              Learn software concepts in 3D
            </h1>
            <p className="mt-1.5 max-w-xl font-bricolage text-[15px] sm:text-[16px] font-normal leading-relaxed text-zinc-400">
              Inspect any architecture, algorithm, runtime, or protocol as an interactive 3D mental model with stage-by-stage explanations.
            </p>
          </div>

          <Link
            href={`/learn?q=${encodeURIComponent(`Quiz me on ${currentArchitecture.title}`)}`}
            className="inline-flex items-center gap-1.5 font-mono text-[12px] text-[#49F112] hover:text-white transition-colors shrink-0"
          >
            <span>Quiz this model in Studio</span>
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>

        <div className="space-y-6">
          {/* Dynamic AI Architecture Search & Prompt Generator */}
          <div className="pb-4 border-b border-white/[0.08]">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleGenerate(promptInput);
              }}
              className="flex items-center gap-3"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-500" />
                <input
                  type="text"
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  placeholder="What do you want to understand? e.g. How does an LLM Transformer KV Cache work?"
                  className="w-full bg-transparent pl-10 pr-4 py-3 font-bricolage text-[16px] text-white placeholder:text-zinc-500 border-b border-white/[0.15] focus:outline-none focus:border-white transition-all"
                />
              </div>
              <button
                type="submit"
                disabled={isGenerating}
                className={`flex items-center gap-2 rounded-full px-6 py-2.5 font-sans text-[13px] font-semibold transition-all shrink-0 ${
                  isGenerating
                    ? "bg-zinc-700 text-zinc-400 cursor-wait"
                    : "bg-white text-black hover:bg-zinc-200"
                }`}
              >
                {isGenerating ? (
                  <>
                    <div className="size-4 border-2 border-t-white border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin" />
                    <span>Building…</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="size-4 text-black" />
                    <span>Create model</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Explain for:</span>
              {(["beginner", "intermediate", "advanced"] as LearningLevel[]).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setLearningLevel(level)}
                  className={`rounded-full border px-3 py-1 text-[11px] font-mono capitalize transition-colors ${
                    learningLevel === level
                      ? "border-[#49F112]/40 bg-[#49F112]/10 text-[#49F112] font-bold"
                      : "border-white/10 text-zinc-500 hover:text-white"
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>

            {/* Presets Chips */}
            <div className="mt-3.5 flex flex-wrap items-center gap-2 pt-2">
              <span className="font-mono text-[10px] text-zinc-500 uppercase tracking-wider mr-1">
                Examples
              </span>
              {ARCHITECTURE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => {
                    setPromptInput(preset.query);
                    handleGenerate(preset.query);
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1 text-left font-mono text-[11px] transition-all border-b border-white/[0.08] ${
                    currentArchitecture.title.toLowerCase().includes(preset.id)
                      ? "text-white font-bold border-white"
                      : "text-zinc-400 hover:text-white hover:border-white/30"
                  }`}
                >
                  <span>{preset.label}</span>
                  <span className="text-[9px] opacity-60 hidden sm:inline">({preset.sub})</span>
                </button>
              ))}
            </div>
          </div>

          {generationError && (
            <div className="py-2 border-b border-amber-500/30 flex items-center gap-3">
              <span className="text-zinc-300 text-[12px] font-mono">⚠ {generationError}</span>
              <span className="text-zinc-500 text-[11px]">Showing local fallback model.</span>
            </div>
          )}

          <ThreeSystemWidget
            title={currentArchitecture.title}
            visualArchetype={currentArchitecture.visualArchetype as VisualArchetype}
            description={currentArchitecture.description}
            architectureSummary={currentArchitecture.architectureSummary}
            keyTradeoffs={currentArchitecture.keyTradeoffs}
            learningObjective={currentArchitecture.learningObjective}
            prerequisites={currentArchitecture.prerequisites}
            misconceptions={currentArchitecture.misconceptions}
            difficulty={currentArchitecture.difficulty || learningLevel}
            nodes={currentArchitecture.nodes}
            conduits={currentArchitecture.conduits}
          />
        </div>
      </main>
    </div>
  );
}

export default function VisualizePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#000000] text-white grid place-items-center font-mono text-xs text-zinc-500">
          Loading 3D Concept Explorer...
        </div>
      }
    >
      <VisualizeWorkspace />
    </Suspense>
  );
}
