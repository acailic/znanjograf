import test from "node:test";
import assert from "node:assert/strict";
import { demoTopic, filterTopics, groupCatalog, resolveCatalogTopic, rootRedirect } from "../../site/js/catalog.js";

const topics = [
  { id: "mat-a", grade: 1, unit: "Brojevi", name: "Sabiranje" },
  { id: "mat-b", grade: 1, unit: "Geometrija", name: "Trougao" },
  { id: "mat-c", grade: 2, unit: "Brojevi i algebra", name: "Deljenje" },
];
const index = {
  grades: [1, 2], topics,
  edges: [["mat-c", "mat-a", "hard"], ["mat-c", "mat-b", "hard"]],
  aliases: { "mat-staro": ["mat-c"] }, questionsByGrade: { 1: 7, 2: 5 },
};

test("catalog groups source order by grade and unit with index question counts", () => {
  assert.deepEqual(groupCatalog(index), [
    { grade: 1, topicCount: 2, questionCount: 7, units: [
      { name: "Brojevi", topics: [topics[0]] }, { name: "Geometrija", topics: [topics[1]] },
    ] },
    { grade: 2, topicCount: 1, questionCount: 5, units: [{ name: "Brojevi i algebra", topics: [topics[2]] }] },
  ]);
});

test("catalog search folds diacritics and Latin or Cyrillic spellings across topic and unit", () => {
  assert.deepEqual(filterTopics(topics, "deljenje").map((topic) => topic.id), ["mat-c"]);
  assert.deepEqual(filterTopics(topics, "дељење").map((topic) => topic.id), ["mat-c"]);
  assert.deepEqual(filterTopics(topics, "geometrija").map((topic) => topic.id), ["mat-b"]);
  assert.deepEqual(filterTopics(topics, "nonexistent"), []);
});

test("catalog handles an empty or missing index", () => {
  assert.deepEqual(groupCatalog({ topics: [], grades: [] }), []);
  assert.deepEqual(groupCatalog(null), []);
});

test("catalog resolves aliases and root links without redirecting unknown fragments", () => {
  assert.equal(resolveCatalogTopic(index, "mat-staro"), topics[2]);
  assert.deepEqual(rootRedirect(index, { topic: "mat-staro", script: "cyr" }), { path: "mapa/", params: { topic: "mat-c", script: "cyr" } });
  assert.deepEqual(rootRedirect(index, { grade: 2 }), { path: "razred/", params: { grade: 2 } });
  assert.equal(rootRedirect(index, { topic: "arbitrary-text" }), null);
  assert.equal(rootRedirect(index, { grade: 9 }), null);
});

test("quick-start chooses the highest-grade topic with the most hard ancestors, stably", () => {
  assert.equal(demoTopic(index), topics[2]);
  assert.equal(demoTopic({ topics: [], edges: [] }), null);
  const tied = { topics: [topics[2], { ...topics[2], id: "mat-d", name: "Other" }], edges: [], aliases: {} };
  assert.equal(demoTopic(tied).id, "mat-c");
});
