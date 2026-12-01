// Tests for site/js/hero.js: the spine is the longest hard chain, ties fall back to learning
// order, the slice respects its cap and its per-grade cap, and the layout never has to hide a
// topic behind a "+N" node.

import test from "node:test";
import assert from "node:assert/strict";

import { heroGraph, spineOf } from "../../site/js/hero.js";

const topic = (id, grade) => ({ id, grade, name: `Tema ${id}`, unit: "Jedinica", area: "numbers", kind: "concept" });

const small = {
  topics: [topic("a", 1), topic("b", 2), topic("c", 3), topic("d", 4), topic("e", 2), topic("f", 3)],
  edges: [
    ["b", "a", "hard"],
    ["c", "b", "hard"],
    ["d", "c", "soft"],
    ["e", "a", "soft"],
    ["f", "b", "soft"],
  ],
};

test("the spine is the longest chain of hard prerequisites, root first", () => {
  const { ids } = spineOf(small);
  assert.deepEqual(ids, ["a", "b", "c"], "the soft edges to d, e and f add no depth");
});

test("a soft edge never extends the spine", () => {
  const index = { topics: [topic("a", 1), topic("b", 2)], edges: [["b", "a", "soft"]] };
  assert.deepEqual(spineOf(index).ids, ["a"]);
});

test("heroGraph keeps the cap, one topic per grade rule included", () => {
  const slice = heroGraph(small, { limit: 4 });
  assert.equal(slice.ids.length, 4);
  assert.deepEqual(slice.spine, ["a", "b", "c"]);
  assert.ok(slice.ids.includes("c"), "the end of the spine is always drawn");
  assert.equal(slice.focus, "c");
  const nodes = new Set(slice.board.nodes.map((node) => node.id));
  for (const id of slice.ids) assert.ok(nodes.has(id), id);
  for (const node of slice.board.nodes) assert.doesNotMatch(node.id, /^\+/, "a hidden-count node appeared");
});

test("the same index draws the same picture twice", () => {
  assert.deepEqual(heroGraph(small), heroGraph(small));
});

test("no grade contributes more than seven topics", () => {
  const topics = Array.from({ length: 12 }, (_, at) => topic(`t${at}`, 1));
  const edges = topics.slice(1).map((entry) => [entry.id, "t0", "soft"]);
  const slice = heroGraph({ topics, edges }, { limit: 28 });
  assert.equal(slice.ids.length, 7);
  assert.equal(new Set(slice.ids).size, 7);
});

test("an empty index gives an empty slice instead of throwing", () => {
  const slice = heroGraph({ topics: [], edges: [] });
  assert.deepEqual(slice.ids, []);
  assert.deepEqual(slice.nodes, []);
  assert.deepEqual(slice.edges, []);
  assert.equal(slice.board.nodes.length, 0);
});

test("edges of the slice are only the ones between drawn topics", () => {
  const slice = heroGraph(small, { limit: 3 });
  const drawn = new Set(slice.ids);
  for (const [topicId, requires] of slice.edges) {
    assert.ok(drawn.has(topicId) && drawn.has(requires), `${topicId}>${requires}`);
  }
});