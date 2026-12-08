// tests/node/a11y.test.js - what the accessibility audit of 30 November 2026
// found and fixed, kept in place: the progress bar of a diagnosis is named, the
// graph of a topic's surroundings is one landmark, the review sheet keeps the
// order of its heading levels, their size, and its heading while it loads, the
// skip link is hidden by its own height, the legends of the map are groups, and
// a mastery state on the map carries a mark of its own beyond colour.
// The two page modules start the page as soon as they are imported, so their
// markup is read from the source. Nothing here depends on the order of
// attributes, on where a line breaks, or on the order of style declarations.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { feedbackPanelMarkup, wireFeedback } from "../../site/js/ui/feedback.js";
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

test("the feedback form names every control and takes the focus when it opens", () => {
  const panel = feedbackPanelMarkup();
  // The two radio groups are named by their legends, the comment and the checkbox
  // by their labels, and every radio by the label that wraps it.
  const legends = [...panel.matchAll(/<legend>([^<]*)<\/legend>/g)].map((found) => found[1]);
  assert.deepEqual(legends.map((text) => text.length > 0), [true, true], "both groups have a name");
  assert.match(panel, /<label for="zg-feedback-comment">/, "the comment field is labelled");
  assert.match(panel, /id="zg-feedback-comment"/, "the label names the field that is there");
  const boxes = [...panel.matchAll(/<label class="zg-radio"><input type="(radio|checkbox)"[^>]*>/g)].map((found) => found[1]);
  assert.equal(boxes.filter((type) => type === "radio").length, 6, "every radio is wrapped in its label");
  assert.equal(boxes.filter((type) => type === "checkbox").length, 1, "so is the answer-log checkbox");
  // The closed panel is one section with a name, and opening it moves the focus
  // into its own heading, which the page keeps focusable.
  const section = tagWithClass(panel, "zg-feedback-panel");
  assert.match(section, /aria-labelledby="zg-feedback-title"/);
  assert.match(section, /hidden/);
  assert.match(panel, /<h2 class="zg-subtitle" id="zg-feedback-title" data-zg-focus tabindex="-1">/);
  const wiring = String(wireFeedback);
  assert.match(wiring, /focusHeading\(panel\)/, "opening the form moves the focus to its heading");
  assert.match(wiring, /open\.focus\(\)/, "closing it gives the focus back to the button");
  assert.match(wiring, /input\[name=zg-feedback-role\]"\)\)\?\.focus\(\)/, "an incomplete form focuses the answer it waits for");
  assert.match(wiring, /feedback\.form\.failed/, "a submit that opens nothing says so in the status note");
  assert.match(wiring, /event\.submitter/, "the button that was pressed names the channel the link is built for");
});

test("the exam preparation page names its areas, its plan days and its own state", () => {
  const source = page("zavrsni.js");
  // One h1 per screen, and it is the one the page moves the focus to.
  const headings = [...source.matchAll(/<h1([^>]*)>/g)].filter((found) => has(found[1], "zg-title"));
  assert.equal(headings.length, 1, "the page draws one h1");
  assert.ok(has(headings[0][1], "data-zg-focus"), "the h1 does not take the focus");
  assert.doesNotMatch(source, /<h[4-6][\s>]/, "a heading below the third level is back");

  // Every area card is a section named by its own subtitle, and so is every plan day.
  const area = tagWithClass(source, "zg-card zg-stack");
  assert.match(area, /aria-labelledby="\$\{id\}"/);
  assert.match(source, /id="\$\{id\}"/, "the subtitle of an area has no anchor of its own");
  const day = tagWithClass(source, "zg-card zg-plan-day");
  assert.match(day, /aria-labelledby="zg-zavrsni-retest"/);
  assert.match(source, /id="zg-zavrsni-retest"/);
  assert.match(source, /aria-labelledby="zg-zavrsni-day-\$\{day\.index\}"/, "a plan day has no name of its own");

  // The per-area progress is a status, so a reader hears it change.
  assert.match(source, /<p role="status">/);

  // How often a topic was on the real tests is a text badge next to its name, never a
  // colour-only mark: the pill carries its sentence through strings.js.
  assert.match(source, /zavrsni\.topic\.examTimes\.one/);
  assert.match(source, /zavrsni\.topic\.examTimes\.many/);
  assert.match(source, /esc\(t\(examTimesKey\(weight\.count\), \{ n: weight\.count, years: formatYears\(weight\.years\) \}\)\)/);
  const status = tagWithClass(source, "zg-hint");
  assert.doesNotMatch(status, /role="status"/, "the loading hint is not the live region");
});

// The properties that survive when a browser or a reader takes the colours away: with strong contrast on,
// the fill of a swatch or a node is replaced, but the style and the width of its border and its shape stay.
const NON_COLOUR = ["border-style", "border-width", "border-radius", "stroke-dasharray", "stroke-width", "rx", "ry", "transform"];

/** Every rule of the sheet as its selector and its declarations, whatever the selector names; comments are gone. */
const rulesOf = (css) => [...css.replace(/\/\*[\s\S]*?\*\//g, " ").matchAll(/([^{}]+)\{([^{}]+)\}/g)].map((found) => {
  const declarations = {};
  for (const piece of found[2].split(";")) {
    const at = piece.indexOf(":");
    if (at > 0) declarations[piece.slice(0, at).trim().toLowerCase()] = piece.slice(at + 1).trim().toLowerCase();
  }
  return { selector: found[1].replace(/\s+/g, " "), declarations };
});

/** Whether the selector names the class as its own (so zg-swatch--mastered does not answer for ...-mastered-more). */
const carriesClass = (selector, className) => new RegExp(`\\.${className}(?![\\w-])`).test(selector);

/** The state's own declarations that do not speak of colour. */
const shapeOf = (rules, className) => {
  const shape = {};
  for (const rule of rules.filter((rule) => carriesClass(rule.selector, className))) {
    for (const [property, value] of Object.entries(rule.declarations)) {
      if (NON_COLOUR.includes(property)) shape[property] = value;
    }
  }
  return shape;
};

/** Every unordered pair of the list. */
const pairs = (list) => list.flatMap((one, at) => list.slice(at + 1).map((other) => [one, other]));

test("a mastery state keeps a mark of its own when colour is taken away", () => {
  const css = rulesOf(read("site/css/zg.css"));
  const view = read("site/js/graph-view.js");
  const verdicts = (view.match(/const VERDICTS = \[([^\]]*)\]/) || [])[1]?.match(/\w+/g) || [];
  assert.ok(verdicts.includes("mastered") && verdicts.includes("untested"), "the drawing does not name its states");

  // The legend swatches (and the dots before topic names, which share their rules) each carry a shape of their own.
  const swatchShape = {};
  for (const verdict of verdicts) swatchShape[verdict] = shapeOf(css, `zg-swatch--${verdict}`);
  for (const [one, other] of pairs(verdicts)) {
    assert.notDeepEqual(swatchShape[one], swatchShape[other], `the swatches of ${one} and ${other} differ only in colour`);
  }
  for (const verdict of verdicts.filter((verdict) => verdict !== "untested")) {
    assert.ok(Object.keys(swatchShape[verdict]).length > 0, `the swatch of ${verdict} has no mark beyond colour`);
  }

  // The nodes of the drawing: their corners come from the drawing itself, the rest of the shape from the sheet.
  const corners = view.match(/const CORNER = \{([^}]*)\}/);
  assert.ok(corners, "the drawing does not say which corner each state's node has");
  const cornerOf = { untested: 8 };
  for (const [, verdict, value] of corners[1].matchAll(/(\w+):\s*(\d+)/g)) cornerOf[verdict] = Number(value);
  assert.match(view, /rx="\$\{CORNER\[verdict\] \?\? (\d+)\}"/, "the corner of a node does not come from its state");
  const nodeShape = {};
  for (const verdict of verdicts) {
    nodeShape[verdict] = { ...shapeOf(css, `zg-node--${verdict}`), corner: String(cornerOf[verdict] ?? 8) };
  }
  for (const [one, other] of pairs(verdicts)) {
    assert.notDeepEqual(nodeShape[one], nodeShape[other], `the nodes of ${one} and ${other} differ only in colour`);
  }

  // The two drawings agree: what a state looks like in the legend is what it looks like on the map.
  for (const verdict of ["shaky", "inferred"]) {
    assert.equal(Number.parseInt(swatchShape[verdict]["border-radius"], 10), cornerOf[verdict], `the corner of ${verdict} is not the same in the legend and on the map`);
  }
  assert.ok(swatchShape.mastered["border-width"] && nodeShape.mastered["stroke-width"], "mastered is not the thick one in both drawings");
  assert.ok(swatchShape.weak["border-style"] && nodeShape.weak["stroke-dasharray"], "weak is not the dotted one in both drawings");
  assert.equal(swatchShape.inferred["border-style"], "dashed", "inferred does not keep its broken edge in the legend");
  assert.ok(nodeShape.inferred["stroke-dasharray"], "inferred does not keep its broken edge on the map");
});
