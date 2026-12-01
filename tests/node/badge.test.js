// Tests for the shared pill and metric markup (site/js/ui/badge.js): escaping, the tone
// fallthrough, and the value/label split the landing page and the dashboard both rely on.

import test from "node:test";
import assert from "node:assert/strict";

import { badge, metric } from "../../site/js/ui/badge.js";

test("badge escapes its text and defaults to a neutral tone", () => {
  assert.equal(badge("<b>2</b>"), '<span class="zg-pill zg-pill--neutral">&lt;b&gt;2&lt;/b&gt;</span>');
  assert.match(badge("x", { tone: "accent" }), /zg-pill--accent/);
  assert.match(badge("x", { tone: "ok" }), /zg-pill--ok/);
});

test("a tone that is not ours falls through to neutral", () => {
  for (const tone of ["constructor", "__proto__", "", "ACCENT"]) {
    assert.match(badge("x", { tone }), /zg-pill--neutral/, tone);
  }
  assert.match(metric("1", "2", { tone: "__proto__" }), /class="zg-metric"/);
});

test("metric keeps the value and the label apart and escapes both", () => {
  const html = metric(233, "<teme>");
  assert.match(html, /class="zg-metric-value">233</);
  assert.match(html, /class="zg-metric-label">&lt;teme&gt;</);
  assert.doesNotMatch(html, /zg-metric--/);
  assert.match(metric(1, "2", { tone: "bad" }), /zg-metric zg-metric--bad/);
});