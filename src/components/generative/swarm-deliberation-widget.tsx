"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SwarmDebate } from "@/lib/ai/agent-swarm";
import {
  SwarmConsensusSymbol,
  TypeGuardShieldSymbol,
  NeuralGatewaySymbol,
} from "@/components/ui/custom-symbols";

export interface SwarmDeliberationWidgetProps {
  customDebate?: SwarmDebate;
}

export function SwarmDeliberationWidget({ customDebate }: SwarmDeliberationWidgetProps) {
  const debate = customDebate;
  const [activeStageIndex, setActiveStageIndex] = useState(
    debate && debate.messages.length > 0 ? debate.messages.length - 1 : 0
  );
  const [showBlueprint, setShowBlueprint] = useState(true);

  if (!debate) {
    return (
      <div className="my-4 border border-white/8 bg-white/[0.02] p-5 text-sm text-zinc-400">
        Add a technical decision to start a review.
      </div>
    );
  }

  const stageIcons = {
    Proposal: TypeGuardShieldSymbol,
    Critique: NeuralGatewaySymbol,
    "Security Audit": TypeGuardShieldSymbol,
    Consensus: SwarmConsensusSymbol,
  };

  const activeMsg = debate.messages[activeStageIndex] || debate.messages[0];

  return (
    <div className="my-4 pt-4 pb-6 border-b border-white/[0.08]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-2.5">
          <div className="size-8 bg-white/5 border border-white/10 grid place-items-center">
            <span className="nothing-dot-red" />
          </div>
          <div>
            <h3 className="font-ndot text-[14px] sm:text-[15px] font-bold text-white uppercase tracking-wider">
              Design review
            </h3>
            <span className="font-mono text-[10px] text-zinc-400">
              Four practical perspectives
            </span>
          </div>
        </div>

        {/* Consensus Badge */}
        <div className="text-zinc-300 font-mono text-[10px] bg-white/[0.04] border border-white/[0.08] py-1 px-3 uppercase">
          {debate.consensusScore}% agreement
        </div>
      </div>

      {/* Topic Title */}
      <div className="bg-white/[0.02] p-3.5 mb-5 border border-white/[0.06]">
        <span className="font-mono text-[10px] text-zinc-500 uppercase block mb-1">
          Decision
        </span>
        <p className="font-heading text-[14px] font-semibold text-zinc-100">
          {debate.topic}
        </p>
      </div>

      {/* Stage Step Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
        {debate.messages.map((msg, idx) => {
          const isSelected = activeStageIndex === idx;
          const Icon = stageIcons[msg.stage] || SwarmConsensusSymbol;
          return (
            <button
              key={idx}
              onClick={() => setActiveStageIndex(idx)}
              className={`p-2.5 text-left transition-all border ${
                isSelected
                  ? "bg-white text-black border-white shadow-md font-bold"
                  : "bg-white/[0.02] border-white/[0.04] hover:bg-white/[0.05] text-zinc-400"
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1">
                <Icon className="size-3" />
                <span className="font-mono text-[10px] uppercase font-bold">
                  {msg.stage}
                </span>
              </div>
              <span className={`font-heading text-[12px] font-medium block truncate ${isSelected ? "text-black font-bold" : "text-white"}`}>
                {msg.agentName}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Deliberation Message Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeStageIndex}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          className="bg-white/[0.025] p-5 border border-white/[0.08] space-y-3"
        >
          <div className="flex items-center justify-between pb-3 border-b border-white/[0.04]">
            <div className="flex items-center gap-2">
              <span className="nothing-dot-white" />
              <span className="font-heading text-[14px] font-bold text-white uppercase tracking-wider">
                {activeMsg.agentName}
              </span>
              <span className="font-mono text-[10px] text-zinc-400">
                ({activeMsg.agentRole})
              </span>
            </div>
            <span className="font-mono text-[10px] text-zinc-400 uppercase">
              Stage: {activeMsg.stage}
            </span>
          </div>

          <p className="font-sans text-[13.5px] text-zinc-200 leading-relaxed">
            {activeMsg.content}
          </p>
        </motion.div>
      </AnimatePresence>

      {/* Unified Architecture Blueprint Drawer */}
      {debate.finalBlueprint && (
        <div className="mt-5 bg-white/[0.02] p-5 border border-white/[0.08]">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/[0.06]">
            <div className="flex items-center gap-2">
              <span className="nothing-dot-red" />
              <span className="font-heading text-[13px] font-bold text-white uppercase tracking-wider">
                {debate.finalBlueprint.title}
              </span>
            </div>
            <button
              onClick={() => setShowBlueprint(!showBlueprint)}
              className="font-mono text-[10px] text-zinc-400 hover:text-white uppercase"
            >
              {showBlueprint ? "Collapse" : "Expand"}
            </button>
          </div>

          {showBlueprint && (
            <div className="space-y-2.5">
              <p className="font-sans text-[13px] text-zinc-300">
                {debate.finalBlueprint.architectureSummary}
              </p>
              <div className="pt-1">
                <span className="font-mono text-[10px] text-zinc-500 block uppercase mb-1.5">
                  Suggested tools
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {debate.finalBlueprint.recommendedStack.map((tech, tIdx) => (
                    <span
                      key={tIdx}
                      className="bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-zinc-200 border border-white/[0.08]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
