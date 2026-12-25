"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export interface Capability {
  label: string;
  title: string;
  body: string;
  href: string;
}

interface CapabilityTabsProps {
  capabilities: Capability[];
}

export function CapabilityTabs({ capabilities }: CapabilityTabsProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeCapability = capabilities[activeIndex];

  return (
    <div>
      <div
        className="flex gap-2 overflow-x-auto border-b border-white/8 pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="tablist"
        aria-label="MayuronOS capabilities"
      >
        {capabilities.map((capability, index) => {
          const isActive = activeIndex === index;
          return (
            <button
              key={capability.label}
              id={`capability-tab-${index}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls="capability-panel"
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveIndex(index)}
              className={`shrink-0 rounded-full px-5 py-2.5 text-[13px] font-medium transition-[background-color,color,transform] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${
                isActive
                  ? "bg-white font-semibold text-black"
                  : "bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white"
              }`}
            >
              {capability.label}
            </button>
          );
        })}
      </div>

      <div
        id="capability-panel"
        role="tabpanel"
        aria-labelledby={`capability-tab-${activeIndex}`}
        className="grid gap-8 pt-8 sm:grid-cols-[1fr_auto] sm:items-end"
      >
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#49F112]">
            0{activeIndex + 1} / 0{capabilities.length}
          </p>
          <h3 className="mt-3 max-w-xl text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl">
            {activeCapability.title}
          </h3>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-zinc-400">
            {activeCapability.body}
          </p>
        </div>

        <Link
          href={activeCapability.href}
          aria-label={`Explore ${activeCapability.label}`}
          className="group grid size-16 place-items-center rounded-full bg-white text-black shadow-xl transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white active:scale-95 sm:size-20"
        >
          <ArrowUpRight className="size-6 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>
    </div>
  );
}
