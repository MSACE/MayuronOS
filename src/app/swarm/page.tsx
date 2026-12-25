"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Send,
  Loader2,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { SWARM_AGENTS, SwarmDebate } from "@/lib/ai/agent-swarm";
import { SwarmDeliberationWidget } from "@/components/generative/swarm-deliberation-widget";
import {
  SwarmConsensusSymbol,
  TypeGuardShieldSymbol,
  NeuralGatewaySymbol,
} from "@/components/ui/custom-symbols";

const REAL_WORLD_SCENARIOS = [
  {
    topic: "PostgreSQL with pgvector vs Dedicated Vector DB for 10M Embeddings",
    tag: "Vector & DB",
  },
  {
    topic: "Redis In-Memory Session Store vs JWT Stateless Tokens in Microservices",
    tag: "Auth & Security",
  },
  {
    topic: "GraphQL Federation vs Modular tRPC with HTTP/2 Multiplexing",
    tag: "API Architecture",
  },
  {
    topic: "Kafka Partition Rebalancing vs RabbitMQ AMQP for Outbox Pattern",
    tag: "Event Bus",
  },
  {
    topic: "React 19 Server Components vs Client-Side SWR for Real-Time Dashboards",
    tag: "Frontend & Latency",
  },
];

function SwarmWorkspace() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q");
  const handledQueryRef = useRef<string | null>(null);

  const [topicInput, setTopicInput] = useState(initialQuery || "");
  const [activeDebate, setActiveDebate] = useState<SwarmDebate | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSwarmDebate = async (targetTopic: string) => {
    if (!targetTopic.trim()) return;

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/swarm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: targetTopic }),
      });

      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }

      const data: SwarmDebate = await res.json();
      setActiveDebate(data);
    } catch (err: unknown) {
      console.error("[Swarm Request Failed]:", err);
      setError(err instanceof Error ? err.message : "Failed to review this decision");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery && handledQueryRef.current !== initialQuery) {
      handledQueryRef.current = initialQuery;
      setTopicInput(initialQuery);
      void runSwarmDebate(initialQuery);
    }
  }, [initialQuery]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (topicInput.trim() && !isLoading) {
      runSwarmDebate(topicInput.trim());
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#000000] text-white selection:bg-white selection:text-black">
      {/* ─── Top Header ────────────────────────────────────────────── */}
      <header className="sticky top-0 mx-auto flex h-16 w-full max-w-7xl shrink-0 items-center justify-between px-6 lg:px-12 bg-[#000000]/80 backdrop-blur-2xl z-20 border-b border-white/[0.06]">
        <div className="flex items-center gap-4">
          <BrandLogo size="md" />
          <span className="text-white/15 hidden sm:inline">/</span>
          <span className="hidden sm:inline text-[13px] font-medium text-zinc-400">
            Design Review
          </span>
        </div>

        <nav className="flex items-center gap-5 text-[13px]">
          <Link
            href="/learn"
            className="inline-flex items-center gap-1.5 font-medium text-zinc-400 transition-colors hover:text-white"
          >
            <ArrowLeft className="size-3.5" />
            <span>Studio</span>
          </Link>
          <Link href="/visualize" className="text-zinc-400 hover:text-white transition-colors hidden sm:inline">
            Visualize
          </Link>
          <Link href="/analytics" className="text-zinc-400 hover:text-white transition-colors hidden sm:inline">
            Progress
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
                Multi-perspective architecture panel
              </span>
            </div>
            <h1 className="font-bricolage text-[32px] font-bold tracking-tight text-white sm:text-[42px]">
              Work through a technical decision
            </h1>
            <p className="mt-2 max-w-2xl font-bricolage text-[16px] font-normal leading-relaxed text-zinc-400">
              Stress-test an architectural choice across system boundaries, latency, security, and developer experience before writing production code.
            </p>
          </div>

          {activeDebate && (
            <Link
              href={`/learn?q=${encodeURIComponent(`Build a code-sandbox or quiz based on this decision: ${activeDebate.topic}`)}`}
              className="inline-flex items-center gap-1.5 font-mono text-[12px] text-[#49F112] hover:text-white transition-colors shrink-0"
            >
              <span>Practice in Studio</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
          )}
        </div>

        {/* ─── Live Input Form (Floating Non-Box Surface) ─────────────── */}
        <div className="space-y-4">
          <form onSubmit={handleFormSubmit} className="space-y-4">
            <label
              htmlFor="topic-input"
              className="font-mono text-[11px] font-bold text-zinc-400 flex items-center gap-2 uppercase tracking-widest"
            >
              <span className="nothing-dot-white" />
              <span>Decision to review</span>
            </label>

            <div className="relative flex items-center">
              <input
                id="topic-input"
                type="text"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                placeholder="e.g. Should we use DynamoDB or PostgreSQL with partitioning for 50k writes/sec?"
                disabled={isLoading}
                className="w-full bg-transparent py-3.5 pl-1 pr-36 font-bricolage text-[16.5px] sm:text-[18px] text-white placeholder:text-zinc-500 border-b border-white/[0.15] focus:outline-none focus:border-white transition-all"
              />

              <div className="absolute right-0 flex items-center gap-1.5">
                <button
                  type="submit"
                  disabled={isLoading || !topicInput.trim()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2 font-sans text-[13px] font-semibold text-black hover:bg-zinc-200 transition-all disabled:opacity-40 active:scale-95"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      <span>Reviewing...</span>
                    </>
                  ) : (
                    <>
                      <span>Review</span>
                      <Send className="size-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>

          {/* Quick Scenario Rows */}
          <div className="pt-2">
            <span className="font-mono text-[10px] uppercase font-bold text-zinc-500 block mb-2">
              Example decisions
            </span>
            <div className="flex flex-wrap gap-2">
              {REAL_WORLD_SCENARIOS.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setTopicInput(item.topic);
                    runSwarmDebate(item.topic);
                  }}
                  disabled={isLoading}
                  className="inline-flex items-center gap-2 py-1 px-2.5 font-bricolage text-[13px] text-zinc-400 hover:text-white transition-all border-b border-white/[0.08] text-left active:scale-95 disabled:opacity-50"
                >
                  <span className="font-mono text-[9px] text-zinc-500 uppercase font-bold">
                    [{item.tag}]
                  </span>
                  <span className="truncate max-w-[300px]">{item.topic}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ─── 4 Specialized Perspectives (Frameless Columns) ──────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-4 border-t border-white/[0.08]">
          {SWARM_AGENTS.map((agent, i) => {
            const Icon =
              agent.id === "architect-prime"
                ? TypeGuardShieldSymbol
                : agent.id === "latency-zero"
                ? NeuralGatewaySymbol
                : agent.id === "secguard-alpha"
                ? TypeGuardShieldSymbol
                : SwarmConsensusSymbol;
            return (
              <div
                key={agent.id}
                className="py-4 border-b border-white/[0.08] transition-all"
              >
                <div className="flex items-center justify-between mb-3">
                  <Icon className="size-4 text-zinc-300" />
                  <span className="font-mono text-[10px] font-bold uppercase text-zinc-500">
                    Perspective 0{i + 1}
                  </span>
                </div>

                <h4 className="font-bricolage text-[16px] font-bold text-white">
                  {agent.name}
                </h4>
                <span className="font-mono text-[10px] text-zinc-500 block mt-0.5">
                  {agent.role}
                </span>

                <p className="font-bricolage text-[14px] text-zinc-400 mt-2 leading-relaxed">
                  {agent.specialty}
                </p>
              </div>
            );
          })}
        </div>

        {/* Error Notification */}
        {error && (
          <div className="py-3 border-b border-red-400/30 text-red-300 text-[14px] font-bricolage">
            {error}
          </div>
        )}

        {/* ─── Live Swarm Deliberation Output ───────────────────────── */}
        {activeDebate ? (
          <div className="animate-in fade-in duration-300">
            <SwarmDeliberationWidget customDebate={activeDebate} />
          </div>
        ) : (
          !isLoading && (
            <div className="py-10 text-center border-b border-white/[0.08] space-y-2">
              <span className="nothing-dot-red inline-block mb-1" />
              <h3 className="font-bricolage text-[18px] font-bold text-white">
                Ready for an architectural trade-off review
              </h3>
              <p className="font-bricolage text-[15px] text-zinc-400 max-w-md mx-auto leading-relaxed">
                Enter a technical decision above or click an example. Include traffic scale, latency targets, or consistency constraints for deeper analysis.
              </p>
            </div>
          )
        )}

        {/* Loading Skeleton */}
        {isLoading && (
          <div className="py-10 text-center border-b border-white/[0.08] space-y-3 animate-pulse">
            <Loader2 className="size-6 text-white animate-spin mx-auto" />
            <h3 className="font-bricolage text-[18px] font-bold text-white">
              Reviewing trade-offs across all 4 perspectives...
            </h3>
            <p className="font-mono text-[11px] text-zinc-400">
              Analyzing boundaries, p99 latency bottlenecks, attack surfaces, and implementation cost.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

export default function SwarmPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#000000] text-white grid place-items-center font-mono text-xs text-zinc-500">
          Loading Design Review...
        </div>
      }
    >
      <SwarmWorkspace />
    </Suspense>
  );
}
