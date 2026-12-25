import type {
  PipelineNode,
  VisualArchetype,
} from "@/components/generative/three-system-widget";

export interface ConduitConnection {
  from: number;
  to: number;
  color: string;
  protocol?: string;
  bandwidth?: string;
}

export interface Spatial3DArchitecture {
  id: string;
  title: string;
  category: string;
  visualArchetype?: VisualArchetype;
  description: string;
  architectureSummary: string;
  nodes: PipelineNode[];
  conduits: ConduitConnection[];
  keyTradeoffs?: string[];
  learningObjective?: string;
  prerequisites?: string[];
  misconceptions?: string[];
  difficulty?: "beginner" | "intermediate" | "advanced" | string;
  metrics: {
    totalNodes: number;
    totalConduits: number;
    systemThroughput: string;
    targetP99Latency: string;
    resilienceLevel: string;
  };
  generatedBy?: string;
}

const positions: Array<[number, number, number]> = [
  [-2.5, 0.2, 0],
  [-0.9, 1.1, 0.25],
  [0.9, -0.8, -0.2],
  [2.5, 0.3, 0],
];

function pickArchetype(prompt: string): VisualArchetype {
  if (/react|javascript|browser|runtime|compiler|jvm|garbage collection/.test(prompt)) return "runtime-stack";
  if (/algorithm|sorting|graph|tree|scheduler|dynamic programming/.test(prompt)) return "algorithm-landscape";
  if (/cpu|memory|hardware|kernel|rust|c\+\+|fpga/.test(prompt)) return "circuit-board";
  if (/ai|llm|transformer|attention|neural|tensor|embedding/.test(prompt)) return "neural-matrix";
  if (/blockchain|consensus|raft|paxos|merkle|p2p/.test(prompt)) return "blockchain-dag";
  if (/database|server|cluster|microservice|kubernetes|kafka|redis|postgres|docker/.test(prompt)) {
    return "datacenter-cluster";
  }
  return "quantum-stream";
}

