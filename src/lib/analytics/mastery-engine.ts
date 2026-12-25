/**
 * ==============================================================================
 * Cognitive Mastery, SM-2 Recall Queue & Analytics Engine
 * ==============================================================================
 *
 * Computes real cognitive performance metrics, Ebbinghaus knowledge decay curves,
 * topic-level competency scores, SM-2 spaced repetition queues, and activity heatmaps
 * from actual user sessions, completed quizzes, and card reviews.
 */

import {
  computeNextReview,
  createCard,
  isDue,
  SpacedRepetitionCard,
} from "@/lib/ai/spaced-repetition";

export interface TopicCompetency {
  id: string;
  topic: string;
  category: "Systems" | "Frontend" | "AI & ML" | "Architecture" | "Databases";
  masteryScore: number; // 0 to 100
  level: "Foundation" | "Building" | "Deepening" | "Mastery";
  questionsAttempted: number;
  accuracy: number; // 0 to 1
  lastReviewed: string;
  retentionProbability: number; // 0 to 1
}

export interface DayActivity {
  date: string; // YYYY-MM-DD
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
  topics: string[];
}

export interface QuizAttemptRecord {
  id: string;
  topic: string;
  category: TopicCompetency["category"];
  score: number;
  total: number;
  xpEarned: number;
  accuracy: number;
  timestamp: string;
}

export interface StoredRecallCard {
  id: string;
  topic: string;
  category: TopicCompetency["category"];
  concept: string;
  question: string;
  answer: string;
  socraticHint?: string;
  mnemonic?: string;
  codeSnippet?: string;
  difficultyTier?: "Foundation" | "Building" | "Deepening" | "Mastery";
  sm2: SpacedRepetitionCard;
}

export interface MasterySummary {
  totalInteractions: number;
  conceptsMastered: number;
  recallChecksCompleted: number;
  dueCardsCount: number;
  totalRecallCards: number;
  totalStudyTimeMinutes: number;
  currentStreakDays: number;
  longestStreakDays: number;
  averageFlowScore: number;
  retentionVelocity: string;
  topicCompetencies: TopicCompetency[];
  heatmapDays: DayActivity[];
  sessionCount: number;
  recentQuizzes: QuizAttemptRecord[];
}

export const INITIAL_TOPIC_COMPETENCIES: TopicCompetency[] = [];

const SESSION_KEYS = ["mayuron_development_sessions_v2", "mayuron_learning_sessions_v1"];
const QUIZ_STORAGE_KEY = "mayuron_quiz_attempts_v1";
const RECALL_DECK_STORAGE_KEY = "mayuron_recall_deck_v1";

function emitProgressUpdate() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("mayuron:progress-updated"));
  }
}

export function inferTopicCategory(topic: string): TopicCompetency["category"] {
  const lower = topic.toLowerCase();
  if (lower.match(/\b(react|next|css|dom|browser|frontend|ui|typescript|javascript|tailwind|fiber)\b/)) {
    return "Frontend";
  }
  if (lower.match(/\b(ai|llm|rag|vector|embedding|transformer|attention|agent|ml|neural|prompt|eval)\b/)) {
    return "AI & ML";
  }
  if (lower.match(/\b(postgres|sql|redis|database|btree|b-tree|wal|index|mongo|cassandra|storage)\b/)) {
    return "Databases";
  }
  if (lower.match(/\b(kafka|raft|consensus|distributed|rate limit|microservice|architecture|system|load balancer|api)\b/)) {
    return "Architecture";
  }
  return "Systems";
}

function readJsonArray<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function getQuizAttempts(): QuizAttemptRecord[] {
  return readJsonArray<QuizAttemptRecord>(QUIZ_STORAGE_KEY);
}

