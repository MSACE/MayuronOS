import { generateText } from "ai";
import { google } from "@ai-sdk/google";
import { groq } from "@ai-sdk/groq";
import { z } from "zod";
import { apiErrorResponse, enforceRateLimit, parseJsonBody } from "@/lib/api/request-guard";

export const maxDuration = 30;

const synthesisRequestSchema = z.object({
  prompt: z.string().trim().min(3).max(2_000),
  learningLevel: z.enum(["beginner", "intermediate", "advanced"]).optional().default("intermediate"),
});

export type VisualArchetype =
  | "circuit-board"
  | "datacenter-cluster"
  | "neural-matrix"
  | "blockchain-dag"
  | "quantum-stream"
  | "runtime-stack"
  | "algorithm-landscape";

export type Component3DStyle =
  | "silicon-chip"
  | "database-cylinder"
  | "server-rack"
  | "gateway-prism"
  | "neural-tensor"
  | "queue-buffer"
  | "security-shield"
  | "worker-core";

const VISUAL_ARCHETYPES: VisualArchetype[] = [
  "circuit-board", "datacenter-cluster", "neural-matrix", "blockchain-dag", "quantum-stream", "runtime-stack", "algorithm-landscape",
];

const COMPONENT_STYLES: Component3DStyle[] = [
  "silicon-chip", "database-cylinder", "server-rack", "gateway-prism", "neural-tensor", "queue-buffer", "security-shield", "worker-core",
];

function isVisualArchetype(value: unknown): value is VisualArchetype {
  return typeof value === "string" && VISUAL_ARCHETYPES.includes(value as VisualArchetype);
}

function isComponentStyle(value: unknown): value is Component3DStyle {
  return typeof value === "string" && COMPONENT_STYLES.includes(value as Component3DStyle);
}

interface GeneratedLearning {
  mentalModel?: string;
  input?: string;
  transformation?: string;
  output?: string;
  whyItMatters?: string;
  failureMode?: string;
  implementationHint?: string;
  checkQuestion?: string;
  checkAnswer?: string;
}

interface GeneratedNode {
  label?: string;
  sublabel?: string;
  category?: string;
  componentStyle?: string;
  color?: string;
  shape?: string;
  desc?: string;
  metrics?: { latency?: string; throughput?: string; reliability?: string; subsystems?: string[] };
  learning?: GeneratedLearning;
}

interface GeneratedConduit {
  from: number;
  to: number;
  color?: string;
  protocol?: string;
}

interface GeneratedArchitecture {
  title?: string;
  category?: string;
  visualArchetype?: string;
  description?: string;
  learningObjective?: string;
  prerequisites?: string[];
  misconceptions?: string[];
  architectureSummary?: string;
  keyTradeoffs?: string[];
  nodes: GeneratedNode[];
  conduits?: GeneratedConduit[];
  systemMetrics?: { systemThroughput?: string; targetP99Latency?: string; resilienceLevel?: string };
}

