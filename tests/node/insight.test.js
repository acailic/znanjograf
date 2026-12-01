// Tests for site/js/insight.js: the dashboard's model read off the index alone - who carries
// the graph, where it leaps, where it starts and hands over, and how topics spread over grades,
// areas and kinds. Every function must also survive an empty index.

import test from "node:test";
import assert from "node:assert/strict";

import {
  areaMatrix, coverageOf, edgesAmong, exitsOf, filterTopics, keyTopics, kindMix, longestLeaps, rootsOf, shapeOf,
} from "../../site/js/insight.js";

const topic = (id, grade, area, kind) => ({ id, grade, area, kind, name: `Tema ${id}`, unit: `Jedinica ${grade}` });

const index = {
  grades: [1, 2, 3],
  areas: ["numbers", "geometry"],
  topics: [
    topic("a", 1, "numbers", "concept"),
    topic("b", 2, "numbers", "procedure"),
    topic("c", 3, "geometry", "problem"),
    topic("d", 3, "geometry", "concept"),
  ],
  edges: [
    ["b", "a", "hard"],
    ["c", "b", "hard"],
    ["d", "a", "soft"],
  ],
  questionsByGrade: { 1: 2, 2: 3, 3: 4 },
};

test("keyTopics ranks by how many topics depend on each one", () => {
  const ranked = keyTopics(index);
  assert.deepEqual(ranked.map((entry) => [entry.id, entry.count]), [["a", 3], ["b", 1], ["c", 0], ["d", 0]]);
  assert.equal(ranked[0].count, 3, "b, c and d all depend on a, d through a soft edge");
  assert.equal(ranked[0].name, "Tema a");
  assert.equal(ranked[0].grade, 1);
});

test("longestLeaps puts the widest grade gap first and keeps both ends named", () => {
  const leaps = longestLeaps(index);
  assert.deepEqual(leaps[0].topic, { id: "d", name: "Tema d", grade: 3 });
  assert.deepEqual(leaps[0].requires, { id: "a", name: "Tema a", grade: 1 });
  assert.equal(leaps[0].gap, 2);
  assert.equal(leaps[0].strength, "soft");
  assert.deepEqual(leaps.slice(1).map((leap) => leap.gap), [1, 1]);
});

test("roots are the topics nothing precedes", () => {
  assert.deepEqual(rootsOf(index).map((entry) => entry.id), ["a"]);
});

test("exits are the topics each grade hands over", () => {
  assert.deepEqual(exitsOf(index).map((entry) => [entry.grade, entry.topics.map((item) => item.id)]), [
    [1, ["a"]],
    [2, ["b"]],
    [3, ["c", "d"]],
  ]);
});

test("the area matrix counts each grade and area", () => {
  const matrix = areaMatrix(index);
  assert.deepEqual(matrix.grades, [1, 2, 3]);
  assert.deepEqual(matrix.areas, ["numbers", "geometry"]);
  assert.deepEqual(matrix.counts[3], { numbers: 0, geometry: 2 });
  assert.deepEqual(matrix.counts[1], { numbers: 1, geometry: 0 });
});

test("the kind mix counts every topic once", () => {
  const mix = kindMix(index);
  assert.deepEqual(mix.kinds, ["concept", "procedure", "reasoning", "problem"]);
  assert.deepEqual(mix.counts[3], { concept: 1, procedure: 0, reasoning: 0, problem: 1 });
});

test("the shape of the graph matches the fixture", () => {
  assert.deepEqual(shapeOf(index), {
    topics: 4,
    edges: 3,
    hard: 2,
    soft: 1,
    hardShare: 0.667,
    depth: 3,
    widest: { grade: 3, count: 2 },
    units: 3,
    meanPrereqs: 0.75,
  });
});

test("coverage divides questions by topics per grade", () => {
  assert.deepEqual(coverageOf(index), [
    { grade: 1, topics: 1, questions: 2, perTopic: 2 },
    { grade: 2, topics: 1, questions: 3, perTopic: 3 },
    { grade: 3, topics: 2, questions: 4, perTopic: 2 },
  ]);
});

test("filters compose and leave the index untouched", () => {
  assert.deepEqual(filterTopics(index, { grade: 3 }).map((entry) => entry.id), ["c", "d"]);
  assert.deepEqual(filterTopics(index, { grade: 3, kind: "concept" }).map((entry) => entry.id), ["d"]);
  assert.deepEqual(filterTopics(index, { area: "numbers" }).map((entry) => entry.id), ["a", "b"]);
  assert.equal(filterTopics(index, { unit: "Jedinica 2" }).length, 1);
  assert.equal(filterTopics(index, {}).length, 4);
  assert.equal(index.topics.length, 4);
});

test("edgesAmong keeps only edges inside the chosen topics, and only hard ones when asked", () => {
  const chosen = filterTopics(index, { grade: 1 }).concat(filterTopics(index, { grade: 2 }));
  assert.deepEqual(edgesAmong(index, chosen), [["b", "a", "hard"]]);
  assert.deepEqual(edgesAmong(index, index.topics, { hard: true }), [["b", "a", "hard"], ["c", "b", "hard"]]);
});

test("an empty index gives empty, well-formed answers", () => {
  const empty = { topics: [], edges: [] };
  assert.deepEqual(keyTopics(empty), []);
  assert.deepEqual(longestLeaps(empty), []);
  assert.deepEqual(rootsOf(empty), []);
  assert.deepEqual(exitsOf(empty), []);
  assert.deepEqual(areaMatrix(empty), { grades: [], areas: [], counts: {} });
  assert.deepEqual(kindMix(empty), { grades: [], kinds: ["concept", "procedure", "reasoning", "problem"], counts: {} });
  assert.equal(shapeOf(empty).topics, 0);
  assert.equal(shapeOf(empty).depth, 0);
  assert.deepEqual(coverageOf(empty), []);
  assert.deepEqual(filterTopics(empty, { grade: 2 }), []);
  assert.deepEqual(edgesAmong(empty, []), []);
});