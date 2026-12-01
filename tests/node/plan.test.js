// tests/node/plan.test.js - which topics the seven-day plan picks up: the weak and shaky ones of
// the grade and of every grade before it, in index order, and nothing the index does not know.

import { test } from "node:test";
import assert from "node:assert/strict";

import { weakTopics } from "../../site/js/plan.js";

import { loadEngineFixture } from "./helpers.js";

const fixture = loadEngineFixture();

test("weak and shaky topics of the grade and below are picked, in index order", () => {
  const mastery = {
    "mat-sabiranje-do-100": { status: "weak", at: 1 }, // grade 2
    "mat-brojevi-do-10": { status: "shaky", at: 1 }, // grade 1
    "mat-oduzimanje-do-100": { status: "mastered", at: 1 },
    "mat-poredjenje-do-100": { status: "inferred", at: 1 },
  };
  assert.deepEqual(weakTopics(mastery, fixture.topics, 2).map((topic) => [topic.id, topic.status, topic.grade]), [
    ["mat-brojevi-do-10", "shaky", 1],
    ["mat-sabiranje-do-100", "weak", 2],
  ]);
  assert.deepEqual(weakTopics(mastery, fixture.topics, 1).map((topic) => topic.id), ["mat-brojevi-do-10"], "a grade-2 weakness is not in the grade-1 plan");
  assert.deepEqual(weakTopics(mastery, fixture.topics, 8).map((topic) => topic.id), ["mat-brojevi-do-10", "mat-sabiranje-do-100"]);
});

test("a verdict without a topic, or with a broken one, is left out; nothing is mutated", () => {
  const mastery = { "mat-nepostojeca": { status: "weak", at: 1 }, "mat-brojevi-do-10": { status: "weak", at: 1 } };
  const topics = fixture.topics.map((topic) => (topic.id === "mat-brojevi-do-10" ? { id: topic.id, name: "Brojevi do 10" } : topic)); // no grade
  const before = structuredClone({ mastery, topics });
  assert.deepEqual(weakTopics(mastery, topics, 3), []);
  assert.deepEqual(weakTopics(mastery, [...topics, { id: "mat-sabiranje-do-10", name: "x", grade: 1 }], 3), []);
  assert.deepEqual({ mastery, topics }, before);
  assert.deepEqual(weakTopics(null, null, 1), []);
});
