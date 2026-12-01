// Tests for the pure parts of site/js/ui/motion.js: the eased step arithmetic and the still
// fallbacks. Node has no matchMedia or requestAnimationFrame, which is exactly the no-animation
// path the module must survive.

import test from "node:test";
import assert from "node:assert/strict";

import { countUp, prefersStill, reveal, steps } from "../../site/js/ui/motion.js";

test("steps ends exactly on the target", () => {
  assert.equal(steps(0, 10, 0), 0);
  assert.equal(steps(0, 10, 1), 10);
  assert.equal(steps(0, 10, 2), 10, "progress past one is clamped");
  assert.equal(steps(0, 10, -1), 0, "progress below zero is clamped");
  assert.equal(steps(5, 5, 0.4), 5);
  assert.equal(steps(0, 10, Number.NaN), 0);
});

test("steps is monotonic and front-loaded", () => {
  let last = -1;
  for (let t = 0; t <= 1; t += 0.05) {
    const value = steps(0, 100, t);
    assert.ok(value >= last, String(t));
    last = value;
  }
  assert.equal(last, 100);
  assert.ok(steps(0, 100, 0.5) > 50, "ease-out puts more than half the count in half the time");
});

test("without a media query the reader is not treated as still", () => {
  assert.equal(typeof prefersStill(), "boolean");
  assert.equal(prefersStill(), false);
});

test("countUp without animation writes the final number once", () => {
  const element = { textContent: "" };
  countUp(element, 932);
  assert.equal(element.textContent, "932");
  countUp(element, Number.NaN);
  assert.equal(element.textContent, "0");
});

test("reveal without a DOM or a root does nothing and never throws", () => {
  assert.doesNotThrow(() => reveal(null));
  assert.doesNotThrow(() => reveal({}));
});