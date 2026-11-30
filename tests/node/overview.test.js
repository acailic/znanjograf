// tests/node/overview.test.js - the grade overview model: units in the order of the index,
// topics in file order, summaries and question counts from the grade bundle, the empty
// overview of a grade without topics, and that nothing it reads is changed.

import { test } from "node:test";
import assert from "node:assert/strict";

import { overviewOf } from "../../site/js/overview.js";

import { loadEngineFixture } from "./helpers.js";

const fixture = loadEngineFixture();

/** The grade bundle as the page loads it: topic records by id, every question of the grade by id. */
function gradeData(grade, summaries = {}) {
  const questions = {};
  for (const [topicId, list] of Object.entries(fixture.questions)) {
    if (fixture.topics.find((topic) => topic.id === topicId)?.grade !== grade) continue;
    for (const question of list) questions[question.id] = question;
  }
  return { topics: Object.fromEntries(Object.entries(summaries).map(([id, summary]) => [id, { summary }])), questions };
}

const index = () => ({ topics: fixture.topics, edges: fixture.edges, units: { 1: ["Brojevi", "Geometrija"], 2: ["Brojevi"] } });

test("the units of a grade come in the order of the index, its topics in file order", () => {
  const overview = overviewOf(index(), gradeData(1), 1);
  assert.deepEqual(overview.units.map((unit) => unit.name), ["Brojevi", "Geometrija"]);
  assert.deepEqual(overview.units[0].topics.map((topic) => topic.id), ["mat-brojevi-do-10", "mat-sabiranje-do-10", "mat-sabiranje-do-20"]);
  assert.deepEqual(overview.units[1].topics.map((topic) => topic.id), ["mat-geometrijski-oblici"]);
});

test("a topic carries its name, area, summary and question count", () => {
  const overview = overviewOf(index(), gradeData(1, { "mat-brojevi-do-10": "Brojevi do deset." }), 1);
  const first = overview.units[0].topics[0];
  assert.equal(first.name, "Brojevi do 10");
  assert.equal(first.area, "numbers");
  assert.equal(first.summary, "Brojevi do deset.");
  assert.equal(first.questions, 4);
  assert.equal(overview.units[0].topics[1].summary, "", "a topic without a record has no summary, not 'undefined'");
});

test("the counts cover the topics, questions and edges of the grade", () => {
  const overview = overviewOf(index(), gradeData(2), 2);
  assert.deepEqual(overview.counts, { topics: 4, questions: 16, edges: 6 });
});

test("a unit the index does not list follows the listed ones; a unit left empty is not shown", () => {
  const data = index();
  data.topics = data.topics.map((topic) => (topic.id === "mat-geometrijski-oblici" ? { ...topic, unit: "Merenje" } : topic));
  const overview = overviewOf(data, gradeData(1), 1);
  assert.deepEqual(overview.units.map((unit) => unit.name), ["Brojevi", "Merenje"]);
  assert.deepEqual(overview.units[1].topics.map((topic) => topic.id), ["mat-geometrijski-oblici"]);
});

test("a grade without topics has an empty overview", () => {
  assert.deepEqual(overviewOf(index(), { topics: {}, questions: {} }, 9), { grade: 9, units: [], counts: { topics: 0, questions: 0, edges: 0 } });
  assert.deepEqual(overviewOf(null, null, 1), { grade: 1, units: [], counts: { topics: 0, questions: 0, edges: 0 } });
});

test("nothing it reads is changed", () => {
  const data = index();
  const bundle = gradeData(1, { "mat-brojevi-do-10": "Brojevi do deset." });
  const before = structuredClone({ data, bundle });
  overviewOf(data, bundle, 1);
  assert.deepEqual({ data, bundle }, before);
});
