// tests/node/a11y.test.js - what the accessibility audit of 30 November 2026
// found and fixed, kept in place: the progress bar of a diagnosis is named, the
// graph of a topic's surroundings is one landmark, the review sheet keeps the
// order of its heading levels, their size, and its heading while it loads, the
// skip link is hidden by its own height, and the legends of the map are groups.
// The two page modules start the page as soon as they are imported, so their
// markup is read from the source. Nothing here depends on the order of
// attributes, on where a line breaks, or on the order of style declarations.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { progressMarkup } from "../../site/js/ui/progress.js";

const read = (relative) => readFileSync(new URL(`../../${relative}`, import.meta.url), "utf8");
const page = (name) => read(`site/js/pages/${name}`);

/** The opening tag of the first element whose class list holds the class, whatever its other attributes. */
const tagWithClass = (markup, className) => {
  const found = markup.match(new RegExp(`<[^>]+(?<=[\\s"'])${className}(?=[\\s"'])[^>]*>`));
  assert.ok(found, `no opening tag carries the class ${className}`);
  return found[0];
};

/** Whether the attributes of an opening tag hold the class or the data attribute, as a whole word (the last one
 *  is not followed by anything). */
const has = (attributes, name) => new RegExp(`(?<=[\\s"'])${name}(?=[\\s"']|$)`).test(attributes);

test("the progress bar of a diagnosis carries its own name", () => {
  const html = progressMarkup({ asked: 3, done: 1, total: 15 });
  const bar = tagWithClass(html, "zg-progress-track");
  assert.match(bar, /role="progressbar"/);
  assert.match(bar, /aria-label="Proverene teme"/);
  assert.match(bar, /aria-valuemin="0"/);
  assert.match(bar, /aria-valuemax="15"/);
  assert.match(bar, /aria-valuenow="1"/);
  assert.match(bar, /aria-valuetext="Teme: 1 od 15"/);
  const group = tagWithClass(html, "zg-progress");
  assert.match(group, /role="group"/);
  assert.match(group, /aria-label="Napredak dijagnostike"/);
});

test("the graph of a topic's surroundings is one landmark", () => {
  const source = page("map.js");
  const section = tagWithClass(source, "zg-detail-graph");
  assert.doesNotMatch(section, /aria-(label|labelledby)/, "the section around the graph is a second landmark");
  const named = source.match(/aria-label="\$\{esc\(t\("map\.detail\.graph\.title"\)\)\}"/g) || [];
  assert.equal(named.length, 1, "the name of the graph is given more than once");
  const box = tagWithClass(source, "zg-graph-box");
  assert.match(box, /role="region"/);
  assert.match(box, /aria-label="\$\{esc\(t\("map\.detail\.graph\.title"\)\)\}"/);
  assert.match(box, /tabindex="0"/);
});

test("the atlas sidebar is one named region with a focusable heading", () => {
  const source = page("karta.js");
  const section = tagWithClass(source, "zg-map-detail");
  assert.match(section, /aria-labelledby="zg-detail-title"/, "the sidebar has no name of its own");
  const detail = read("site/js/ui/topic-detail.js");
  assert.match(detail, /id="zg-detail-title" data-zg-focus tabindex="-1"/, "the heading the region is named by is not focusable");
});

