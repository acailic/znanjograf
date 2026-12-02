// Tests for site/js/unlock.js: readiness follows hard edges only, the diff celebrates only
// what genuinely opened, and both shapes of stored verdicts are read the same way.

import test from "node:test";
import assert from "node:assert/strict";

import { buildIndex } from "../../site/js/engine/graph.js";
import { lockedPrereqs, newlyUnlocked, readyIds, readyToTry } from "../../site/js/unlock.js";

const topic = (id, grade) => ({ id, grade, name: `Tema ${id}`, unit: "Jedinica", area: "numbers", kind: "concept" });
const graph = buildIndex(
  [topic("a", 1), topic("b", 1), topic("c", 2), topic("d", 2), topic("e", 3)],
  [["b", "a", "hard"], ["c", "b", "soft"], ["d", "a", "hard"], ["e", "d", "hard"], ["e", "c", "soft"]],
);
// Learning order: a, b, c, d, e. Hard chain a -> b and a -> d -> e; c hangs on a soft edge.

test("roots are ready on an empty map, and a soft edge never blocks", () => {
  assert.deepEqual([...readyIds(graph, {})], ["a", "c"]);
  assert.deepEqual([...readyIds(graph, null)], ["a", "c"]);
  assert.deepEqual(readyToTry(graph, {}), ["a", "c"], "in learning order");
  assert.ok(readyIds(graph, { b: "weak" }).has("c"), "a weak soft prerequisite is still a hint, not a lock");
});

test("a hard prerequisite opens only when mastered", () => {
  for (const status of ["inferred", "weak", "shaky", "untested"]) {
    const ready = readyIds(graph, { a: status });
    assert.ok(!ready.has("b") && !ready.has("d"), `${status} does not satisfy a hard edge`);
  }
  const ready = readyIds(graph, { a: "mastered" });
  assert.deepEqual([...ready], ["a", "b", "c", "d"]);
  assert.ok(!ready.has("e"), "e still waits for d");
  assert.ok(readyIds(graph, { a: "mastered", d: "mastered" }).has("e"));
});

test("the stored record shape reads the same as the plain verdict", () => {
  const plain = readyIds(graph, { a: "mastered" });
  const stored = readyIds(graph, { a: { status: "mastered", at: 1 } });
  assert.deepEqual([...stored], [...plain]);
});

test("the diff names only what the new verdicts opened", () => {
  assert.deepEqual(newlyUnlocked(graph, {}, { a: "mastered" }), ["b", "d"]);
  assert.deepEqual(newlyUnlocked(graph, { a: "mastered" }, { a: "mastered" }), [], "nothing new on a replay");
  assert.deepEqual(newlyUnlocked(graph, {}, {}), []);
});

test("a topic judged this run is not a new bridge to try", () => {
  assert.deepEqual(newlyUnlocked(graph, {}, { a: "mastered", b: "shaky" }), ["d"]);
  assert.deepEqual(newlyUnlocked(graph, {}, { a: "mastered", b: "weak", d: "mastered" }), ["e"], "d is judged, but its bridge to e still opened");
});

test("a demotion never celebrates", () => {
  assert.deepEqual(newlyUnlocked(graph, { a: "mastered" }, { a: "weak" }), []);
  assert.deepEqual(newlyUnlocked(graph, { a: "mastered", d: "mastered" }, { a: "mastered", d: "shaky" }), []);
});

test("lockedPrereqs lists only the unmet hard edges", () => {
  assert.deepEqual(lockedPrereqs(graph, { a: "mastered" }, "e"), [{ id: "d", strength: "hard" }]);
  assert.deepEqual(lockedPrereqs(graph, { a: "mastered", d: "mastered" }, "e"), [], "the soft edge to c is never listed");
  assert.deepEqual(lockedPrereqs(graph, {}, "c"), [], "a topic with only soft edges has no locks");
});

test("readyToTry keeps the untested and the inferred, in learning order", () => {
  assert.deepEqual(readyToTry(graph, { a: "mastered", b: "inferred", d: "shaky" }), ["b", "c"]);
  assert.deepEqual(readyToTry(graph, { a: "mastered", b: "mastered", c: "mastered", d: "mastered", e: "mastered" }), []);
});
