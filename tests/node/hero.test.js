// Tests for site/js/hero.js: the spine is the longest hard chain, ties fall back to learning
// order, the slice respects its cap and its per-grade cap, and the layout never has to hide a
// topic behind a "+N" node.

import test from "node:test";
import assert from "node:assert/strict";

import { chainOf, heroGraph, plateOf, spineOf } from "../../site/js/hero.js";
import { heroChainBoxMarkup, heroChainMarkup, heroMarkup } from "../../site/js/ui/hero.js";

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

/* the centred window: what the hero draws */

/** A 12-topic chain with a long-named side topic hanging off n3 through n6. */
const longChain = (() => {
  const topics = [];
  const edges = [];
  for (let i = 0; i < 12; i += 1) topics.push(topic(`n${i}`, 1 + Math.floor(i / 2)));
  for (let i = 1; i < 12; i += 1) edges.push([`n${i}`, `n${i - 1}`, "soft"]);
  for (let i = 3; i <= 6; i += 1) {
    topics.push({ ...topic(`side${i}`, 1 + Math.floor(i / 2)), name: `Veoma dugacko ime teme broj ${i}` });
    edges.push([`side${i}`, `n${i}`, "hard"]);
  }
  return { topics, edges };
})();

test("a window draws that many consecutive spine topics, centred, with the tail in focus", () => {
  const slice = heroGraph(longChain, { limit: 14, window: 5 });
  assert.equal(slice.spine.length, 12);
  assert.deepEqual(slice.ids.slice(0, 5), ["n3", "n4", "n5", "n6", "n7"]);
  assert.equal(slice.focus, "n7");
});

test("the window stays a few columns wide and never hides a topic behind +N", () => {
  const slice = heroGraph(longChain, { limit: 14, window: 5 });
  const columns = new Set(slice.board.nodes.map((node) => node.x));
  assert.ok(columns.size <= 6, `${columns.size} columns`);
  assert.ok(slice.board.width <= 7 * 168 + 6 * 56 + 24, `board is ${slice.board.width} px wide`);
  for (const node of slice.board.nodes) assert.doesNotMatch(node.id, /^\+/);
  assert.ok(slice.ids.includes("side4"), "a neighbour one hop away is drawn");
});

test("the window never extends the chain: no prerequisite of its root, no dependent of its tail", () => {
  const slice = heroGraph(longChain, { limit: 14, window: 5 });
  assert.ok(!slice.ids.includes("n2"));
  assert.ok(!slice.ids.includes("n8"));
});

test("a window at least as long as the spine falls back to the whole slice", () => {
  assert.deepEqual(heroGraph(small, { window: 99 }), heroGraph(small));
  assert.deepEqual(heroGraph(longChain, { window: 12 }), heroGraph(longChain));
});

test("a windowed slice is deterministic", () => {
  assert.deepEqual(heroGraph(longChain, { limit: 14, window: 5 }), heroGraph(longChain, { limit: 14, window: 5 }));
});

test("the plate places every topic once, in learning order", () => {
  const plate = plateOf(small);
  assert.deepEqual(plate.ids, small.topics.map((entry) => entry.id));
  assert.deepEqual(new Set(plate.nodes.map((node) => node.id)), new Set(plate.ids));
  const a = plate.nodes.find((node) => node.id === "a");
  assert.equal(a.grade, 1);
  assert.equal(a.name, "Tema a");
  assert.equal(a.area, "numbers", "the plate keeps the area and the kind the hover card shows");
  assert.equal(a.kind, "concept");
});

test("the plate is deterministic: the same index draws the same map", () => {
  assert.deepEqual(plateOf(small), plateOf(small));
});

test("each topic carries its position among the topics of its grade", () => {
  const plate = plateOf(small);
  const at = new Map(plate.nodes.map((node) => [node.id, node]));
  assert.equal(at.get("a").ordinal, 1);
  assert.equal(at.get("b").ordinal, 1, "a new grade starts again at one");
  assert.equal(at.get("e").ordinal, 2, "the second topic of grade 2");
  assert.equal(at.get("f").ordinal, 2, "the order follows the index, not the alphabet");
  assert.equal(at.get("c").ordinal, 1);
  assert.equal(at.get("d").ordinal, 1);
});

