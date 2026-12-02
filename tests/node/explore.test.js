// Tests for site/js/explore.js, the pure half of the explore view: the expansion around a topic,
// the hard chain to a root, the directional neighbour pick and the camera arithmetic.
// The fixture is two components: a diamond a <- b, c <- d with a soft e <- d, and a chain
// x <- y <- z. File order is a, x, b, c, e, d, y, z, so learning order is a, x, b, c, y, d, e, z.

import test from "node:test";
import assert from "node:assert/strict";
import { centerCamera, chainToRoot, clampCamera, depthAddsNothing, expand, fitCamera, neighbourInDirection, panCamera, zoomAt } from "../../site/js/explore.js";
import { buildIndex } from "../../site/js/engine/graph.js";

const topic = (id, grade) => ({ id, grade, area: "algebra", unit: "Brojevi", kind: "topic", name: id.toUpperCase() });

const TOPICS = [
  topic("a", 1), topic("x", 1), topic("b", 2), topic("c", 2),
  topic("e", 2), topic("d", 3), topic("y", 2), topic("z", 3),
];
const EDGES = [
  ["b", "a", "hard"], ["c", "a", "hard"],
  ["d", "b", "hard"], ["d", "c", "hard"],
  ["e", "d", "soft"],
  ["y", "x", "hard"], ["z", "y", "hard"],
];
const graph = buildIndex(TOPICS, EDGES);

// ----- expanding around a topic ---------------------------------------------------------------

test("depth 1 takes the root and its direct prerequisites and dependents, hard edges only", () => {
  assert.deepEqual(expand(graph, "a", 1), { ids: ["a", "b", "c"], truncated: 0 }, "a has two dependents");
  assert.deepEqual(expand(graph, "d", 1).ids, ["b", "c", "d"], "d needs b and c; its soft dependent e stays out");
  assert.deepEqual(expand(graph, "e", 1).ids, ["e"], "e's only edge is soft, so depth 1 is the root alone");
  assert.deepEqual(expand(graph, "a", 0).ids, ["a"], "depth 0 is the root");
});

test("{soft: true} adds the soft neighbour", () => {
  assert.deepEqual(expand(graph, "e", 1, { soft: true }).ids, ["d", "e"]);
  assert.deepEqual(expand(graph, "d", 1, { soft: true }).ids, ["b", "c", "d", "e"]);
  assert.deepEqual(expand(graph, "e", 1, { soft: false }).ids, ["e"], "the default is hard only");
});

test("deeper steps reach grandparents, and Infinity the whole component", () => {
  assert.deepEqual(expand(graph, "z", 1).ids, ["y", "z"]);
  assert.deepEqual(expand(graph, "z", 2).ids, ["x", "y", "z"], "x is z's grandparent");
  assert.deepEqual(expand(graph, "z", 3).ids, ["x", "y", "z"], "the chain ends at x");
  assert.deepEqual(expand(graph, "a", 2).ids, ["a", "b", "c", "d"], "the diamond closes through d");
  assert.deepEqual(expand(graph, "a", 3).ids, ["a", "b", "c", "d"]);
  assert.deepEqual(expand(graph, "a", Infinity, { soft: true }).ids, ["a", "b", "c", "d", "e"], "e is reached only softly");
  assert.deepEqual(expand(graph, "a", Infinity).ids, ["a", "b", "c", "d"]);
});

test("an ancestor reached by two paths is kept once", () => {
  const ids = expand(graph, "d", 2).ids;
  assert.deepEqual(ids, ["a", "b", "c", "d"]);
  assert.equal(ids.filter((id) => id === "a").length, 1, "a comes through b and through c, but is listed once");
  assert.equal(new Set(ids).size, ids.length);
});

test("the ids come back in learning order", () => {
  for (const [root, depth, options] of [["d", 2, {}], ["a", Infinity, { soft: true }], ["z", Infinity, {}]]) {
    const { ids } = expand(graph, root, depth, options);
    assert.deepEqual(ids, graph.learningOrder(ids), `${root} at depth ${depth}`);
  }
});