test("the review sheet keeps the order of its heading levels", () => {
  const source = page("review.js");
  assert.doesNotMatch(source, /<h[4-6][\s>]/, "a heading below the third level is back");
  const blocks = [];  // the attributes of the third-level heading each block of the sheet begins with
  for (const found of source.matchAll(/<section([^>]*)>\s*<h3([^>]*)>/g)) {
    if (has(found[1], "zg-sheet-block")) blocks.push(found[2]);
  }
  const labelled = blocks.filter((attributes) => has(attributes, "zg-label")).length;
  const sections = [...source.matchAll(/<section([^>]*)>/g)].filter((found) => has(found[1], "zg-sheet-block")).length;
  assert.equal(blocks.length - labelled, 4);
  assert.equal(labelled, 1);
  assert.equal(sections, 5);
  const subtitles = [...source.matchAll(/<h2([^>]*)>/g)].filter((found) => has(found[1], "zg-subtitle"));
  assert.ok(subtitles.some((found) => /(?<=[\s"'])id="zg-sheet-topic-/.test(found[1])), "the subtitle of a topic has no anchor of its own");
});

test("the review sheet keeps its heading while the sheet loads", () => {
  const source = page("review.js");
  const headings = [...source.matchAll(/<h1([^>]*)>([^<]*)<\/h1>/g)].filter((found) => has(found[1], "zg-title"));
  const loaded = headings.filter((found) => has(found[1], "data-zg-focus")).map((found) => found[2]);
  assert.ok(loaded.includes('${esc(t("review.title", { n: sheet.grade }))}'), "the loaded sheet has no heading of its own");
  const loading = headings.filter((found) => !has(found[1], "data-zg-focus"));
  assert.equal(loading.length, 1, "the heading of the grade being loaded is not the only title without the focus");
  for (const found of loading) {
    assert.equal(found[2], '${esc(t("review.title", { n: grade }))}');
    const status = source.slice(found.index + found[0].length).match(/^\s*<div([^>]*)><\/div>/);
    assert.ok(status && has(status[1], "data-zg-sheet-loading"), "the heading of the grade being loaded does not stand above the status");
  }
  assert.match(source, /renderLoading\(main\.querySelector\("\[data-zg-sheet-loading\]"\)\)/);
  // A third-level heading is larger than a fourth one in a browser; one rule gives the four that were
  // fourth-level the size and the weight they had.
  const rule = read("site/css/zg.css").match(/\.zg-sheet-block > h3:not\(\.zg-label\)\s*\{([^}]*)\}/);
  assert.ok(rule, "no rule holds the size of the headings that were fourth-level");
  assert.match(rule[1], /font-size: 1em;/);
  assert.match(rule[1], /font-weight: 700;/);
});

test("the skip link is hidden by its own height, not by a fixed number of pixels", () => {
  const css = read("site/css/zg.css");
  const hidden = css.match(/\.zg-skip\s*\{([^}]*)\}/);
  assert.ok(hidden, "no rule hides the skip link");
  const moved = hidden[1].match(/transform:\s*translateY\(calc\(-100% - ([\d.]+)rem\)\);/);
  assert.ok(moved, "the link is not moved up by its own height and a little more");
  assert.doesNotMatch(hidden[1], /top:\s*-\d/, "the link is pushed up by a number of pixels, which text twice the size can outrun");
  // However tall the link grows, its bottom edge stays above the page only if it is moved up by at least its distance from the top.
  const placed = hidden[1].match(/top:\s*([\d.]+)rem;/);
  assert.ok(placed, "the place of the link is not given in rem");
  assert.ok(Number(moved[1]) >= Number(placed[1]), "the link is not moved up by at least its distance from the top of the page");
  const shown = css.match(/\.zg-skip:focus\s*\{([^}]*)\}/);
  assert.ok(shown, "no rule shows the skip link once it has the focus");
  assert.match(shown[1], /transform:\s*none;/);
});

test("the legends of the map are groups, so that they may carry a name", () => {
  // The legends live in their own module since the evening of 30 November 2026.
  const legends = (read("site/js/ui/mastery.js").match(/<div[^>]*>/g) || []).filter((tag) => /(?<=[\s"'])zg-legend(?=[\s"'])/.test(tag));
  assert.equal(legends.length, 2, "the map has two legends: of the verdicts and of the progress of a grade");
  for (const tag of legends) {
    assert.match(tag, /role="group"/, "a plain div may not carry aria-label");
    assert.match(tag, /aria-label="\$\{esc\(t\("map\.(legend|progress)\.title"\)\)\}"/);
  }
});
