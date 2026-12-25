"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import {
  NeuralGatewaySymbol,
  StreamingFluxSymbol,
  VectorMatrixSymbol,
  TypeGuardShieldSymbol,
} from "@/components/ui/custom-symbols";

export interface DiagramNode {
  id: string;
  label: string;
  sublabel?: string;
  details: string;
}

export interface ConceptDiagramProps {
  title?: string;
  nodes: DiagramNode[];
}

export function ConceptDiagramWidget({
  title = "Architecture Map",
  nodes = [],
}: ConceptDiagramProps) {
  const [selectedNodeIndex, setSelectedNodeIndex] = useState(0);

  if (!nodes || nodes.length === 0) {
    return null;
  }

  const activeNode = nodes[selectedNodeIndex];

  return (
    <div className="w-full pt-4 pb-6 border-b border-white/[0.08]">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-2.5">
          <span className="nothing-dot-red" />
          <span className="font-ndot text-[15px] font-bold text-white uppercase tracking-wider">{title}</span>
        </div>

        <div className="font-mono text-[10px] text-zinc-400">
          [ STAGE 0{selectedNodeIndex + 1} // 0{nodes.length} ]
        </div>
      </div>

      {/* Nodes Fluid Flow Line */}
      <div className="flex flex-wrap items-center gap-2 py-2">
        {nodes.map((node, idx) => {
          const isSelected = idx === selectedNodeIndex;

          return (
            <div key={node.id} className="flex items-center gap-2">
              <button
                onClick={() => setSelectedNodeIndex(idx)}
                className={`flex items-center gap-2 py-1.5 px-3 font-ndot text-[13px] transition-all border-b ${
                  isSelected
                    ? "text-white font-bold border-white"
                    : "text-zinc-400 hover:text-white border-transparent"
                }`}
              >
                <span className="font-mono text-[10px] opacity-60">0{idx + 1}</span>
                <span>{node.label}</span>
              </button>

              {idx < nodes.length - 1 && (
                <ChevronRight className="size-3.5 text-zinc-600 shrink-0" />
              )}
            </div>
          );
        })}
      </div>

      {/* Selected Node Details (Fluidic Open Stream) */}
      {activeNode && (
        <div className="mt-4 pt-4 border-t border-white/[0.06] animate-in fade-in space-y-2">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 font-ndot font-bold text-white text-[15px]">
              <NeuralGatewaySymbol className="size-3.5 text-white" />
              <span>{activeNode.label}</span>
            </span>
            {activeNode.sublabel && (
              <span className="font-mono text-[10px] text-zinc-400 bg-white/5 px-2 py-0.5 uppercase tracking-wider font-semibold border border-white/10">
                {activeNode.sublabel}
              </span>
            )}
          </div>
          <p className="font-bricolage text-[16px] sm:text-[17px] font-normal leading-[1.75] text-zinc-200">
            {activeNode.details}
          </p>
        </div>
      )}
    </div>
  );
}
