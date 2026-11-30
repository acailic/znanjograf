// tests/node/review-sheet.test.js - regression tests for the review sheet model
// (plan 2026-11-28, task 1): the order of a grade's topics, the grouping and
// uniqueness of its questions, hard prerequisites before soft ones, the empty
// sheet of a grade without topics, and questions sorted by the number after
// "-q". The corpus is the shared engine fixture, reshaped into the bundles
// sheetOf consumes; the reordered edges and the q9/q10 questions live only here.

import { test } from "node:test";
import assert from "node:assert/strict";

import { topicOfQuestion } from "../../site/js/data.js";
import { sheetOf } from "../../site/js/review-sheet.js";

import { loadEngineFixture } from "./helpers.js";

const GRADE = 2;
const fixture = loadEngineFixture();

// The index sheetOf reads: the fixture's topics in file order and its edges,
// except that the two grade-2 topics with both a hard and a soft prerequisite
// have the soft edge listed first (the fixture lists them hard first), so the
// sheet has to do the reordering.
const index = {
  topics: fixture.topics,
  edges: [
    ["mat-sabiranje-do-10", "mat-brojevi-do-10", "hard"],
    ["mat-sabiranje-do-20", "mat-sabiranje-do-10", "hard"],
    ["mat-sabiranje-do-100", "mat-sabiranje-do-20", "hard"],
    ["mat-poredjenje-do-100", "mat-sabiranje-do-10", "soft"],
    ["mat-poredjenje-do-100", "mat-brojevi-do-10", "hard"],
    ["mat-oduzimanje-do-100", "mat-sabiranje-do-100", "hard"],
    ["mat-zadaci-sa-sabiranjem", "mat-poredjenje-do-100", "soft"],
    ["mat-zadaci-sa-sabiranjem", "mat-sabiranje-do-100", "hard"],
  ],
};

/** The ids of one grade's topics, in the order of index.topics. */
const topicIdsOfGrade = (grade) =>
  index.topics.filter((topic) => topic.grade === grade).map((topic) => topic.id);

/** The fixture's questions of one grade, keyed by id as a grade bundle stores them. */
function questionsOfGrade(grade) {
  const wanted = new Set(topicIdsOfGrade(grade));
  const questions = {};
  for (const list of Object.values(fixture.questions)) {
    for (const question of list) {
      if (wanted.has(topicOfQuestion(question.id))) questions[question.id] = question;
    }
  }
  return questions;
}

/** A grade bundle in the shape sheetOf consumes: topics and questions keyed by id. */
function gradeBundle(grade) {
  const topics = {};
  for (const id of topicIdsOfGrade(grade)) {
    topics[id] = { summary: `Tema ${id} ukratko.`, mastery: ["svladava temu"], curriculum: [] };
  }
  return { topics, questions: questionsOfGrade(grade) };
}

const bundle = gradeBundle(GRADE);

/** The sheet's record of one topic, by id. */
const findTopic = (sheet, id) => sheet.topics.find((topic) => topic.id === id);

test("topics of a grade come in the order of index.topics", () => {
  const sheet = sheetOf(index, bundle, GRADE);
  assert.deepEqual(
    sheet.topics.map((topic) => topic.id),
    topicIdsOfGrade(GRADE)
  );
});

test("every question of the bundle appears once, under the topic its id ends in", () => {
  const sheet = sheetOf(index, bundle, GRADE);

  const expected = new Map(topicIdsOfGrade(GRADE).map((id) => [id, []]));
  for (const id of Object.keys(bundle.questions)) expected.get(topicOfQuestion(id)).push(id);

  const asked = [];
  for (const topic of sheet.topics) {
    const ids = topic.questions.map((question) => question.id);
    assert.deepEqual([...ids].sort(), [...expected.get(topic.id)].sort(), `questions of ${topic.id}`);
    asked.push(...ids);
  }
  assert.deepEqual([...asked].sort(), [...Object.keys(bundle.questions)].sort());
});

test("prerequisites list hard edges before soft ones", () => {
  const sheet = sheetOf(index, bundle, GRADE);
  const pairs = (id) =>
    findTopic(sheet, id).prereqs.map((prereq) => [prereq.id, prereq.strength]);

  // Both topics have their soft edge before their hard one in the index.
  assert.deepEqual(pairs("mat-poredjenje-do-100"), [
    ["mat-brojevi-do-10", "hard"],
    ["mat-sabiranje-do-10", "soft"],
  ]);
  assert.deepEqual(pairs("mat-zadaci-sa-sabiranjem"), [
    ["mat-sabiranje-do-100", "hard"],
    ["mat-poredjenje-do-100", "soft"],
  ]);
});

test("a grade without topics gives an empty sheet", () => {
  // The bundle is grade 2's; the grade argument decides what the sheet holds.
  const sheet = sheetOf(index, bundle, 9);
  assert.equal(sheet.grade, 9);
  assert.deepEqual(sheet.topics, []);
});

test("q9 sorts before q10", () => {
  const topicId = "mat-zadaci-sa-sabiranjem";
  // A copy of the bundle with two late questions, listed q10 before q9, so only
  // sorting by the number after "-q" can put q9 first.
  const withLate = {
    ...bundle,
    questions: {
      ...bundle.questions,
      [`${topicId}-q10`]: { level: "standard", type: "numeric", prompt: "Koliko je $30 + 45$?", answer: "75" },
      [`${topicId}-q9`]: { level: "standard", type: "numeric", prompt: "Koliko je $20 + 35$?", answer: "55" },
    },
  };
  const sheet = sheetOf(index, withLate, GRADE);
  assert.deepEqual(
    findTopic(sheet, topicId).questions.map((question) => question.id),
    [
      `${topicId}-q1`,
      `${topicId}-q2`,
      `${topicId}-q3`,
      `${topicId}-q4`,
      `${topicId}-q9`,
      `${topicId}-q10`,
    ]
  );
});
