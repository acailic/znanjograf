// Tests for site/js/hero.js: the spine is the longest hard chain, ties fall back to learning
// order, the slice respects its cap and its per-grade cap, and the layout never has to hide a
// topic behind a "+N" node.

import test from "node:test";
import assert from "node:assert/strict";

import { chainOf, heroGraph, spineOf } from "../../site/js/hero.js";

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

test("the spine is the longest chain of prerequisites, root first", () => {
  const { ids } = spineOf(small);
  assert.deepEqual(ids, ["a", "b", "c", "d"], "d reaches a through c and b, which is the longest path");
});

test("a soft edge extends the spine too, because most of this graph is soft", () => {
  const index = { topics: [topic("a", 1), topic("b", 2), topic("c", 3)], edges: [["b", "a", "soft"], ["c", "b", "soft"]] };
  assert.deepEqual(spineOf(index).ids, ["a", "b", "c"]);
});

test("on an equal depth the hard step is the one walked back", () => {
  const index = {
    topics: [topic("p", 1), topic("q", 2), topic("r", 2), topic("s", 3)],
    edges: [["q", "p", "soft"], ["r", "p", "hard"], ["s", "q", "soft"], ["s", "r", "hard"]],
  };
  assert.deepEqual(spineOf(index).ids, ["p", "r", "s"]);
});

test("chainOf walks every strength inside a slice and ends at a root", () => {
  assert.deepEqual(chainOf(["a", "b", "c", "d"], small.edges, "d"), ["a", "b", "c", "d"]);
  assert.deepEqual(chainOf(["a", "b"], small.edges, "b"), ["a", "b"]);
  assert.deepEqual(chainOf(["a", "d"], small.edges, "a"), ["a"]);
  assert.deepEqual(chainOf(["x"], [], "x"), ["x"]);
  assert.deepEqual(chainOf([], small.edges, "c"), []);
});

test("heroGraph keeps the cap, one topic per grade rule included", () => {
  const slice = heroGraph(small, { limit: 4 });
  assert.equal(slice.ids.length, 4);
  assert.deepEqual(slice.spine, ["a", "b", "c", "d"]);
  assert.ok(slice.ids.includes("d"), "the end of the spine is always drawn");
  assert.equal(slice.focus, "d");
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