const SPATIAL_ARCHITECT_PROMPT = `You are a computer science educator and software architect designing an interactive 3D lesson.
Your task is to analyze the user's technical query and generate a domain-accurate interactive concept world that teaches how the subject works—not merely a diagram of connected components.

Choose a visual structure that matches the concept. A database cluster should not look like a neural network, and a CPU pipeline should not look like a Kubernetes deployment.

Choose the most appropriate visual archetype for the topic:
1. "circuit-board": Use for Low-Level Systems, CPU Microarchitecture, Linux Kernel, eBPF, Compilers, C++, Rust, FPGA, HFT Matching Engines, Memory Caching, Assembly.
2. "datacenter-cluster": Use for Distributed Databases (PostgreSQL, Redis, Cassandra, MongoDB), Cloud, Kubernetes, Microservices, Nginx/Envoy, Kafka, Web Systems.
3. "neural-matrix": Use for AI, Machine Learning, LLMs, Transformers, Attention Mechanisms, Neural Networks, Computer Vision, Embeddings.
4. "blockchain-dag": Use for Cryptography, Blockchain, Merkle DAGs, Raft/Paxos Distributed Consensus, P2P Networks, Zero-Knowledge Proofs.
5. "quantum-stream": Use for High-Throughput Event Streaming, Reactive Architectures, Game Engines, Real-Time Audio/Video Pipelines.
6. "runtime-stack": Use for JavaScript/Node.js runtimes, React rendering, browsers, JVM, Go runtime, garbage collection, compilers, interpreters, memory models, and language internals.
7. "algorithm-landscape": Use for algorithms, data structures, graph traversal, sorting, dynamic programming, schedulers, concurrency primitives, and state machines.

For each node, assign the most physically and logically representative "componentStyle":
- "silicon-chip": Microprocessors, ALUs, FPGA cores, kernel bypass engines, hardware accelerators.
- "database-cylinder": Storage engines, WAL writers, buffer pools, disk platters, persistence stores, caches.
- "server-rack": Microservices, Kubernetes pods, worker nodes, compute instances, API gateways.
- "gateway-prism": Ingress firewalls, load balancers, reverse proxies, edge routers, DNS resolvers.
- "neural-tensor": Transformer attention heads, embedding matrices, activation layers, latent spaces.
- "queue-buffer": Kafka topic partitions, ring buffers, IPC message queues, FIFO pipes.
- "security-shield": Auth validators, TLS termination, signature verification, checksum guards, rate limiters.
- "worker-core": Async workers, background processors, execution threads, rendering stages.

Rules:
1. Output ONLY valid JSON. No markdown backticks. No markdown fencing. Just the raw JSON object.
2. Every label and description must be specific to the user's topic. Keep node "label" concise (2-4 words, e.g., "1. Token Embedding" or "2. Microtask Queue") so it reads cleanly inside the 3D scene. Never invent benchmarks or fake SLO numbers; use "Not provided" when unknown.
3. Generate 5-7 sequential nodes forming the complete end-to-end data/computation flow, plus clear directional conduits ("protocol" should name the actual signal/payload passing between nodes, e.g. "Q/K/V Matrices", "Promise Resolve", "RESP Command").
4. Teach at the requested learner level. Define prerequisites, a concrete learning objective, common misconceptions, and a knowledge check for every stage.
5. Each node must explain its input, transformation, output, why it matters, failure mode, and an implementation hint. Prefer precise mental models over marketing language.

JSON SCHEMA (output exactly this):
{
  "title": "Descriptive Title for this Specific System",
  "category": "Domain Category",
  "visualArchetype": "circuit-board|datacenter-cluster|neural-matrix|blockchain-dag|quantum-stream|runtime-stack|algorithm-landscape",
  "description": "2-3 sentence technical description of this specific system",
  "learningObjective": "By the end, the learner will be able to...",
  "prerequisites": ["Specific prerequisite 1", "Specific prerequisite 2"],
  "misconceptions": ["Common misconception corrected", "Another misconception corrected"],
  "architectureSummary": "Detailed paragraph explaining data flow and execution mechanics",
  "keyTradeoffs": ["Tradeoff 1", "Tradeoff 2", "Tradeoff 3"],
  "nodes": [
    {
      "id": 0,
      "label": "1. Component Name",
      "sublabel": "Technology / Protocol",
      "category": "ingress|routing|storage|validation|egress",
      "componentStyle": "silicon-chip|database-cylinder|server-rack|gateway-prism|neural-tensor|queue-buffer|security-shield|worker-core",
      "color": "#hex (e.g. #00C3FF for ingress/gateways, #49F112 for compute/workers, #FFE600 for validation/auth, #A855F7 for storage/db, #F43F5E for critical hot-path, #FF6B00 for queues)",
      "metrics": {
        "latency": "Measured value from the prompt, or Not provided",
        "throughput": "Measured value from the prompt, or Not provided",
        "reliability": "Measured value from the prompt, or Not provided",
        "subsystems": ["Sub-component 1", "Sub-component 2", "Sub-component 3"]
      },
      "desc": "Technical description of what this component does in THIS system",
      "learning": {
        "mentalModel": "Memorable but technically accurate mental model",
        "input": "Exact state/data entering this stage",
        "transformation": "The operation or state transition performed",
        "output": "Exact state/data leaving this stage",
        "whyItMatters": "Why a software engineer should care",
        "failureMode": "What breaks, how it manifests, and the recovery idea",
        "implementationHint": "Concrete implementation or code-level insight",
        "checkQuestion": "One reasoning question, not trivia",
        "checkAnswer": "Concise explanatory answer"
      }
    }
  ],
  "conduits": [
    { "from": 0, "to": 1, "color": "#hex", "protocol": "Real protocol (e.g. PCIe Gen5, gRPC, RESP, NVMe, TCP/IP, Shared Memory)" }
  ],
  "systemMetrics": {
    "systemThroughput": "overall throughput",
    "targetP99Latency": "end-to-end P99",
    "resilienceLevel": "high-availability SLA"
  }
}`;

/**
 * Generates Archetype-Specific 3D Spatial Coordinates
 * Instead of one generic ellipse, each archetype gets its own tailored 3D geometry!
 */