test("an unknown root expands to nothing", () => {
  assert.deepEqual(expand(graph, "nema-je", 2), { ids: [], truncated: 0 });
});

test("a fan bigger than the cap keeps 60 ids with the root and reports the truncation", () => {
  const leaves = Array.from({ length: 70 }, (_, at) => topic(`t${at}`, 1));
  const fan = buildIndex([topic("root", 1), ...leaves], leaves.map((leaf) => [leaf.id, "root", "hard"]));
  const result = expand(fan, "root", 1);
  assert.equal(result.ids.length, 60);
  assert.equal(result.truncated, 11, "70 leaves and the root, 60 kept");
  assert.ok(result.ids.includes("root"), "the root is always kept");
  assert.equal(result.ids.at(-1), "t58", "the first leaves in learning order fill the cap");
  assert.equal(result.ids.includes("t59"), false);
  assert.deepEqual(result.ids, fan.learningOrder(result.ids));
});

test("depthAddsNothing spots a neighbourhood that cannot grow", () => {
  assert.equal(depthAddsNothing(graph, "e", 1), false, "depth 1 is the guard");
  assert.equal(depthAddsNothing(graph, "e", 2), true, "e has only a soft edge; hard depth 2 adds nothing");
  assert.equal(depthAddsNothing(graph, "e", 2, { soft: true }), false, "soft edges reach d");
  assert.equal(depthAddsNothing(graph, "z", 2), false, "x appears at depth 2");
  assert.equal(depthAddsNothing(graph, "z", 3), false, "x already joins over depth 1");
});

// ----- the chain to a root -------------------------------------------------------------------

test("chainToRoot follows the deepest hard path", () => {
  assert.deepEqual(chainToRoot(graph, "z"), ["x", "y", "z"]);
  assert.deepEqual(chainToRoot(graph, "d"), ["a", "b", "d"], "b and c tie; the earlier one in learning order wins");
  assert.deepEqual(chainToRoot(graph, "y"), ["x", "y"]);
});

test("a root is its own chain, a soft-only parent is not followed, and unknown gives nothing", () => {
  assert.deepEqual(chainToRoot(graph, "a"), ["a"]);
  assert.deepEqual(chainToRoot(graph, "x"), ["x"]);
  assert.deepEqual(chainToRoot(graph, "e"), ["e"], "e's parent d is a soft edge");
  assert.deepEqual(chainToRoot(graph, "nema-je"), []);
});

// ----- the arrow keys ------------------------------------------------------------------------

const NODES = [
  { id: "a", x: 0, y: 0, w: 10, h: 10 },
  { id: "b", x: 100, y: 0, w: 10, h: 10 },
  { id: "c", x: 0, y: 100, w: 10, h: 10 },
  { id: "d", x: 100, y: 100, w: 10, h: 10 },
];

test("neighbourInDirection picks the node ahead along the arrow", () => {
  assert.equal(neighbourInDirection(NODES, "a", 1, 0), "b");
  assert.equal(neighbourInDirection(NODES, "a", 0, 1), "c");
  assert.equal(neighbourInDirection(NODES, "a", 1, 1), "d", "only the diagonal node is down-right");
  assert.equal(neighbourInDirection(NODES, "d", -1, 0), "c", "c is straight to the left; b is straight above");
  assert.equal(neighbourInDirection(NODES, "b", -1, 0), "a", "a is the nearest to the left");
  assert.equal(neighbourInDirection(NODES, "a", -1, 0), null, "nothing lies to the left of a");
  assert.equal(neighbourInDirection(NODES, "a", 0, -1), null, "nothing lies above a");
  assert.equal(neighbourInDirection(NODES, "nema-je", 1, 0), null);
});

// ----- the camera ----------------------------------------------------------------------------

const BOUNDS = { width: 800, height: 600 };
const CAMERA = { x: 100, y: 100, w: 400, h: 300 };

