import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import {
  NeuralGatewaySymbol,
  SpacedMemoryCrystalSymbol,
  TypeGuardShieldSymbol,
} from "@/components/ui/custom-symbols";
import { CapabilityTabs, type Capability } from "@/components/home/capability-tabs";
import { HeroGlobe } from "@/components/home/hero-globe";

const navigation = [
  { label: "Studio", href: "/learn" },
  { label: "Visualize", href: "/visualize" },
  { label: "Design Review", href: "/swarm" },
  { label: "Progress", href: "/analytics" },
];

const capabilities: Capability[] = [
  {
    label: "Ask and explore",
    title: "Turn a question into something you can work with.",
    body: "Move from explanation to understanding with runnable sandboxes, system diagrams, active-recall flashcards, and focused quizzes.",
    href: "/learn",
  },
  {
    label: "Review a decision",
    title: "See the trade-offs before you commit to a design.",
    body: "Compare performance, reliability, security, and delivery trade-offs before a design becomes expensive to change.",
    href: "/swarm",
  },
  {
    label: "See how it works",
    title: "Follow a concept through an interactive 3D model.",
    body: "Inspect services, databases, queues, and their runtime relationships through an interactive 3D model built for comprehension.",
    href: "/visualize",
  },
  {
    label: "Remember it",
    title: "Return to a concept before you forget it.",
    body: "Turn useful explanations into short recall prompts and schedule the next review from your answers.",
    href: "/learn",
  },
];

const principles = [
  {
    title: "The right format for the question",
    body: "Use an explanation, code example, visual model, or quiz according to what the concept needs.",
    icon: NeuralGatewaySymbol,
    accent: "text-[#49F112]",
  },
  {
    title: "Practice based on recall",
    body: "Spaced repetition turns useful explanations into a review plan that follows your actual recall performance.",
    icon: SpacedMemoryCrystalSymbol,
    accent: "text-[#A855F7]",
  },
  {
    title: "Interactive answers that stay usable",
    body: "Each lesson component is checked before it renders, so generated material remains predictable and accessible.",
    icon: TypeGuardShieldSymbol,
    accent: "text-[#00C3FF]",
  },
];

export default function Page() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#030305] text-white selection:bg-[#49F112] selection:text-black">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-black">
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-white/6 bg-[#030305]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-6 lg:px-12">
          <BrandLogo size="md" />

          <nav className="hidden items-center gap-7 text-[13px] font-medium text-zinc-400 md:flex" aria-label="Primary navigation">
            {navigation.map((item) => (
              <Link key={item.href} href={item.href} className="transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <Link href="/learn" className="group flex items-center gap-1.5 text-[13px] font-semibold text-white transition-opacity hover:opacity-80">
              <span className="hidden sm:inline">Open Studio</span>
              <span className="sm:hidden">Studio</span>
              <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </div>
      </header>

      <div id="content">
        <section className="relative mx-auto max-w-7xl px-5 pb-20 pt-14 sm:px-6 sm:pt-18 lg:px-12 lg:pb-28 lg:pt-20">
          <div className="pointer-events-none absolute -left-48 top-16 size-96 rounded-full bg-[#49F112]/5 blur-3xl" />
          <div className="grid items-center gap-4 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="relative z-10 max-w-xl">
              <h1 className="text-balance text-5xl font-bold leading-[1.02] tracking-[-0.045em] text-white sm:text-6xl lg:text-[72px]">
                Learn complex systems by working with them.
              </h1>
              <p className="mt-7 max-w-lg text-pretty text-[16px] leading-[1.75] text-zinc-400">
                MayuronOS turns software architecture into an active workspace—combining guided reasoning, runnable code, spatial diagrams, and memory practice.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Link href="/learn" className="group inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-[14px] font-semibold text-black shadow-xl shadow-white/10 transition-transform hover:-translate-y-0.5 active:scale-95">
                  Start learning
                  <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
                <Link href="/visualize" className="inline-flex h-12 items-center rounded-full border border-white/10 bg-white/5 px-6 text-[14px] font-medium text-zinc-300 transition-colors hover:bg-white/10 hover:text-white">
                  Explore in 3D
                </Link>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] font-mono text-zinc-500">
                <span className="uppercase tracking-wider">Jump in:</span>
                <Link href="/learn?q=Teach%20me%20Agentic%20RAG%20and%20tool-calling%20loops%20with%20a%20concept-diagram" className="text-zinc-300 hover:text-[#49F112] transition-colors">
                  Agentic RAG
                </Link>
                <Link href="/learn?q=Teach%20Redis%20data%20structures%20and%20memory%20encodings%20with%20an%20interactive%20redis%20code-sandbox" className="text-zinc-300 hover:text-[#00C3FF] transition-colors">
                  Redis CLI Lab
                </Link>
                <Link href="/learn?q=Teach%20the%20JavaScript%20event%20loop%20with%20a%20runnable%20JavaScript%20code-sandbox" className="text-zinc-300 hover:text-white transition-colors">
                  JS Event Loop
                </Link>
                <Link href="/learn?q=Quiz%20me%20on%20Raft%20consensus%20and%20leader%20election" className="text-zinc-300 hover:text-[#FFE600] transition-colors">
                  Raft Quiz
                </Link>
              </div>

            </div>

            <HeroGlobe />
          </div>
        </section>

        <section id="system" className="border-y border-white/6 bg-white/[0.018] py-20 lg:py-24">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-6 lg:grid-cols-[0.4fr_1fr] lg:gap-16 lg:px-12">
            <div>
              <p className="mb-4 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">Core capabilities</p>
              <h2 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
                One workspace.<br />Four ways to understand.
              </h2>
            </div>
            <CapabilityTabs capabilities={capabilities} />
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-20 sm:px-6 lg:px-12 lg:py-28">
          <div className="mb-12 max-w-2xl">
            <p className="mb-4 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">How it helps</p>
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">A practical way to learn technical work.</h2>
          </div>
          <div className="grid gap-px overflow-hidden rounded-3xl border border-white/8 bg-white/8 md:grid-cols-3">
            {principles.map((principle, index) => {
              const Icon = principle.icon;
              return (
                <article key={principle.title} className="group bg-[#07070a] p-7 transition-colors hover:bg-[#0c0c12] sm:p-8">
                  <div className="flex items-center justify-between">
                    <div className={`grid size-11 place-items-center rounded-2xl border border-white/8 bg-white/4 ${principle.accent}`}>
                      <Icon className="size-5" />
                    </div>
                    <span className="font-mono text-[10px] text-zinc-600">0{index + 1}</span>
                  </div>
                  <h3 className="mt-8 text-xl font-semibold tracking-tight text-white">{principle.title}</h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-zinc-400">{principle.body}</p>
                </article>
              );
            })}
          </div>
        </section>
      </div>

      <footer className="border-t border-white/6">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-12 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-12">
          <div>
            <p className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Build understanding, not just answers.</p>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-zinc-400">Open the studio and turn your next technical question into something you can inspect, run, and remember.</p>
          </div>
          <Link href="/learn" className="group inline-flex h-12 w-fit items-center gap-2 rounded-full bg-[#49F112] px-7 text-[14px] font-semibold text-black transition-transform hover:-translate-y-0.5 active:scale-95">
            Launch workspace
            <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>
      </footer>
    </main>
  );
}