function computeArchetypeSpatialPositions(archetype: VisualArchetype, nodeCount: number) {
  const positions: { pos: [number, number, number]; meshPos: [number, number, number]; ringPos: [number, number, number]; tierPos: [number, number, number] }[] = [];

  for (let i = 0; i < nodeCount; i++) {
    const t = i / Math.max(nodeCount - 1, 1);
    let x = 0, y = 0, z = 0;
    let mx = 0, my = 0, mz = 0;
    let rx = 0, ry = 0, rz = 0;
    let tx = 0, ty = 0, tz = 0;

    switch (archetype) {
      case "circuit-board": {
        // Orthogonal PCB layout (arranged like microchips on a motherboard with bus tracks)
        const col = i % 3;
        const row = Math.floor(i / 3);
        x = (col - 1) * 2.2 + (row % 2 === 1 ? 0.4 : -0.4);
        y = (1 - row) * 1.2 - 0.2;
        z = (col === 1 ? 0.3 : -0.3) + (i % 2 === 0 ? 0.15 : -0.15);

        mx = (i - (nodeCount - 1) / 2) * 1.4;
        my = Math.sin(i * 1.5) * 0.8;
        mz = Math.cos(i * 1.5) * 0.6;
        break;
      }

      case "datacenter-cluster": {
        // Multi-tier server rack layout (Front Ingress -> Mid App/Compute -> Rear DB Clustered)
        const tier = i < 2 ? 0 : i < nodeCount - 2 ? 1 : 2;
        const tierOffset = tier === 0 ? -2.4 : tier === 1 ? 0.0 : 2.4;
        const subIndex = tier === 0 ? i : tier === 1 ? i - 2 : i - (nodeCount - 2);
        x = tierOffset + Math.sin(i * 2.17) * 0.1;
        y = (subIndex - 0.5) * 1.3;
        z = (tier === 1 ? 0.5 : -0.4);

        mx = (i - 2.5) * 1.3;
        my = (i % 2 === 0 ? 0.7 : -0.7);
        mz = (i % 3 - 1) * 0.5;
        break;
      }

      case "neural-matrix": {
        // Layered Tensor Planes (Input -> Attention -> FeedForward -> Output)
        const layer = Math.floor(t * 3.99); // 0, 1, 2, 3
        const inLayerIdx = i % 2;
        x = (layer - 1.5) * 1.8;
        y = (inLayerIdx === 0 ? 0.8 : -0.8) + (layer % 2 === 0 ? 0.2 : -0.2);
        z = Math.sin(i * 2.1) * 0.7;

        mx = Math.cos((i / nodeCount) * Math.PI * 2) * 2.2;
        my = Math.sin((i / nodeCount) * Math.PI * 2) * 1.2;
        mz = Math.sin(i * 3) * 0.8;
        break;
      }

      case "blockchain-dag": {
        // Cryptographic Constellation / Directed Acyclic Graph Tree
        const angle = (i / nodeCount) * Math.PI * 2;
        const radius = 1.9 + (i % 2 === 0 ? 0.6 : -0.4);
        x = Math.cos(angle) * radius;
        y = Math.sin(angle) * radius * 0.65;
        z = (i % 2 === 0 ? 0.6 : -0.6);

        mx = (i - nodeCount / 2) * 1.2;
        my = Math.sin(i * 1.8) * 1.1;
        mz = Math.cos(i * 1.8) * 0.7;
        break;
      }

      case "runtime-stack": {
        const layer = i - (nodeCount - 1) / 2;
        x = Math.sin(i * 1.7) * 0.75;
        y = layer * 0.82;
        z = Math.cos(i * 1.3) * 0.45;
        mx = layer * 1.25;
        my = (i % 2 === 0 ? 0.65 : -0.65);
        mz = Math.sin(i) * 0.5;
        break;
      }

      case "algorithm-landscape": {
        const progress = i / Math.max(nodeCount - 1, 1);
        x = (progress - 0.5) * 5.4;
        y = Math.sin(progress * Math.PI * 2) * 1.15;
        z = Math.cos(progress * Math.PI * 3) * 0.65;
        mx = Math.cos(progress * Math.PI * 2) * 2.2;
        my = Math.sin(progress * Math.PI * 2) * 1.2;
        mz = (progress - 0.5) * 1.2;
        break;
      }

      case "quantum-stream":
      default: {
        // Toroidal particle accelerator flow line with depth waves
        const angle = t * Math.PI * 1.7 - Math.PI * 0.85;
        const radius = 2.4 + Math.sin(t * Math.PI) * 0.5;
        x = Math.cos(angle) * radius;
        y = Math.sin(angle) * 1.3 + (i % 2 === 0 ? 0.35 : -0.35);
        z = Math.sin(t * Math.PI * 2) * 0.65;

        mx = Math.cos(t * Math.PI * 2) * 2.0;
        my = Math.sin(t * Math.PI * 2) * 1.0;
        mz = Math.cos(t * Math.PI * 4) * 0.5;
        break;
      }
    }

    // Ring position
    const ringAngle = (i / nodeCount) * Math.PI * 2;
    rx = Math.cos(ringAngle) * 2.0;
    ry = Math.sin(ringAngle) * 1.2;
    rz = 0;

    // Tier position
    tx = (i - (nodeCount - 1) / 2) * 1.3;
    ty = (i % 2 === 0 ? 0.6 : -0.6);
    tz = (i % 3 - 1) * 0.4;

    positions.push({
      pos: [parseFloat(x.toFixed(2)), parseFloat(y.toFixed(2)), parseFloat(z.toFixed(2))],
      meshPos: [parseFloat(mx.toFixed(2)), parseFloat(my.toFixed(2)), parseFloat(mz.toFixed(2))],
      ringPos: [parseFloat(rx.toFixed(2)), parseFloat(ry.toFixed(2)), parseFloat(rz.toFixed(2))],
      tierPos: [parseFloat(tx.toFixed(2)), parseFloat(ty.toFixed(2)), parseFloat(tz.toFixed(2))],
    });
  }

  return positions;
}

