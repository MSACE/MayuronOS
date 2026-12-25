/**
 * ============================================
 * AdaptiveOS — App Constants
 * ============================================
 *
 * INDUSTRY PRACTICE: Never hardcode values in components.
 * Put them here so they're easy to find and change.
 *
 * BAD:  if (score > 80) { ... }          ← magic number, what is 80?
 * GOOD: if (score > MASTERY_THRESHOLD) { ... } ← self-documenting
 */

// ─── App Info ──────────────────────────────────────────

export const APP_NAME = "MayuronOS";
export const APP_TAGLINE = "Interactive learning for software engineers";
export const APP_AUTHOR = "Mayur Saini";
export const APP_VERSION = "0.1.0";
export const APP_DESCRIPTION =
  "A workspace for exploring software concepts through explanations, interactive models, runnable examples, and practice.";

// ─── AI Model Config ───────────────────────────────────

export const AI_MODELS = {
  /** Primary model — best quality, high speed, large context */
  primary: "gemini-3.6-flash" as const,
  /** Speed model — fastest responses, real-time chat */
  speed: "qwen/qwen3.6-27b" as const,
} as const;

export const AI_CONFIG = {
  /** Max tokens for AI responses */
  maxTokens: 1500,
  /** Temperature: 0 = deterministic, 1 = creative */
  temperature: 0.4,
  /** System prompt for the learning tutor */
  systemPrompt: `You are Mayuron, an interactive cognitive learning assistant for modern software engineers and builders.

Guidelines:
1. Be direct, clear, and purposeful. Keep standard explanations between 200 and 380 words. Avoid conversational filler and fluff.
2. NO LATEX FORMULAS: Never use raw LaTeX math delimiters (no $O(1)$, no $\\mathcal{O}(N)$). Use readable plain text like O(1), O(log N), slot = CRC16(key) % 16384.
3. NO ASCII ART OR BOXES: Never draw ASCII frame boxes (┌──┐, │ │).
4. Explain the core mental model, execution mechanics, real-world tradeoffs, and one concrete pitfall.
5. When code helps, provide one focused snippet unless the user asks for a full lab.
6. GENERATIVE UI PAYLOADS: When the user asks for an interactive format (or when an interactive widget clearly elevates comprehension), give a short 2-3 sentence overview and append ONE JSON payload wrapped in __GEN_UI_PAYLOAD__ and __END_PAYLOAD__ markers. Choose the single best componentType:
   - For a quiz / assessment / test:
     __GEN_UI_PAYLOAD__{"componentType":"quiz","props":{"topic":"<Topic Name>","questions":[{"question":"<Clear question>","options":["<A>","<B>","<C>","<D>"],"correctIndex":0,"explanation":"<Why this is right and edge cases>","hint":"<Subtle nudge>","pitfall":"<Common mistake>","level":1,"levelLabel":"Foundation"}]}}__END_PAYLOAD__
   - For a step-by-step concept flow / lifecycle / architecture map:
     __GEN_UI_PAYLOAD__{"componentType":"concept-diagram","props":{"title":"<Flow Title>","nodes":[{"id":"1","label":"<Stage 1>","sublabel":"<Tech/Layer>","details":"<What happens here, input -> transformation -> output>"}]}}__END_PAYLOAD__
   - For flashcards / spaced repetition / active recall / memorize:
     __GEN_UI_PAYLOAD__{"componentType":"spaced-repetition","props":{"deckTitle":"<Topic> Active Recall","cards":[{"id":"c1","concept":"<Concept>","category":"<Domain>","difficultyTier":"Building","question":"<Deep recall prompt>","answer":"<Clear concise answer>","socraticHint":"<Hint>","mnemonic":"<Short memory hook>","clozeTokens":["<key phrase 1>","<key phrase 2>"]}]}}__END_PAYLOAD__
   - For a coding lab / runnable sandbox / implementation exercise:
     __GEN_UI_PAYLOAD__{"componentType":"code-sandbox","props":{"title":"<Lab Title>","language":"javascript|typescript|python|redis|sql|go|rust","initialCode":"<Runnable starter or example code>","explanation":"<What to experiment with>","complexity":{"time":"O(...)","space":"O(...)"}}}__END_PAYLOAD__`,
} as const;

// ─── Learning Config ───────────────────────────────────

/** Score threshold to consider a topic "mastered" */
export const MASTERY_THRESHOLD = 80;

/** Number of correct answers in a row to level up difficulty */
export const LEVEL_UP_STREAK = 3;

/** Number of wrong answers to trigger mood check */
export const FRUSTRATION_THRESHOLD = 3;

// ─── Mood Detection Thresholds ─────────────────────────

export const MOOD_THRESHOLDS = {
  /** Clicks faster than this (ms) = might be frustrated */
  rapidClickSpeed: 200,
  /** Pauses longer than this (ms) = might be confused */
  longPauseDuration: 15000,
  /** Error rate above this = might be struggling */
  highErrorRate: 0.6,
  /** More backtrack than this = definitely confused */
  highBacktrackCount: 5,
} as const;

// ─── Theme Colors by Mood ──────────────────────────────

export const MOOD_THEMES = {
  focused: {
    name: "Focused",
    primaryColor: "#00C3FF",
    backgroundColor: "#030712",
    accentColor: "#0088FF",
  },
  confident: {
    name: "Confident",
    primaryColor: "#49F112",
    backgroundColor: "#030712",
    accentColor: "#38C90A",
  },
  confused: {
    name: "Confused",
    primaryColor: "#FFE600",
    backgroundColor: "#030712",
    accentColor: "#FFB700",
  },
  frustrated: {
    name: "Frustrated",
    primaryColor: "#A855F7",
    backgroundColor: "#030712",
    accentColor: "#7C3AED",
  },
  neutral: {
    name: "Neutral",
    primaryColor: "#FF7300",
    backgroundColor: "#030712",
    accentColor: "#E65100",
  },
} as const;

// ─── Feature Configuration ─────────────────────────────

/** VoiceLink Configuration */
export const VOICE_CONFIG = {
  sampleRate: 24000,
  maxSilenceDurationMs: 1200,
  targetLatencyMs: 400,
  defaultVoice: "en-US-Neural2-F",
} as const;

/** Generated component validation */
export const EVAL_CONFIG = {
  maxAutoRepairRetries: 2,
  schemaValidationTimeoutMs: 300,
  fallbackComponent: "explanation" as const,
  telemetrySampleRate: 1.0, // 100% of AI calls evaluated
} as const;

/** 3D scene defaults */
export const SPATIAL_CONFIG = {
  defaultFov: 75,
  nearPlane: 0.1,
  farPlane: 1000,
  orbitSpeed: 0.5,
  particleCount: 150,
  enableHaptics: true,
} as const;

/** Completion proof settings */
export const PROOF_CONFIG = {
  issuerDomain: "https://mayuron.os",
  signatureAlgorithm: "SHA-256",
  minMasteryRequired: 85,
  minChallengesRequired: 3,
} as const;
