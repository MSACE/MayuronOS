/**
 * ==============================================================================
 * 🧠 Session 7: Spaced Repetition Engine (SM-2 Algorithm)
 * ==============================================================================
 *
 * Implements the SuperMemo SM-2 spaced repetition algorithm adapted for
 * MayuronOS generative learning. Calculates optimal review intervals
 * based on recall quality, ensuring concepts surface at the exact moment
 * of forgetting — maximizing retention with minimum effort.
 *
 * Quality Scale (0–5):
 *   5 — Perfect recall, instant
 *   4 — Correct after brief hesitation
 *   3 — Correct with significant difficulty
 *   2 — Incorrect but recognized correct answer
 *   1 — Incorrect, vague memory of correct answer
 *   0 — Complete blackout
 */

export interface SpacedRepetitionCard {
  id: string;
  concept: string;
  /** Number of consecutive correct recalls (quality >= 3) */
  repetitions: number;
  /** Easiness Factor — starts at 2.5, adjusts per review */
  easeFactor: number;
  /** Current interval in days until next review */
  intervalDays: number;
  /** ISO timestamp of next scheduled review */
  nextReviewAt: string;
  /** ISO timestamp of last review */
  lastReviewedAt: string | null;
  /** Lifetime correct / total ratio */
  accuracy: number;
  /** Total times reviewed */
  totalReviews: number;
}

export interface ReviewResult {
  card: SpacedRepetitionCard;
  quality: number; // 0–5
  responseTimeMs: number;
}

/**
 * Core SM-2 algorithm: Given a card and recall quality, compute the
 * updated card with new interval, ease factor, and next review date.
 */
export function computeNextReview(
  card: SpacedRepetitionCard,
  quality: number
): SpacedRepetitionCard {
  // Clamp quality to 0–5
  const q = Math.max(0, Math.min(5, Math.round(quality)));

  let { repetitions, easeFactor, intervalDays, totalReviews, accuracy } = card;

  totalReviews += 1;

  if (q >= 3) {
    // Correct recall
    accuracy = ((accuracy * (totalReviews - 1)) + 1) / totalReviews;

    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = 6;
    } else {
      intervalDays = Math.round(intervalDays * easeFactor);
    }
    repetitions += 1;
  } else {
    // Failed recall — reset to beginning
    accuracy = ((accuracy * (totalReviews - 1)) + 0) / totalReviews;
    repetitions = 0;
    intervalDays = 1;
  }

  // Update Ease Factor using SM-2 formula
  easeFactor = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  // Floor ease factor at 1.3
  easeFactor = Math.max(1.3, easeFactor);

  // Calculate next review date
  const now = new Date();
  const nextReview = new Date(now.getTime() + intervalDays * 24 * 60 * 60 * 1000);

  return {
    ...card,
    repetitions,
    easeFactor: Math.round(easeFactor * 100) / 100,
    intervalDays,
    nextReviewAt: nextReview.toISOString(),
    lastReviewedAt: now.toISOString(),
    accuracy: Math.round(accuracy * 100) / 100,
    totalReviews,
  };
}

/**
 * Create a fresh card for a newly encountered concept.
 */
export function createCard(id: string, concept: string): SpacedRepetitionCard {
  return {
    id,
    concept,
    repetitions: 0,
    easeFactor: 2.5,
    intervalDays: 0,
    nextReviewAt: new Date().toISOString(),
    lastReviewedAt: null,
    accuracy: 0,
    totalReviews: 0,
  };
}

/**
 * Check whether a spaced-repetition card is due for review right now.
 */
export function isDue(card: SpacedRepetitionCard): boolean {
  return card.nextReviewAt <= new Date().toISOString();
}

/**
 * Get all cards due for review (nextReviewAt <= now).
 */
export function getDueCards(cards: SpacedRepetitionCard[]): SpacedRepetitionCard[] {
  return cards
    .filter(isDue)
    .sort((a, b) => a.nextReviewAt.localeCompare(b.nextReviewAt));
}

/**
 * Map a quiz result (correct/incorrect + response time) to SM-2 quality (0–5).
 */
export function quizResultToQuality(correct: boolean, responseTimeMs: number): number {
  if (!correct) {
    // Distinguish between near-miss and total blackout
    return responseTimeMs < 5000 ? 2 : responseTimeMs < 10000 ? 1 : 0;
  }
  // Correct answers graded by speed
  if (responseTimeMs < 3000) return 5;   // Instant recall
  if (responseTimeMs < 8000) return 4;   // Brief hesitation
  return 3;                               // Significant effort
}
