// site/js/ui/badge.js - the pill badge and the metric card shared by the landing page and the
// dashboard (site/index.html, site/graf/). Pure markup, no DOM: the caller passes text that has
// already gone through t(), and every value is escaped here.

import { esc } from "../common.js";

const TONES = new Set(["neutral", "accent", "ok", "warn", "bad"]);

/** A pill: text in a tinted capsule. `tone` falls back to "neutral" for anything unknown. */
export function badge(text, options = {}) {
  const tone = TONES.has(options.tone) ? options.tone : "neutral";
  return `<span class="zg-pill zg-pill--${tone}">${esc(text)}</span>`;
}

/** A big number over a small caption. The value is text so counts and labels share one shape. */
export function metric(value, label, options = {}) {
  const tone = TONES.has(options.tone) ? ` zg-metric--${options.tone}` : "";
  return `<div class="zg-metric${tone}">
    <span class="zg-metric-value">${esc(value)}</span>
    <span class="zg-metric-label">${esc(label)}</span>
  </div>`;
}