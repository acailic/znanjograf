// Tests for site/js/plate-labels.js: a label appears only once the camera is close enough,
// a long Serbian name is cut at a word, and two labels of one grade column never crowd.

import test from "node:test";
import assert from "node:assert/strict";

import { labelLevel, shortName, visibleLabels } from "../../site/js/plate-labels.js";

const node = (id, grade, ordinal, x, y) => ({ id, grade, ordinal, x, y });
const camera = { x: 0, y: 0, w: 1000, h: 620 };

test("the plate stays bare until the camera is close enough for a number", () => {
  assert.equal(labelLevel(1), "none");
  assert.equal(labelLevel(1.79), "none");
  assert.equal(labelLevel(1.8), "nums");
  assert.equal(labelLevel(2.79), "nums");
  assert.equal(labelLevel(2.8), "names");
  assert.equal(labelLevel(4), "names");
  assert.equal(labelLevel(Number.NaN), "none");
});

test("a short name is left whole and a long one is cut at its last word", () => {
  assert.equal(shortName("Razlomci"), "Razlomci");
  assert.equal(shortName("Deljivost po poslednjim ciframa"), "Deljivost po\u2026");
  assert.equal(shortName("Neprekinutarecbezrazmaka", 12), "Neprekinutar\u2026");
  assert.equal(shortName("  Razlomci  "), "Razlomci");
  assert.equal(shortName(""), "");
  assert.equal(shortName(null), "");
});

test("only the nodes in view compete for labels", () => {
  const nodes = [node("a", 1, 1, 50, 100), node("b", 5, 1, 600, 100)];
  const shown = visibleLabels(nodes, { level: "nums", scale: 2, camera: { x: 0, y: 0, w: 300, h: 620 } });
  assert.deepEqual([...shown], ["a"]);
});

test("two labels of one column keep the gap; the higher one in learning order wins", () => {
  const nodes = [node("a", 1, 1, 60, 100), node("b", 1, 2, 62, 104), node("c", 1, 3, 58, 140)];
  const shown = visibleLabels(nodes, { level: "nums", scale: 1.8, camera });
  assert.deepEqual([...shown].sort(), ["a", "c"]);
});

test("the reader's chain is labelled whatever the gap", () => {
  const nodes = [node("a", 1, 1, 60, 80), node("b", 1, 2, 62, 104)];
  const shown = visibleLabels(nodes, { level: "nums", scale: 1.8, camera, priority: new Set(["b"]) });
  assert.deepEqual([...shown].sort(), ["a", "b"]);
});

test("names need more room than numbers, so a pair that shows numbers may lose a name", () => {
  const nodes = [node("a", 2, 1, 200, 200), node("b", 2, 2, 200, 209)];
  const nums = visibleLabels(nodes, { level: "nums", scale: 1.8, camera });
  const names = visibleLabels(nodes, { level: "names", scale: 2.8, camera });
  assert.deepEqual([...nums].sort(), ["a", "b"]);
  assert.deepEqual([...names], ["a"]);
});

test("the same camera labels the same nodes twice", () => {
  const nodes = [
    node("a", 1, 1, 70, 90), node("b", 1, 2, 71, 100), node("c", 1, 3, 69, 111),
    node("d", 2, 1, 195, 95), node("e", 2, 2, 196, 106), node("f", 2, 3, 194, 117),
  ];
  const args = { level: "nums", scale: 1.8, camera };
  assert.deepEqual([...visibleLabels(nodes, args)], [...visibleLabels(nodes, args)]);
});

test("no level, no labels", () => {
  const nodes = [node("a", 1, 1, 60, 100)];
  assert.equal(visibleLabels(nodes, { level: "none", scale: 1, camera }).size, 0);
  assert.equal(visibleLabels(nodes).size, 0);
});