export function recordQuizAttempt(input: {
  topic: string;
  score: number;
  total: number;
  xpEarned: number;
}): QuizAttemptRecord {
  const cleanTopic = (input.topic || "General Systems").trim();
  const safeTotal = Math.max(1, input.total);
  const accuracy = Math.max(0, Math.min(1, input.score / safeTotal));
  const record: QuizAttemptRecord = {
    id: `quiz-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    topic: cleanTopic,
    category: inferTopicCategory(cleanTopic),
    score: input.score,
    total: safeTotal,
    xpEarned: input.xpEarned,
    accuracy,
    timestamp: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    const existing = getQuizAttempts();
    localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify([record, ...existing].slice(0, 200)));
    emitProgressUpdate();
  }
  return record;
}

export function getRecallDeck(): StoredRecallCard[] {
  return readJsonArray<StoredRecallCard>(RECALL_DECK_STORAGE_KEY);
}

export function getDueRecallCards(): StoredRecallCard[] {
  return getRecallDeck().filter((item) => isDue(item.sm2));
}

export function saveCardsToRecallDeck(
  topic: string,
  cards: Array<{
    id?: string;
    concept: string;
    question: string;
    answer: string;
    socraticHint?: string;
    mnemonic?: string;
    codeSnippet?: string;
    difficultyTier?: "Foundation" | "Building" | "Deepening" | "Mastery";
  }>
): StoredRecallCard[] {
  if (typeof window === "undefined") return [];
  const existing = getRecallDeck();
  const existingByQuestion = new Map(existing.map((c) => [c.question.trim().toLowerCase(), c]));
  const category = inferTopicCategory(topic);

  for (const card of cards) {
    const key = card.question.trim().toLowerCase();
    if (!existingByQuestion.has(key)) {
      const id = card.id || `card-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      existingByQuestion.set(key, {
        id,
        topic: topic.trim() || card.concept,
        category,
        concept: card.concept,
        question: card.question,
        answer: card.answer,
        socraticHint: card.socraticHint,
        mnemonic: card.mnemonic,
        codeSnippet: card.codeSnippet,
        difficultyTier: card.difficultyTier || "Building",
        sm2: createCard(id, card.concept),
      });
    }
  }

  const merged = Array.from(existingByQuestion.values()).slice(0, 300);
  localStorage.setItem(RECALL_DECK_STORAGE_KEY, JSON.stringify(merged));
  emitProgressUpdate();
  return merged;
}

export function gradeRecallCard(cardId: string, quality: number): StoredRecallCard | null {
  if (typeof window === "undefined") return null;
  const deck = getRecallDeck();
  let updatedCard: StoredRecallCard | null = null;

  const nextDeck = deck.map((item) => {
    if (item.id !== cardId) return item;
    updatedCard = {
      ...item,
      sm2: computeNextReview(item.sm2, quality),
    };
    return updatedCard;
  });

  if (updatedCard) {
    localStorage.setItem(RECALL_DECK_STORAGE_KEY, JSON.stringify(nextDeck));
    emitProgressUpdate();
  }
  return updatedCard;
}

export function removeRecallCard(cardId: string): void {
  if (typeof window === "undefined") return;
  const nextDeck = getRecallDeck().filter((c) => c.id !== cardId);
  localStorage.setItem(RECALL_DECK_STORAGE_KEY, JSON.stringify(nextDeck));
  emitProgressUpdate();
}

/**
 * Generates an activity heatmap dataset spanning the last N days.
 */
export function generateActivityHeatmap(daysCount = 90): DayActivity[] {
  const result: DayActivity[] = [];
  const now = new Date();

  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];

    result.push({
      date: dateStr,
      count: 0,
      level: 0,
      topics: [],
    });
  }

  return result;
}

function estimateRetention(lastReviewedIso: string, stabilityDays: number, accuracy: number): number {
  const elapsedDays = Math.max(0, (Date.now() - new Date(lastReviewedIso).getTime()) / (1000 * 60 * 60 * 24));
  const effectiveStability = Math.max(1.5, stabilityDays * (0.6 + accuracy));
  return Math.max(0.2, Math.min(0.99, Math.exp(-elapsedDays / effectiveStability)));
}

