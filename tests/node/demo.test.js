// tests/node/demo.test.js - the demo deep-link (demo=1) is a view, not a session: it
// may write nothing to storage, it must not touch the pupil's own session, and its
// result points the visitor to a real check instead of the notebook. The page module
// starts the page as soon as it is imported, so its markup is read from the source.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (relative) => readFileSync(new URL(`../../${relative}`, import.meta.url), "utf8");
const page = (name) => read(`site/js/pages/${name}`);

test("a demo answer reaches no storage key", () => {
  const source = page("diagnose.js");
  const guard = source.indexOf("if (!session.demo) {");
  assert.ok(guard !== -1, "the demo guard around the answer writes is gone");
  const block = source.slice(guard, source.indexOf("\n  }", guard));
  for (const call of ["pushHistory", "saveActivity", "saveNotebook"]) {
    assert.ok(block.includes(call), `${call} is no longer guarded by session.demo`);
  }
});

test("a demo run is never saved", () => {
  const source = page("diagnose.js");
  assert.match(source, /if \(!persistable\(run\)\) return;/, "save() no longer skips demo runs");
  assert.match(source, /const demo = !persistable\(session\);/, "the result no longer reads the demo flag");
  assert.match(source, /if \(!shared && !demo\) saveMastery/, "a demo result would write verdicts");
});

test("the demo starts from the fragment and survives storage events", () => {
  const source = page("diagnose.js");
  assert.match(source, /run\?\.demo && params\.demo && !params\.result && sameScope\(run\.scope, scopeFromHash\(params\)\)/);
  assert.match(source, /params\.demo && wanted\) return await start\(wanted, null, \{ demo: true \}\)/);
});

test("the demo banner stands on the question screen and at the pause", () => {
  const source = page("diagnose.js");
  const banners = source.match(/session\.demo \? note\("diag\.demo\.banner", "ok"\) : ""/g) || [];
  assert.equal(banners.length, 2);
});

test("the demo result offers a real check and repeating, not the notebook", () => {
  const source = page("diagnose.js");
  assert.match(source, /diag\.demo\.result\.title/);
  assert.match(source, /data-zg-demo-again/);
  assert.match(source, /href="\$\{esc\(selfHref\(\{\}\)\)\}">\$\{esc\(t\("diag\.demo\.cta"\)\)\}/);
});

test("starting the demo again never clears the stored session", () => {
  const source = page("diagnose.js");
  const start = source.indexOf("[data-zg-demo-again]");
  assert.ok(start !== -1, "the demo-again button is gone");
  const handler = source.slice(start, source.indexOf("restart);"));
  assert.doesNotMatch(handler, /restart\(\)/, "a demo again must not call restart(), which clears the session");
  assert.match(handler, /replaceHash\(\{ \.\.\.scopeParams\(scope\), demo: true \}\)/);
});

test("the home demo link opens the demo", () => {
  const source = page("home.js");
  assert.match(source, /hrefTo\("dijagnostika\/", \{ topic: demo\.id, demo: true \}\)/);
});

test("every diag.demo key exists in strings.js", () => {
  const strings = read("site/js/strings.js");
  for (const key of ["diag.demo.banner", "diag.demo.result.title", "diag.demo.result.text", "diag.demo.cta", "diag.demo.again"]) {
    assert.match(strings, new RegExp(`"${key.replace(/\./g, "\\.")}":`), `${key} is missing`);
  }
});