import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  computeNextReview,
  createCard,
  getDueCards,
  isDue,
  quizResultToQuality,
} from "./spaced-repetition.ts";

describe("SM-2 Spaced Repetition Engine", () => {
  it("initializes a fresh card due immediately with EF 2.5", () => {
    const card = createCard("c1", "Redis Eviction");
    assert.equal(card.repetitions, 0);
    assert.equal(card.easeFactor, 2.5);
    assert.equal(card.intervalDays, 0);
    assert.equal(isDue(card), true);
  });

  it("progresses intervals across consecutive correct recalls (1d -> 6d -> EF scaled)", () => {
    let card = createCard("c2", "B-Tree Index");
    card = computeNextReview(card, 4);
    assert.equal(card.repetitions, 1);
    assert.equal(card.intervalDays, 1);
    assert.equal(card.totalReviews, 1);

    card = computeNextReview(card, 4);
    assert.equal(card.repetitions, 2);
    assert.equal(card.intervalDays, 6);

    card = computeNextReview(card, 5);
    assert.equal(card.repetitions, 3);
    assert.ok(card.intervalDays >= 14, `Expected interval >= 14, got ${card.intervalDays}`);
    assert.equal(isDue(card), false);
  });

  it("resets repetitions and interval to 1 day on failed recall while flooring EF at 1.3", () => {
    let card = createCard("c3", "Raft Consensus");
    card = computeNextReview(card, 5);
    card = computeNextReview(card, 5);
    assert.equal(card.repetitions, 2);

    for (let i = 0; i < 6; i++) {
      card = computeNextReview(card, 0);
    }
    assert.equal(card.repetitions, 0);
    assert.equal(card.intervalDays, 1);
    assert.equal(card.easeFactor, 1.3);
  });

  it("filters only due cards sorted earliest-first", () => {
    const dueCard = { ...createCard("due", "Due"), nextReviewAt: "2020-01-01T00:00:00.000Z" };
    const futureCard = { ...createCard("future", "Future"), nextReviewAt: "2099-01-01T00:00:00.000Z" };
    const due = getDueCards([futureCard, dueCard]);
    assert.equal(due.length, 1);
    assert.equal(due[0].id, "due");
  });

  it("maps quiz accuracy and response latency to SM-2 quality scores", () => {
    assert.equal(quizResultToQuality(true, 1500), 5);
    assert.equal(quizResultToQuality(true, 5000), 4);
    assert.equal(quizResultToQuality(true, 12000), 3);
    assert.equal(quizResultToQuality(false, 2000), 2);
    assert.equal(quizResultToQuality(false, 12000), 0);
  });
});