export function getMasterySummary(): MasterySummary {
  const heatmapDays = generateActivityHeatmap(90);
  if (typeof window === "undefined") {
    return {
      totalInteractions: 0,
      conceptsMastered: 0,
      recallChecksCompleted: 0,
      dueCardsCount: 0,
      totalRecallCards: 0,
      totalStudyTimeMinutes: 0,
      currentStreakDays: 0,
      longestStreakDays: 0,
      averageFlowScore: 0,
      retentionVelocity: "No review data yet",
      topicCompetencies: [],
      heatmapDays,
      sessionCount: 0,
      recentQuizzes: [],
    };
  }

  // Deduplicate sessions across keys
  const sessionMap = new Map<string, { id?: string; updatedAt?: string; title?: string; messages?: Array<{ role?: string }> }>();
  for (const key of SESSION_KEYS) {
    const list = readJsonArray<{ id?: string; updatedAt?: string; title?: string; messages?: Array<{ role?: string }> }>(key);
    list.forEach((s, idx) => {
      const sid = s.id || `${key}-${idx}`;
      if (!sessionMap.has(sid)) sessionMap.set(sid, s);
    });
  }
  const sessions = Array.from(sessionMap.values());
  const quizzes = getQuizAttempts();
  const recallDeck = getRecallDeck();
  const dueCards = recallDeck.filter((c) => isDue(c.sm2));

  const sessionInteractions = sessions.reduce(
    (total, session) => total + (session.messages?.filter((message) => message.role === "user").length || 0),
    0
  );
  const quizQuestionsTotal = quizzes.reduce((acc, q) => acc + q.total, 0);
  const cardReviewsTotal = recallDeck.reduce((acc, c) => acc + c.sm2.totalReviews, 0);
  const totalInteractions = sessionInteractions + quizQuestionsTotal + cardReviewsTotal;
  const recallChecksCompleted = quizzes.length + cardReviewsTotal;

  // Build activity by date across sessions, quizzes, and card reviews
  const activityByDate = new Map<string, { count: number; topics: Set<string> }>();
  const bumpDate = (iso: string | null | undefined, topicLabel?: string, weight = 1) => {
    if (!iso) return;
    const date = iso.slice(0, 10);
    const entry = activityByDate.get(date) || { count: 0, topics: new Set<string>() };
    entry.count += weight;
    if (topicLabel) entry.topics.add(topicLabel);
    activityByDate.set(date, entry);
  };

  sessions.forEach((s) => bumpDate(s.updatedAt, s.title, Math.max(1, s.messages?.filter((m) => m.role === "user").length || 1)));
  quizzes.forEach((q) => bumpDate(q.timestamp, q.topic, 2));
  recallDeck.forEach((c) => bumpDate(c.sm2.lastReviewedAt, c.topic, 1));

  heatmapDays.forEach((day) => {
    const entry = activityByDate.get(day.date);
    const count = entry?.count || 0;
    day.count = count;
    day.topics = entry ? Array.from(entry.topics).slice(0, 3) : [];
    day.level = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 6 ? 3 : 4;
  });

  // Streaks
  let currentStreakDays = 0;
  for (let i = heatmapDays.length - 1; i >= 0; i--) {
    if (heatmapDays[i].count > 0) {
      currentStreakDays++;
    } else if (i < heatmapDays.length - 1) {
      // Allow today to have 0 so yesterday's streak isn't prematurely zeroed before today's session
      break;
    }
  }
  let longestStreakDays = 0;
  let running = 0;
  for (const day of heatmapDays) {
    if (day.count > 0) {
      running++;
      longestStreakDays = Math.max(longestStreakDays, running);
    } else {
      running = 0;
    }
  }

  // Build topic competencies by aggregating quizzes + recall cards
  const topicAgg = new Map<
    string,
    {
      topic: string;
      category: TopicCompetency["category"];
      attempts: number;
      correctWeighted: number;
      stabilitySum: number;
      stabilityCount: number;
      lastReviewed: string;
    }
  >();

  for (const q of quizzes) {
    const key = q.topic.toLowerCase();
    const prev = topicAgg.get(key) || {
      topic: q.topic,
      category: q.category,
      attempts: 0,
      correctWeighted: 0,
      stabilitySum: 0,
      stabilityCount: 0,
      lastReviewed: q.timestamp,
    };
    prev.attempts += q.total;
    prev.correctWeighted += q.score;
    prev.stabilitySum += 3 + q.accuracy * 5;
    prev.stabilityCount += 1;
    if (q.timestamp > prev.lastReviewed) prev.lastReviewed = q.timestamp;
    topicAgg.set(key, prev);
  }

  for (const c of recallDeck) {
    const key = c.topic.toLowerCase();
    const prev = topicAgg.get(key) || {
      topic: c.topic,
      category: c.category,
      attempts: 0,
      correctWeighted: 0,
      stabilitySum: 0,
      stabilityCount: 0,
      lastReviewed: c.sm2.lastReviewedAt || c.sm2.nextReviewAt,
    };
    const reviews = Math.max(1, c.sm2.totalReviews);
    prev.attempts += reviews;
    prev.correctWeighted += c.sm2.totalReviews > 0 ? c.sm2.accuracy * c.sm2.totalReviews : 0.5;
    prev.stabilitySum += Math.max(2, c.sm2.intervalDays * c.sm2.easeFactor);
    prev.stabilityCount += 1;
    if (c.sm2.lastReviewedAt && c.sm2.lastReviewedAt > prev.lastReviewed) {
      prev.lastReviewed = c.sm2.lastReviewedAt;
    }
    topicAgg.set(key, prev);
  }

  const topicCompetencies: TopicCompetency[] = Array.from(topicAgg.entries())
    .map(([key, agg]) => {
      const accuracy = agg.attempts > 0 ? Math.min(1, agg.correctWeighted / agg.attempts) : 0;
      const avgStability = agg.stabilityCount > 0 ? agg.stabilitySum / agg.stabilityCount : 2;
      const retentionProbability = estimateRetention(agg.lastReviewed, avgStability, accuracy);
      const masteryScore = Math.round((accuracy * 0.7 + retentionProbability * 0.3) * 100);
      const level: TopicCompetency["level"] =
        masteryScore >= 85
          ? "Mastery"
          : masteryScore >= 70
          ? "Deepening"
          : masteryScore >= 50
          ? "Building"
          : "Foundation";

      return {
        id: `topic-${key.replace(/[^a-z0-9]+/g, "-")}`,
        topic: agg.topic,
        category: agg.category,
        masteryScore,
        level,
        questionsAttempted: agg.attempts,
        accuracy,
        lastReviewed: agg.lastReviewed,
        retentionProbability,
      };
    })
    .sort((a, b) => b.masteryScore - a.masteryScore);

  const conceptsMastered = topicCompetencies.filter((t) => t.masteryScore >= 80).length;
  const averageFlowScore =
    topicCompetencies.length > 0
      ? Math.round(topicCompetencies.reduce((acc, t) => acc + t.accuracy * 100, 0) / topicCompetencies.length)
      : 0;

  const retentionVelocity =
    recallChecksCompleted === 0
      ? "Complete a quiz or recall check to measure"
      : `${averageFlowScore}% avg accuracy${dueCards.length > 0 ? ` • ${dueCards.length} due now` : " • All caught up"}`;

  return {
    totalInteractions,
    conceptsMastered,
    recallChecksCompleted,
    dueCardsCount: dueCards.length,
    totalRecallCards: recallDeck.length,
    totalStudyTimeMinutes: Math.max(0, totalInteractions * 2),
    currentStreakDays,
    longestStreakDays,
    averageFlowScore,
    retentionVelocity,
    topicCompetencies,
    heatmapDays,
    sessionCount: sessions.length,
    recentQuizzes: quizzes.slice(0, 8),
  };
}
