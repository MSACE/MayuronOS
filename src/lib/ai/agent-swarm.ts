/** Types and review perspectives used by the design-review workspace. */

export interface SwarmAgent {
  id: string;
  name: string;
  role: string;
  specialty: string;
  color: string;
  avatarIcon: string;
  systemPrompt: string;
}

export interface SwarmMessage {
  agentId: string;
  agentName: string;
  agentRole: string;
  color: string;
  stage: "Proposal" | "Critique" | "Security Audit" | "Consensus";
  content: string;
  timestamp: string;
}

export interface SwarmDebate {
  id: string;
  topic: string;
  consensusScore: number;
  status: "active" | "converged";
  messages: SwarmMessage[];
  finalBlueprint: {
    title: string;
    architectureSummary: string;
    keyTradeoffs: string[];
    recommendedStack: string[];
  };
}

export const SWARM_AGENTS: SwarmAgent[] = [
  {
    id: "architect-prime",
    name: "System design",
    role: "Architecture perspective",
    specialty: "Boundaries, data ownership, consistency, and failure recovery",
    color: "#49F112",
    avatarIcon: "Shield",
    systemPrompt:
      "Review the system boundaries, data ownership, consistency model, and recovery behavior. State assumptions and avoid invented requirements.",
  },
  {
    id: "latency-zero",
    name: "Performance",
    role: "Performance perspective",
    specialty: "Latency budgets, throughput, memory use, and operational bottlenecks",
    color: "#00C3FF",
    avatarIcon: "Zap",
    systemPrompt:
      "Review latency, throughput, memory behavior, network round trips, and likely bottlenecks. Quantify only when evidence supports it.",
  },
  {
    id: "secguard-alpha",
    name: "Security",
    role: "Security perspective",
    specialty: "Trust boundaries, authorization, abuse cases, and data protection",
    color: "#A855F7",
    avatarIcon: "Lock",
    systemPrompt:
      "Review trust boundaries, authentication, authorization, sensitive data, abuse cases, and recovery. Prioritize realistic risks over generic checklists.",
  },
  {
    id: "interface-omega",
    name: "Developer experience",
    role: "Implementation perspective",
    specialty: "Delivery complexity, observability, testing, maintenance, and user impact",
    color: "#FFE600",
    avatarIcon: "Sparkles",
    systemPrompt:
      "Review implementation complexity, observability, testability, migration risk, maintenance cost, and the effect on the end-user experience.",
  },
];