test("fitCamera is the whole drawing area", () => {
  assert.deepEqual(fitCamera(800, 600), { x: 0, y: 0, w: 800, h: 600 });
});

test("zoomAt keeps the anchor under the pointer and stays inside the zoom range", () => {
  const anchor = { x: 300, y: 250 };
  const zoomed = zoomAt(CAMERA, 2, anchor, BOUNDS);
  assert.deepEqual(zoomed, { x: 200, y: 175, w: 200, h: 150 });
  assert.equal((anchor.x - zoomed.x) / zoomed.w, (anchor.x - CAMERA.x) / CAMERA.w, "same fraction from the left");
  assert.equal((anchor.y - zoomed.y) / zoomed.h, (anchor.y - CAMERA.y) / CAMERA.h, "same fraction from the top");
  assert.equal(zoomAt(CAMERA, 100, anchor, BOUNDS).w, BOUNDS.width / 4, "no closer than a quarter of the width");
  assert.equal(zoomAt(CAMERA, 0.1, anchor, BOUNDS).w, BOUNDS.width, "no further than the whole width");
  assert.equal(zoomAt(CAMERA, 0.1, anchor, BOUNDS).h, BOUNDS.height, "the height follows the bounds aspect");
});

test("clampCamera restores the aspect and keeps the window near the drawing", () => {
  assert.deepEqual(clampCamera({ x: 1000, y: -1000, w: 400, h: 999 }, BOUNDS), { x: 440, y: -40, w: 400, h: 300 });
  assert.deepEqual(clampCamera({ x: 0, y: 0, w: 10, h: 10 }, BOUNDS), { x: 0, y: 0, w: 200, h: 150 }, "a quarter of the width at least");
  assert.deepEqual(clampCamera({ x: 0, y: 0, w: 10000, h: 1 }, BOUNDS), { x: 0, y: 0, w: 800, h: 600 }, "the whole drawing at most");
});

test("panCamera moves by screen pixels scaled to the map, then clamps", () => {
  assert.deepEqual(panCamera(CAMERA, 10, -20, 800, BOUNDS), { x: 95, y: 110, w: 400, h: 300 }, "half a map unit per pixel");
  assert.deepEqual(panCamera(CAMERA, -1000, 1000, 800, BOUNDS), { x: 440, y: -40, w: 400, h: 300 }, "a long drag stops at the edge");
});

test("centerCamera puts the point in the middle, within the clamp", () => {
  assert.deepEqual(centerCamera(CAMERA, { x: 400, y: 300 }, BOUNDS), { x: 200, y: 150, w: 400, h: 300 });
  assert.deepEqual(centerCamera(CAMERA, { x: 0, y: 0 }, BOUNDS), { x: -40, y: -40, w: 400, h: 300 });
  assert.deepEqual(centerCamera(CAMERA, { x: 800, y: 600 }, BOUNDS), { x: 440, y: 340, w: 400, h: 300 });
});

// ----- purity --------------------------------------------------------------------------------

test("nothing the caller passes in is changed", () => {
  const topics = structuredClone(TOPICS);
  const edges = structuredClone(EDGES);
  const nodes = structuredClone(NODES);
  const camera = { ...CAMERA };
  const index = buildIndex(topics, edges);
  expand(index, "a", Infinity, { soft: true });
  chainToRoot(index, "z");
  neighbourInDirection(nodes, "a", 1, 1);
  const zoomed = zoomAt(camera, 2, { x: 300, y: 250 }, BOUNDS);
  panCamera(camera, 10, -20, 800, BOUNDS);
  centerCamera(camera, { x: 400, y: 300 }, BOUNDS);
  clampCamera(camera, BOUNDS);
  assert.deepEqual({ topics, edges }, { topics: TOPICS, edges: EDGES }, "the graph data is untouched");
  assert.deepEqual(nodes, NODES, "the layout is untouched");
  assert.deepEqual(camera, CAMERA, "the camera is untouched");
  assert.notEqual(zoomed, camera, "every camera step returns a new object");
});