test("each dot stays inside its own grade column and on the board", () => {
  const plate = plateOf(small);
  const grades = [1, 2, 3, 4];
  const colW = plate.width / grades.length;
  for (const node of plate.nodes) {
    const left = grades.indexOf(node.grade) * colW;
    assert.ok(node.x > left && node.x < left + colW, `${node.id} at ${node.x}`);
    assert.ok(node.y >= 0 && node.y <= plate.height, `${node.id} at ${node.y}`);
  }
});

test("the plate mirrors the index edges with their strengths", () => {
  assert.deepEqual(plateOf(small).edges, small.edges);
});

test("the keyboard starts at the deepest spine topic", () => {
  assert.equal(plateOf(small).focus, spineOf(small).ids.at(-1));
});

test("the chain panel lists the path from the root and marks the chosen topic", () => {
  // Ids with hyphens, as the data writes them: a bare letter is not a topic id in a fragment.
  const index = {
    topics: [topic("mat-a", 1), topic("mat-b", 2), topic("mat-c", 3), topic("mat-d", 4)],
    edges: [["mat-b", "mat-a", "hard"], ["mat-c", "mat-b", "hard"], ["mat-d", "mat-c", "soft"]],
  };
  const plate = plateOf(index);
  const html = heroChainMarkup(plate, "mat-d");
  const links = [...html.matchAll(/href="([^"]*)"/g)].map((match) => match[1]);
  assert.deepEqual(links, ["mapa/#mat-a", "mapa/#mat-b", "mapa/#mat-c", "mapa/#mat-d", "mapa/#mat-d"], "every step, then the button for the chosen one");
  assert.equal(html.match(/zg-hero-chain-item--on/g)?.length, 1, "exactly one chosen step");
  assert.match(html, /Put od korena do teme/);
  assert.match(html, /Otvori na mapi/);
  assert.match(html, /izabrana tema/);
  assert.match(html, /Tema mat-d/);
  assert.match(html, /4\. razred/);
  assert.doesNotMatch(html, /\$\{/, "no placeholder is left unfilled");
});

test("a root topic is a path of one step, and an unknown id draws nothing", () => {
  const index = {
    topics: [topic("mat-a", 1), topic("mat-b", 2)],
    edges: [["mat-b", "mat-a", "hard"]],
  };
  const plate = plateOf(index);
  const html = heroChainMarkup(plate, "mat-a");
  assert.deepEqual([...html.matchAll(/href="([^"]*)"/g)].map((match) => match[1]), ["mapa/#mat-a", "mapa/#mat-a"]);
  assert.equal(heroChainMarkup(plate, "mat-x"), "");
});

test("the chain box stands on its own so the page can place it beside the plate", () => {
  const box = heroChainBoxMarkup();
  assert.match(box, /class="zg-hero-chain"/);
  assert.match(box, /data-zg-hero-chain/);
  assert.match(box, /\bhidden\b/);
  assert.match(box, /aria-labelledby="zg-hero-chain-title"/);
  assert.doesNotMatch(heroMarkup(), /data-zg-hero-chain/, "the figure no longer carries the chain");
});

test("the hover preview lists the whole path as plain names, without links or the button", () => {
  const index = {
    topics: [topic("mat-a", 1), topic("mat-b", 2), topic("mat-c", 3), topic("mat-d", 4)],
    edges: [["mat-b", "mat-a", "hard"], ["mat-c", "mat-b", "hard"], ["mat-d", "mat-c", "soft"]],
  };
  const plate = plateOf(index);
  const html = heroChainMarkup(plate, "mat-d", { preview: true });
  assert.equal(html.match(/<li /g)?.length, 4, "every step of the path, the chosen one included");
  assert.doesNotMatch(html, /href=/, "a preview has nothing to click");
  assert.doesNotMatch(html, /zg-btn|Otvori na mapi/, "no button in the preview");
  assert.equal(html.match(/zg-hero-chain-item--on/g)?.length, 1, "exactly one chosen step");
  assert.match(html, /class="zg-hero-chain-name"/);
  assert.match(html, /Put od korena do teme/);
  assert.doesNotMatch(html, /\$\{/, "no placeholder is left unfilled");
  assert.equal(heroChainMarkup(plate, "mat-a", { preview: true }).match(/<li /g)?.length, 1, "a root is a path of one");
  assert.equal(heroChainMarkup(plate, "mat-x", { preview: true }), "");
  assert.equal(heroChainMarkup(plate, "mat-d", { preview: false }), heroChainMarkup(plate, "mat-d"));
});