function readableTitle(prompt: string): string {
  const cleaned = prompt
    .replace(/^(please\s+)?(show|teach|explain|visualize|create|generate)\s+(me\s+)?/i, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "Software concept";
  const concise = cleaned.length > 72 ? `${cleaned.slice(0, 69).trim()}…` : cleaned;
  return concise.charAt(0).toUpperCase() + concise.slice(1);
}

function makeNode(
  id: number,
  label: string,
  sublabel: string,
  category: PipelineNode["category"],
  color: string,
  desc: string,
  learning: NonNullable<PipelineNode["learning"]>,
  subsystems: string[]
): PipelineNode {
  return {
    id,
    label,
    sublabel,
    category,
    color,
    pos: positions[id],
    meshPos: positions[id],
    shape: id === 0 || id === 3 ? "sphere" : "cube",
    componentStyle: id === 0 ? "gateway-prism" : id === 2 ? "worker-core" : "queue-buffer",
    metrics: {
      latency: "Depends on implementation",
      throughput: "Depends on workload",
      reliability: "Not measured",
      subsystems,
    },
    desc,
    learning,
  };
}

/**
 * Creates an honest local teaching model while the generated model is unavailable.
 * It describes a reasoning sequence and deliberately avoids invented implementation details.
 */
export function synthesize3DArchitectureForPrompt(userPrompt: string): Spatial3DArchitecture {
  const prompt = userPrompt.toLowerCase().trim();
  const title = readableTitle(userPrompt);
  const isEventLoop = /event loop|javascript runtime/.test(prompt);

  const nodes: PipelineNode[] = isEventLoop
    ? [
        makeNode(0, "Synchronous code", "Call stack", "ingress", "#00C3FF", "JavaScript runs the current stack frame until it returns.", {
          input: "A script, event handler, or resumed callback",
          transformation: "Functions are pushed onto and popped from the call stack.",
          output: "Completed work or an asynchronous operation delegated to the host.",
          whyItMatters: "The stack must be empty before queued callbacks can run.",
          failureMode: "Long synchronous work blocks input handling and rendering.",
          implementationHint: "Break CPU-heavy work into chunks or move it to a worker.",
          checkQuestion: "Why can a resolved Promise callback not interrupt a running function?",
          checkAnswer: "Promise callbacks enter the microtask queue and run only after the current call stack becomes empty.",
        }, ["Functions", "Stack frames"]),
        makeNode(1, "Host APIs", "Timers, network, DOM", "routing", "#49F112", "The browser or runtime owns work that continues outside the JavaScript stack.", {
          input: "A timer, fetch request, event listener, or platform call",
          transformation: "The host tracks the operation and queues its callback when ready.",
          output: "A task or microtask waiting for JavaScript to become available.",
          whyItMatters: "Asynchronous APIs do not make JavaScript execute two callbacks at once.",
          failureMode: "Assuming completion order from start order creates race conditions.",
          implementationHint: "Make ordering explicit with promises, cancellation, or state guards.",
          checkQuestion: "Who waits for a timer while JavaScript continues?",
          checkAnswer: "The host environment tracks the timer; its callback later enters a queue.",
        }, ["Timers", "Fetch", "DOM events"]),
        makeNode(2, "Queued work", "Microtasks and tasks", "validation", "#FFE600", "Ready callbacks wait in queues with different scheduling rules.", {
          input: "Settled promises, timer callbacks, I/O events, and user events",
          transformation: "Microtasks are drained before the runtime takes the next task.",
          output: "The next callback selected for execution.",
          whyItMatters: "A stream of microtasks can delay tasks and rendering.",
          failureMode: "Unbounded microtask creation can starve the task queue.",
          implementationHint: "Yield to the task queue when a long chain must not block the UI.",
          checkQuestion: "Which runs first after the stack clears: a Promise callback or setTimeout callback?",
          checkAnswer: "The Promise callback, because microtasks drain before the next task is selected.",
        }, ["Microtask queue", "Task queue"]),
        makeNode(3, "Next turn", "Callback and render opportunity", "egress", "#A855F7", "The runtime runs selected work and the browser may render between tasks.", {
          input: "The selected queued callback",
          transformation: "Its function executes on the call stack; microtasks are then drained again.",
          output: "Updated state, DOM work, or more queued operations.",
          whyItMatters: "Rendering opportunities depend on JavaScript yielding control.",
          failureMode: "A long callback creates visible jank even when the earlier work was asynchronous.",
          implementationHint: "Measure long tasks and keep interaction handlers small.",
          checkQuestion: "When does the browser get an opportunity to paint?",
          checkAnswer: "Typically between tasks, after the stack is empty and the microtask queue has drained.",
        }, ["Callback", "Rendering"]),
      ]
    : [
        makeNode(0, "Input", "What enters the concept", "ingress", "#00C3FF", `Identify the data, event, or state that starts ${title}.`, {
          input: "A concrete request, value, event, or state change",
          transformation: "The input crosses the first boundary of the concept.",
          output: "A value that the core mechanism can accept.",
          whyItMatters: "A precise input contract makes the rest of the explanation testable.",
          checkQuestion: `What exactly starts ${title}, and who owns that input?`,
          checkAnswer: "Name the concrete value or event and the component responsible for validating it.",
        }, ["Source", "Input contract"]),
        makeNode(1, "Rules and constraints", "Conditions that shape behavior", "validation", "#49F112", `List the rules, invariants, and assumptions that apply to ${title}.`, {
          input: "The accepted input plus current state",
          transformation: "Constraints determine which path or operation is valid.",
          output: "A valid path and explicit rejected cases.",
          whyItMatters: "Most misunderstandings hide in unstated assumptions.",
          checkQuestion: "Which invariant must remain true throughout the process?",
          checkAnswer: "State the invariant in a form that could be checked in a test.",
        }, ["Invariant", "Boundary condition"]),
        makeNode(2, "Core mechanism", "The important transformation", "routing", "#FFE600", `Follow how ${title} changes or routes the accepted input.`, {
          input: "Validated input and the relevant state",
          transformation: "The central algorithm or protocol applies its rules.",
          output: "A new value, state transition, or routed message.",
          whyItMatters: "This is the causal step the learner should be able to explain without the diagram.",
          checkQuestion: "What changes here, and what remains unchanged?",
          checkAnswer: "Describe the before state, the rule applied, and the resulting state.",
        }, ["State", "Transformation"]),
        makeNode(3, "Outcome", "Observable result", "egress", "#A855F7", `Connect the mechanism to the result a developer can observe in ${title}.`, {
          input: "The transformed value or committed state",
          transformation: "The result is exposed to the next component or the user.",
          output: "An observable response, side effect, or state change.",
          whyItMatters: "An observable outcome lets you verify the mental model with code or a test.",
          checkQuestion: "How would you prove the concept behaved correctly?",
          checkAnswer: "Name an observable result and one failure case that would contradict it.",
        }, ["Output contract", "Verification"]),
      ];

  const conduits: ConduitConnection[] = [
    { from: 0, to: 1, color: "#00C3FF", protocol: "Input" },
    { from: 1, to: 2, color: "#49F112", protocol: "Accepted state" },
    { from: 2, to: 3, color: "#FFE600", protocol: "Result" },
  ];

  return {
    id: `local-model-${Date.now()}`,
    title: isEventLoop ? "JavaScript event loop" : title,
    category: "Learning model",
    visualArchetype: pickArchetype(prompt),
    description: isEventLoop
      ? "Trace how synchronous code, host APIs, queues, and rendering take turns."
      : `A local reasoning model for ${title}. Generate a model to replace these general stages with concept-specific ones.`,
    architectureSummary: isEventLoop
      ? "JavaScript runs one call stack. The host completes asynchronous work, queued callbacks wait, microtasks drain after the stack clears, and the browser can render between tasks."
      : "Start with the input contract, make the constraints explicit, follow the central transformation, and verify the observable outcome.",
    learningObjective: isEventLoop
      ? "Predict callback order and explain why asynchronous work can still block rendering."
      : `Explain ${title} as a sequence of inputs, constraints, transformations, and observable outcomes.`,
    prerequisites: isEventLoop ? ["Functions and callbacks", "Promises"] : ["Inputs, outputs, and state"],
    misconceptions: isEventLoop
      ? ["Asynchronous APIs do not execute JavaScript callbacks in parallel on the main thread.", "A zero-delay timer does not run immediately."]
      : ["The positions show a reasoning sequence, not physical distance.", "The general stages are placeholders until a concept-specific model is generated."],
    keyTradeoffs: [],
    nodes,
    conduits,
    metrics: {
      totalNodes: nodes.length,
      totalConduits: conduits.length,
      systemThroughput: "Not measured",
      targetP99Latency: "Not measured",
      resilienceLevel: "Not measured",
    },
  };
}
