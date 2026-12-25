"use client";

import { useMemo, useState } from "react";
import { Check, Code2, Copy } from "lucide-react";
import type { PipelineNode } from "./three-system-widget";

export interface System2DConduit {
  from: number;
  to: number;
  color: string;
  protocol?: string;
  bandwidth?: string;
}

interface System2DDiagramProps {
  title: string;
  nodes: PipelineNode[];
  conduits: System2DConduit[];
  activeNode: number;
  onSelectNode: (index: number) => void;
  mode: "architecture" | "sequence";
}

function cleanLabel(label: string): string {
  return label.replace(/^\d+\.\s*/, "").trim();
}

function sanitizeMermaidId(index: number): string {
  return `S${index + 1}`;
}

function escapeMermaidText(text: string): string {
  return text.replace(/["`\[\]()]/g, "").replace(/\s+/g, " ").trim();
}

export function generateMermaidFlowchart(nodes: PipelineNode[], conduits: System2DConduit[]): string {
  const lines: string[] = ["flowchart LR"];
  nodes.forEach((node, idx) => {
    const id = sanitizeMermaidId(idx);
    const label = escapeMermaidText(cleanLabel(node.label));
    const sub = node.sublabel ? `<br/><small>${escapeMermaidText(node.sublabel)}</small>` : "";
    lines.push(`  ${id}["0${idx + 1}. ${label}${sub}"]`);
  });

  conduits.forEach((c) => {
    if (c.from >= 0 && c.from < nodes.length && c.to >= 0 && c.to < nodes.length) {
      const fromId = sanitizeMermaidId(c.from);
      const toId = sanitizeMermaidId(c.to);
      const proto = c.protocol ? `|"${escapeMermaidText(c.protocol)}"|` : "";
      lines.push(`  ${fromId} -->${proto} ${toId}`);
    }
  });
  return lines.join("\n");
}

export function generateMermaidSequence(nodes: PipelineNode[], conduits: System2DConduit[]): string {
  const lines: string[] = ["sequenceDiagram"];
  nodes.forEach((node, idx) => {
    const id = sanitizeMermaidId(idx);
    const label = escapeMermaidText(cleanLabel(node.label));
    lines.push(`  participant ${id} as ${label}`);
  });

  conduits.forEach((c) => {
    if (c.from >= 0 && c.from < nodes.length && c.to >= 0 && c.to < nodes.length) {
      const fromId = sanitizeMermaidId(c.from);
      const toId = sanitizeMermaidId(c.to);
      const proto = escapeMermaidText(c.protocol || "State transition");
      lines.push(`  ${fromId}->>+${toId}: ${proto}`);
    }
  });
  return lines.join("\n");
}

export function System2DDiagram({
  nodes,
  conduits,
  activeNode,
  onSelectNode,
  mode,
}: System2DDiagramProps) {
  const [copiedType, setCopiedType] = useState<"flowchart" | "sequence" | null>(null);
  const [showMermaidCode, setShowMermaidCode] = useState(false);

  const mermaidFlow = useMemo(() => generateMermaidFlowchart(nodes, conduits), [nodes, conduits]);
  const mermaidSeq = useMemo(() => generateMermaidSequence(nodes, conduits), [nodes, conduits]);

  const handleCopyMermaid = (type: "flowchart" | "sequence") => {
    const text = type === "flowchart" ? mermaidFlow : mermaidSeq;
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  // Compute crisp 2D node layout (1 row for <=4 nodes, clean 2-row snake/grid for 5-8 nodes)
  const layout = useMemo(() => {
    const count = Math.max(1, nodes.length);
    const width = 960;
    const height = count <= 4 ? 320 : 410;
    const nodeW = 190;
    const nodeH = 82;

    const coords = nodes.map((_, idx) => {
      if (count <= 4) {
        const gap = (width - 80 - count * nodeW) / Math.max(1, count - 1);
        const x = count === 1 ? width / 2 - nodeW / 2 : 40 + idx * (nodeW + gap);
        const y = height / 2 - nodeH / 2 + (idx % 2 === 0 ? -12 : 12);
        return { x, y, cx: x + nodeW / 2, cy: y + nodeH / 2 };
      }

      const topCount = Math.ceil(count / 2);
      const isTop = idx < topCount;
      const rowCount = isTop ? topCount : count - topCount;
      const rowIdx = isTop ? idx : idx - topCount;
      const marginX = 48;
      const usableW = width - marginX * 2 - rowCount * nodeW;
      const gap = rowCount > 1 ? usableW / (rowCount - 1) : 0;
      const x =
        rowCount === 1
          ? width / 2 - nodeW / 2
          : marginX + rowIdx * (nodeW + gap);
      const y = isTop ? 62 : 246;
      return { x, y, cx: x + nodeW / 2, cy: y + nodeH / 2 };
    });

    return { width, height, nodeW, nodeH, coords };
  }, [nodes]);

  const activeData = nodes[activeNode] || nodes[0];

  return (
    <div className="my-4 w-full bg-[#040406] border-y border-white/[0.08]">
      {/* Toolbar inside 2D Diagram */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-white/[0.06] bg-black/60">
        <div className="flex items-center gap-2 font-mono text-[10px] text-zinc-400">
          <span className="size-2 rounded-full bg-[#49F112]" />
          <span className="uppercase tracking-wider">
            {mode === "architecture"
              ? "2D System Architecture & Dataflow (C4 Style)"
              : "UML Execution Sequence & Lifelines"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleCopyMermaid("flowchart")}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-[10px] text-zinc-300 hover:text-white border border-white/15 bg-white/[0.03] transition-colors"
            title="Copy Mermaid Flowchart syntax for GitHub/Notion/RFCs"
          >
            {copiedType === "flowchart" ? (
              <>
                <Check className="size-3 text-[#49F112]" />
                <span className="text-[#49F112]">Copied Flowchart</span>
              </>
            ) : (
              <>
                <Copy className="size-3" />
                <span>Copy Mermaid Flow</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleCopyMermaid("sequence")}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-[10px] text-zinc-300 hover:text-white border border-white/15 bg-white/[0.03] transition-colors"
            title="Copy Mermaid Sequence Diagram syntax"
          >
            {copiedType === "sequence" ? (
              <>
                <Check className="size-3 text-[#49F112]" />
                <span className="text-[#49F112]">Copied Sequence</span>
              </>
            ) : (
              <>
                <Copy className="size-3" />
                <span>Copy Sequence</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowMermaidCode(!showMermaidCode)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 font-mono text-[10px] border transition-colors ${
              showMermaidCode
                ? "bg-white text-black border-white font-bold"
                : "text-zinc-400 hover:text-white border-white/15"
            }`}
          >
            <Code2 className="size-3" />
            <span>Mermaid</span>
          </button>
        </div>
      </div>

      {/* Collapsible Mermaid Source Preview */}
      {showMermaidCode && (
        <div className="px-4 py-3 border-b border-white/[0.08] bg-black/80 grid gap-4 md:grid-cols-2">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 block mb-1.5">
              flowchart LR (Markdown / GitHub / Notion)
            </span>
            <pre className="font-mono text-[11px] text-zinc-200 overflow-x-auto leading-relaxed">
              {mermaidFlow}
            </pre>
          </div>
          <div className="md:border-l md:border-white/10 md:pl-4">
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 block mb-1.5">
              sequenceDiagram (RFCs / Design Docs)
            </span>
            <pre className="font-mono text-[11px] text-zinc-200 overflow-x-auto leading-relaxed">
              {mermaidSeq}
            </pre>
          </div>
        </div>
      )}

      {/* ─── MODE A: Interactive 2D C4 / Architecture Flow SVG ─────── */}
      {mode === "architecture" && (
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            className="w-full min-w-[700px] h-auto select-none"
            role="img"
            aria-label="Interactive 2D System Architecture Diagram"
          >
            <defs>
              <pattern id="engDotGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r="1" fill="rgba(255,255,255,0.07)" />
              </pattern>
              <marker
                id="arrowMuted"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="rgba(255,255,255,0.45)" />
              </marker>
              <marker
                id="arrowActive"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#49F112" />
              </marker>
            </defs>

            <rect width={layout.width} height={layout.height} fill="url(#engDotGrid)" />

            {/* Edges / Conduits */}
            {conduits.map((conduit, i) => {
              const fromCoord = layout.coords[conduit.from];
              const toCoord = layout.coords[conduit.to];
              if (!fromCoord || !toCoord) return null;

              const isConnected = conduit.from === activeNode || conduit.to === activeNode;

              // Determine clean anchor points on boxes
              const dx = toCoord.cx - fromCoord.cx;
              const dy = toCoord.cy - fromCoord.cy;
              const sameRow = Math.abs(dy) < 50;

              let sx = fromCoord.cx;
              let sy = fromCoord.cy;
              let ex = toCoord.cx;
              let ey = toCoord.cy;

              if (sameRow) {
                sx = dx >= 0 ? fromCoord.x + layout.nodeW : fromCoord.x;
                ex = dx >= 0 ? toCoord.x : toCoord.x + layout.nodeW;
              } else {
                sy = dy >= 0 ? fromCoord.y + layout.nodeH : fromCoord.y;
                ey = dy >= 0 ? toCoord.y : toCoord.y + layout.nodeH;
              }

              const midX = (sx + ex) / 2;
              const midY = (sy + ey) / 2;
              const ctrlOffset = sameRow ? (dy >= 0 ? -24 : 24) : 0;
              const pathD = sameRow
                ? `M ${sx} ${sy} Q ${midX} ${midY + ctrlOffset} ${ex} ${ey}`
                : `M ${sx} ${sy} C ${sx} ${midY}, ${ex} ${midY}, ${ex} ${ey}`;

              const labelX = midX;
              const labelY = sameRow ? midY + ctrlOffset * 0.55 - 8 : midY - 6;

              return (
                <g key={`edge-${i}`}>
                  <path
                    id={`edge-path-${i}`}
                    d={pathD}
                    fill="none"
                    stroke={isConnected ? "#49F112" : conduit.color || "#00C3FF"}
                    strokeWidth={isConnected ? 2.4 : 1.3}
                    strokeOpacity={isConnected ? 0.95 : 0.38}
                    strokeDasharray={isConnected ? undefined : "4 4"}
                    markerEnd={isConnected ? "url(#arrowActive)" : "url(#arrowMuted)"}
                  />

                  {/* Animated Signal Packet along Edge */}
                  <circle
                    r={isConnected ? 4.2 : 2.6}
                    fill={isConnected ? "#FFFFFF" : conduit.color || "#00C3FF"}
                    opacity={isConnected ? 1 : 0.7}
                  >
                    <animateMotion
                      dur={isConnected ? "1.6s" : "3.2s"}
                      repeatCount="indefinite"
                      path={pathD}
                    />
                  </circle>

                  {/* Protocol Tag */}
                  {conduit.protocol && (
                    <g transform={`translate(${labelX}, ${labelY})`}>
                      <rect
                        x={-54}
                        y={-10}
                        width={108}
                        height={18}
                        rx={3}
                        fill="#05060a"
                        stroke={isConnected ? "rgba(73,241,18,0.5)" : "rgba(255,255,255,0.12)"}
                        strokeWidth={1}
                      />
                      <text
                        x={0}
                        y={2.5}
                        textAnchor="middle"
                        fill={isConnected ? "#49F112" : "#a1a1aa"}
                        fontSize="9.5"
                        fontFamily="var(--font-mono), monospace"
                        fontWeight={isConnected ? "700" : "500"}
                      >
                        {conduit.protocol.slice(0, 18)}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Nodes */}
            {nodes.map((node, idx) => {
              const c = layout.coords[idx];
              if (!c) return null;
              const isSelected = idx === activeNode;
              const titleText = cleanLabel(node.label);

              return (
                <g
                  key={node.id || idx}
                  transform={`translate(${c.x}, ${c.y})`}
                  onClick={() => onSelectNode(idx)}
                  style={{ cursor: "pointer" }}
                >
                  <rect
                    width={layout.nodeW}
                    height={layout.nodeH}
                    rx={6}
                    fill={isSelected ? "rgba(255,255,255,0.08)" : "rgba(10,12,18,0.92)"}
                    stroke={isSelected ? "#FFFFFF" : node.color || "rgba(255,255,255,0.18)"}
                    strokeWidth={isSelected ? 2 : 1.1}
                    strokeOpacity={isSelected ? 1 : 0.45}
                  />

                  {/* Left Color Accent Bar */}
                  <rect
                    x={0}
                    y={0}
                    width={4}
                    height={layout.nodeH}
                    rx={2}
                    fill={node.color || "#00C3FF"}
                  />

                  {/* Top Metadata: Step + Category */}
                  <text
                    x={14}
                    y={21}
                    fill={node.color || "#00C3FF"}
                    fontSize="9.5"
                    fontFamily="var(--font-mono), monospace"
                    fontWeight="700"
                  >
                    0{idx + 1} {"//"} {(node.category || "STAGE").toUpperCase()}
                  </text>

                  {/* Node Label */}
                  <text
                    x={14}
                    y={44}
                    fill="#FFFFFF"
                    fontSize="13.5"
                    fontFamily="var(--font-bricolage), sans-serif"
                    fontWeight="700"
                  >
                    {titleText.length > 22 ? `${titleText.slice(0, 20)}…` : titleText}
                  </text>

                  {/* Tech Sublabel */}
                  <text
                    x={14}
                    y={64}
                    fill="#a1a1aa"
                    fontSize="10.5"
                    fontFamily="var(--font-mono), monospace"
                  >
                    {(node.sublabel || "").length > 24
                      ? `${node.sublabel.slice(0, 22)}…`
                      : node.sublabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {/* ─── MODE B: Interactive UML Sequence Diagram SVG ────────────── */}
      {mode === "sequence" && (
        <div className="w-full overflow-x-auto">
          {(() => {
            const count = Math.max(1, nodes.length);
            const width = Math.max(760, count * 155 + 60);
            const colW = (width - 60) / count;
            const rowStart = 88;
            const rowStep = 46;
            const validConduits = conduits.filter(
              (c) => c.from >= 0 && c.from < count && c.to >= 0 && c.to < count
            );
            const height = Math.max(290, rowStart + Math.max(3, validConduits.length) * rowStep + 48);

            return (
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="w-full min-w-[700px] h-auto select-none"
                role="img"
                aria-label="Interactive Sequence Diagram"
              >
                <defs>
                  <marker
                    id="seqArrow"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#FFFFFF" />
                  </marker>
                  <marker
                    id="seqArrowActive"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#49F112" />
                  </marker>
                </defs>

                {/* Participant Headers & Lifelines */}
                {nodes.map((node, idx) => {
                  const cx = 30 + idx * colW + colW / 2;
                  const isSelected = idx === activeNode;
                  const label = cleanLabel(node.label);

                  return (
                    <g
                      key={node.id || idx}
                      onClick={() => onSelectNode(idx)}
                      style={{ cursor: "pointer" }}
                    >
                      <line
                        x1={cx}
                        y1={64}
                        x2={cx}
                        y2={height - 22}
                        stroke={isSelected ? "#49F112" : "rgba(255,255,255,0.16)"}
                        strokeWidth={isSelected ? 2 : 1}
                        strokeDasharray="4 4"
                      />
                      <rect
                        x={cx - 66}
                        y={16}
                        width={132}
                        height={46}
                        rx={4}
                        fill={isSelected ? "rgba(73,241,18,0.12)" : "#0b0d14"}
                        stroke={isSelected ? "#49F112" : node.color || "rgba(255,255,255,0.2)"}
                        strokeWidth={isSelected ? 1.8 : 1}
                      />
                      <text
                        x={cx}
                        y={34}
                        textAnchor="middle"
                        fill={node.color || "#00C3FF"}
                        fontSize="9"
                        fontFamily="var(--font-mono), monospace"
                        fontWeight="700"
                      >
                        0{idx + 1}
                      </text>
                      <text
                        x={cx}
                        y={51}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="11.5"
                        fontFamily="var(--font-bricolage), sans-serif"
                        fontWeight="600"
                      >
                        {label.length > 17 ? `${label.slice(0, 15)}…` : label}
                      </text>
                    </g>
                  );
                })}

                {/* Sequence Arrows */}
                {validConduits.map((c, idx) => {
                  const y = rowStart + idx * rowStep;
                  const x1 = 30 + c.from * colW + colW / 2;
                  const x2 = 30 + c.to * colW + colW / 2;
                  const isConnected = c.from === activeNode || c.to === activeNode;
                  const midX = (x1 + x2) / 2;

                  return (
                    <g
                      key={`seq-${idx}`}
                      onClick={() => onSelectNode(c.to)}
                      style={{ cursor: "pointer" }}
                    >
                      <line
                        x1={x1}
                        y1={y}
                        x2={x2}
                        y2={y}
                        stroke={isConnected ? "#49F112" : "rgba(255,255,255,0.45)"}
                        strokeWidth={isConnected ? 2.2 : 1.3}
                        markerEnd={isConnected ? "url(#seqArrowActive)" : "url(#seqArrow)"}
                      />
                      <circle r={isConnected ? 3.5 : 2} fill={isConnected ? "#FFFFFF" : c.color}>
                        <animateMotion
                          dur="1.8s"
                          repeatCount="indefinite"
                          path={`M ${x1} ${y} L ${x2} ${y}`}
                        />
                      </circle>
                      <rect
                        x={midX - 64}
                        y={y - 20}
                        width={128}
                        height={15}
                        fill="#040406"
                      />
                      <text
                        x={midX}
                        y={y - 9}
                        textAnchor="middle"
                        fill={isConnected ? "#49F112" : "#d4d4d8"}
                        fontSize="10"
                        fontFamily="var(--font-mono), monospace"
                        fontWeight={isConnected ? "700" : "500"}
                      >
                        {`${idx + 1}. ${(c.protocol || "Next").slice(0, 18)}`}
                      </text>
                    </g>
                  );
                })}
              </svg>
            );
          })()}
        </div>
      )}

      {/* Active Step Summary Strip */}
      {activeData && (
        <div className="px-4 py-2.5 border-t border-white/[0.06] bg-black/70 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <span className="size-2 rounded-full shrink-0" style={{ backgroundColor: activeData.color }} />
            <span className="font-mono text-[10px] text-zinc-400 uppercase shrink-0">
              Step 0{activeNode + 1}:
            </span>
            <span className="font-bricolage text-[14px] text-white font-semibold truncate">
              {cleanLabel(activeData.label)}
            </span>
            <span className="font-bricolage text-[13.5px] text-zinc-400 truncate hidden sm:inline">
              — {activeData.learning?.transformation || activeData.desc}
            </span>
          </div>
          <span className="font-mono text-[10px] text-zinc-500 shrink-0">
            Click any stage or arrow to inspect
          </span>
        </div>
      )}
    </div>
  );
}