export async function POST(req: Request) {
  try {
    enforceRateLimit(req, "synthesize-3d", { limit: 12, windowMs: 60_000 });
    const { prompt, learningLevel } = await parseJsonBody(req, synthesisRequestSchema, 8_000);

    const geminiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;
    const groqKey = process.env.GROQ_API_KEY;

    const candidates: { name: string; model: ReturnType<typeof google> | ReturnType<typeof groq> }[] = [];
    if (geminiKey && geminiKey.trim() && !geminiKey.includes("your_")) {
      candidates.push({ name: "Gemini 3.6 Flash", model: google("gemini-3.6-flash") });
      candidates.push({ name: "Gemini 3.7 Flash", model: google("gemini-3.7-flash") });
    }
    if (groqKey && groqKey.trim() && !groqKey.includes("your_")) {
      candidates.push({ name: "Groq Qwen 3.6", model: groq("qwen/qwen3.6-27b") });
    }

    if (candidates.length === 0) {
      return Response.json({ error: "No AI API keys configured" }, { status: 500 });
    }

    let rawText = "";
    let usedModel = "";

    for (const candidate of candidates) {
      try {
        const result = await generateText({
          model: candidate.model,
          system: SPATIAL_ARCHITECT_PROMPT,
          prompt: `Create a technically accurate 3D learning model for: ${prompt}\nLearner level: ${learningLevel}\nOptimize the explanation for durable understanding and practical software-engineering judgment.`,
          temperature: 0.4,
        });
        if (result.text && result.text.trim().length > 10) {
          rawText = result.text.trim();
          usedModel = candidate.name;
          break;
        }
      } catch (err: unknown) {
        console.warn(`[3D Synth] ${candidate.name} failed:`, err instanceof Error ? err.message : err);
      }
    }

    if (!rawText) {
      return Response.json({ error: "All AI models failed to generate architecture" }, { status: 500 });
    }

    // Extract JSON with bulletproof resilience against markdown fencing, <think> tags, or conversational framing
    let cleanJson = rawText;
    const firstBrace = cleanJson.indexOf("{");
    const lastBrace = cleanJson.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      cleanJson = cleanJson.substring(firstBrace, lastBrace + 1);
    } else {
      if (cleanJson.startsWith("```")) {
        cleanJson = cleanJson.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
      }
      cleanJson = cleanJson.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
    }

    let parsed: GeneratedArchitecture;
    try {
      parsed = JSON.parse(cleanJson) as GeneratedArchitecture;
    } catch {
      console.error("[3D Synth] JSON parse failed. Raw text:", cleanJson.substring(0, 500));
      return Response.json({ error: "AI generated invalid JSON", raw: cleanJson.substring(0, 300) }, { status: 500 });
    }

    // Validate minimum structure
    if (!parsed.nodes || !Array.isArray(parsed.nodes) || parsed.nodes.length < 2) {
      return Response.json({ error: "AI generated insufficient architecture nodes" }, { status: 500 });
    }

    const visualArchetype: VisualArchetype = isVisualArchetype(parsed.visualArchetype)
      ? parsed.visualArchetype
      : "quantum-stream";

    // Compute archetype-tailored 3D spatial positions
    const positions = computeArchetypeSpatialPositions(visualArchetype, parsed.nodes.length);
    const enrichedNodes = parsed.nodes.map((node, i: number) => {
      const defaultStyles: Component3DStyle[] = [
        "gateway-prism",
        "silicon-chip",
        "worker-core",
        "neural-tensor",
        "database-cylinder",
        "queue-buffer",
        "security-shield",
        "server-rack",
      ];
      const componentStyle: Component3DStyle = isComponentStyle(node.componentStyle)
        ? node.componentStyle
        : defaultStyles[i % defaultStyles.length];

      return {
        ...node,
        id: i,
        pos: positions[i].pos,
        meshPos: positions[i].meshPos,
        ringPos: positions[i].ringPos,
        tierPos: positions[i].tierPos,
        componentStyle,
        shape: node.shape || "cube",
        color: node.color || ["#00C3FF", "#49F112", "#FFE600", "#A855F7", "#F43F5E"][i % 5],
        category: node.category || ["ingress", "routing", "storage", "validation", "egress"][i % 5],
        metrics: {
          latency: node.metrics?.latency || "N/A",
          throughput: node.metrics?.throughput || "N/A",
          reliability: node.metrics?.reliability || "N/A",
          subsystems: node.metrics?.subsystems || [],
        },
        learning: {
          mentalModel: node.learning?.mentalModel || `Treat ${node.label || `stage ${i + 1}`} as an explicit transformation boundary.`,
          input: node.learning?.input || "State from the previous stage",
          transformation: node.learning?.transformation || node.desc || "Processes or routes the incoming state",
          output: node.learning?.output || "State for the next stage",
          whyItMatters: node.learning?.whyItMatters || node.desc || "This stage determines correctness and system behavior.",
          failureMode: node.learning?.failureMode || "Failure interrupts downstream progress and requires observable recovery handling.",
          implementationHint: node.learning?.implementationHint || "Define a narrow contract, instrument boundaries, and test partial failure.",
          checkQuestion: node.learning?.checkQuestion || `What responsibility does ${node.label || `stage ${i + 1}`} isolate?`,
          checkAnswer: node.learning?.checkAnswer || node.desc || "It isolates one transformation in the end-to-end flow.",
        },
      };
    });

    // Validate conduits reference valid node indices
    const maxIdx = enrichedNodes.length - 1;
    const validConduits = (parsed.conduits || [])
      .filter((c) => typeof c.from === "number" && typeof c.to === "number" && c.from >= 0 && c.from <= maxIdx && c.to >= 0 && c.to <= maxIdx)
      .map((c) => ({ ...c, color: c.color || enrichedNodes[c.from]?.color || "#00C3FF", protocol: c.protocol || "State transition" }));

    // If AI didn't generate enough conduits, create a linear chain
    const finalConduits = validConduits.length >= enrichedNodes.length - 1
      ? validConduits
      : enrichedNodes.slice(0, -1).map((_, i: number) => ({
          from: i,
          to: i + 1,
          color: enrichedNodes[i].color || "#00C3FF",
          protocol: "Data Flow",
        }));

    const architecture = {
      id: `ai-3d-${Date.now()}`,
      title: parsed.title || prompt,
      category: parsed.category || "Learning model",
      visualArchetype,
      description: parsed.description || "",
      architectureSummary: parsed.architectureSummary || "",
      keyTradeoffs: parsed.keyTradeoffs || [],
      learningObjective: parsed.learningObjective || `Build a practical mental model of ${parsed.title || prompt}.`,
      prerequisites: Array.isArray(parsed.prerequisites) ? parsed.prerequisites.slice(0, 4) : [],
      misconceptions: Array.isArray(parsed.misconceptions) ? parsed.misconceptions.slice(0, 4) : [],
      difficulty: learningLevel,
      nodes: enrichedNodes,
      conduits: finalConduits,
      metrics: {
        totalNodes: enrichedNodes.length,
        totalConduits: finalConduits.length,
        systemThroughput: parsed.systemMetrics?.systemThroughput || "N/A",
        targetP99Latency: parsed.systemMetrics?.targetP99Latency || "N/A",
        resilienceLevel: parsed.systemMetrics?.resilienceLevel || "N/A",
      },
      generatedBy: usedModel,
    };

    return Response.json(architecture);
  } catch (error: unknown) {
    return apiErrorResponse(error);
  }
}
