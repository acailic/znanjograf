// site/js/pages/map.js - the map of knowledge: every topic, grouped by grade and unit,
// with a search and filters; the graph around the selected topic; and what that topic
// is about, what it asks of the pupil, what comes before it and what is built on it.

import { esc, formatHash, go, hrefTo, initCommon, parseHash, renderError, renderLoading, replaceHash, searchKey, t, withScript } from "../common.js";
import { findOutcome, loadGrade, loadIndex, loadOutcomes, resolveAlias, topicOfQuestion } from "../data.js";
import { buildIndex } from "../engine/graph.js";
import { centerCamera, chainToRoot, depthAddsNothing, expand, fitCamera, neighbourInDirection, panCamera, zoomAt } from "../explore.js";
import { mount as mountGraph } from "../graph-view.js";
import { layout } from "../layout.js";
import { KEYS } from "../storage.js";
import { lockedPrereqs, readyIds } from "../unlock.js";
import { displayAnswer, renderMath, renderPrompt } from "../ui/question.js";
import { outcomeItemMarkup } from "../ui/result.js";
import { dotMarkup, legendMarkup, progressMarkup, verdictsOf } from "../ui/mastery.js";

const GRAPH_LIMIT = 60; // above this many topics around the selection only a list is shown
const ISSUES_URL = "https://github.com/acailic/znanjograf/issues/new?title=";
const DOT = " \u00b7 "; // a spaced middle dot, written as an escape to keep this file ASCII

const AREA_KEYS = { numbers: "area.numbers", geometry: "area.geometry", data: "area.data" };
const STRENGTH_KEYS = { hard: "strength.hard", soft: "strength.soft" };
const MATCH_KEYS = { exact: "match.exact", partial: "match.partial" };
const LEVEL_KEYS = { basic: "review.level.basic", standard: "review.level.standard" };
const CHECK_KEYS = { verify: "map.detail.checks.verify", "blind-solve": "map.detail.checks.blind", classify: "map.detail.checks.classify", cueing: "map.detail.checks.cueing" };

let main = null;
let script = "lat";
let index = null; // the data index
let graph = null; // what buildIndex makes of it
let byId = new Map(); // topic id -> record of the data index
let params = {}; // what the fragment says now
let query = ""; // what the search box holds
let opened = new Map(); // groups of the list the reader opened or closed by hand
let ticket = 0; // guards the parts of the panel that arrive later
let mastery = {}; // topic id -> the last verdict stored in this browser
let ready = new Set(); // topics whose every hard prerequisite is mastered
const sparked = new Set(); // mastered nodes that already pulsed once on this page
let edgeReasons = {}; // "topic>requires" -> why the dependent topic needs the prerequisite
let passedEdges = null; // the edges the ledger holds a current review for; null when the data has no ledger

/** Why `topic` needs `requires`; "" when the data says nothing. */
const reasonOf = (topic, requires) => typeof edgeReasons[`${topic}>${requires}`] === "string" ? edgeReasons[`${topic}>${requires}`] : "";

// ----- boot ----------------------------------------------------------------------------------

async function boot() {
  const context = initCommon();
  if (!context) return;
  main = document.getElementById("zg-main") || document.body;
  script = context.script;
  renderLoading(main);
  try {
    index = await loadIndex(script);
    graph = buildIndex(index.topics, index.edges, index.aliases);
    byId = new Map((index.topics || []).map((topic) => [topic.id, topic]));
    edgeReasons = index.edgeReasons && typeof index.edgeReasons === "object" ? index.edgeReasons : {};
    passedEdges = Array.isArray(index.passedEdges) ? new Set(index.passedEdges) : null;
  } catch (error) {
    renderError(main, error);
    return;
  }
  window.addEventListener("hashchange", () => render(true));
  // A diagnosis in another tab (or a cleared history) changes the colours of the map.
  window.addEventListener("zg:cleared", () => { sparked.clear(); render(); });
  window.addEventListener("storage", (event) => {
    if (event.key === null || event.key === KEYS.mastery || event.key === KEYS.notebook) render();
  });
  render(false);
}

// ----- reading the data -----------------------------------------------------------------------

function gradesOf() {
  return [...new Set((index.topics || []).map((topic) => topic.grade))].filter(Number.isInteger).sort((a, b) => a - b);
}

function areasOf() {
  const declared = Array.isArray(index.areas) ? index.areas : [];
  return declared.length > 0 ? declared : [...new Set((index.topics || []).map((topic) => topic.area))].filter(Boolean);
}

const searching = () => query.trim() !== "";
const filtering = () => searching() || params.grade !== undefined || !!params.area;

function filtered() {
  const tokens = searchKey(query).split(" ").filter(Boolean);
  return (index.topics || []).filter((topic) => {
    if (params.grade !== undefined && topic.grade !== params.grade) return false;
    if (filteringByArea() && topic.area !== params.area) return false;
    if (tokens.length === 0) return true;
    const key = `${searchKey(topic.name)} ${searchKey(topic.id)}`;
    return tokens.every((token) => key.includes(token));
  });
}

const filteringByArea = () => !!params.area && areasOf().includes(params.area);

/** The topic the fragment names, through an alias if it is one; null when there is none. */
function selectedId() {
  return params.topic ? resolveAlias(index, params.topic).find((id) => byId.has(id)) ?? null : null;
}

/** A link to a topic of this page: the fragment keeps the filters and the script. */
function topicHref(id) {
  return formatHash(withScript({ topic: id, grade: params.grade, area: params.area }));
}

// ----- the page -------------------------------------------------------------------------------

function toolbarMarkup() {
  const option = (value, label, current) => `<option value="${esc(value)}"${value === current ? " selected" : ""}>${esc(label)}</option>`;
  return `<div class="zg-toolbar">
  <div class="zg-field">
    <label for="zg-search">${esc(t("map.search.label"))}</label>
    <input class="zg-input" id="zg-search" type="search" placeholder="${esc(t("map.search.placeholder"))}" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(query)}">
  </div>
  <div class="zg-field">
    <label for="zg-filter-grade">${esc(t("map.grade.label"))}</label>
    <select class="zg-select" id="zg-filter-grade" data-zg-filter="grade">${option("", t("map.grade.any"), params.grade ?? "")}${gradesOf().map((grade) => option(grade, t("common.grade.n", { n: grade }), params.grade)).join("")}</select>
  </div>
  <div class="zg-field">
    <label for="zg-filter-area">${esc(t("map.area.label"))}</label>
    <select class="zg-select" id="zg-filter-area" data-zg-filter="area">${option("", t("map.area.any"), params.area ?? "")}${areasOf().map((area) => option(area, AREA_KEYS[area] ? t(AREA_KEYS[area]) : area, params.area)).join("")}</select>
  </div>
</div>`;
}

/** What the stored verdicts say about the grade the filter names; nothing without a grade or without topics. */
function gradeProgressMarkup() {
  if (params.grade === undefined) return "";
  const topics = (index.topics || []).filter((topic) => topic.grade === params.grade);
  return topics.length === 0 ? "" : progressMarkup(topics, mastery, params.grade);
}

function render() {
  const before = selectedId();
  params = parseHash(location.hash);
  mastery = verdictsOf();
  ready = readyIds(graph, mastery);
  // The panel takes the focus when the fragment newly names a topic.
  const moveFocus = selectedId() !== null && selectedId() !== before;
  main.innerHTML = `<div class="zg-wrap">
  <h1 class="zg-title" data-zg-focus>${esc(t("map.title"))}</h1>
  <p class="zg-lead">${esc(t("map.lead"))}</p>
  ${toolbarMarkup()}
  ${legendMarkup()}
  ${gradeProgressMarkup()}
  <div class="zg-map-layout">
    <section class="zg-map-list" aria-labelledby="zg-map-list-title">
      <h2 class="zg-visually-hidden" id="zg-map-list-title">${esc(t("map.list.title"))}</h2>
      <p class="zg-hint" id="zg-map-count" role="status"></p>
      <div data-zg-list></div>
    </section>
    <section class="zg-map-detail" data-zg-detail aria-labelledby="zg-detail-title"></section>
  </div>
</div>`;

  const search = main.querySelector("#zg-search");
  search.addEventListener("input", () => {
    query = search.value;
    renderList();
  });
  for (const select of main.querySelectorAll("[data-zg-filter]")) {
    select.addEventListener("change", () => {
      const name = select.dataset.zgFilter === "grade" ? "grade" : "area";
      const next = { ...params };
      next[name] = select.value === "" ? undefined : name === "grade" ? Number(select.value) : select.value;
      replaceHash(next); // a filter is not a place one goes back to
      params = parseHash(location.hash);
      renderList();
    });
  }

  renderList();
  renderDetail(moveFocus);
}

// ----- the list --------------------------------------------------------------------------------

function groupBy(items, keyOf) {
  const groups = new Map();
  for (const item of items) {
    const key = keyOf(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return groups;
}

/** A group is open while searching, or when it holds the selected topic, unless the reader closed or opened it by hand. */
function isShown(key, holdsSelection) {
  return opened.has(key) ? opened.get(key) : searching() || holdsSelection;
}

/** True while no topic is written yet: then "nothing matches your search" would be the wrong answer. */
const nothingWritten = () => (index?.topics || []).length === 0;

function listMarkup(topics) {
  if (topics.length === 0) {
    return `<p class="zg-note zg-note-warn">${esc(t(nothingWritten() ? "map.list.none" : "map.list.empty"))}</p>`;
  }
  const current = selectedId();
  const blocks = [];
  for (const [grade, ofGrade] of groupBy(topics, (topic) => topic.grade)) {
    const gradeKey = `grade-${grade}`;
    const units = [];
    for (const [unit, inUnit] of groupBy(ofGrade, (topic) => topic.unit)) {
      const key = `${gradeKey}|${unit}`;
      const links = inUnit.map((topic) => `<li><a href="${esc(topicHref(topic.id))}"${topic.id === current ? ' aria-current="true"' : ""}>${dotMarkup(topic, mastery)}${esc(topic.name)}</a></li>`);
      units.push(`<details class="zg-group zg-group-inner" data-zg-key="${esc(key)}"${isShown(key, inUnit.some((topic) => topic.id === current)) ? " open" : ""}><summary>${esc(unit)}</summary><ul>${links.join("")}</ul></details>`);
    }
    const holds = ofGrade.some((topic) => topic.id === current);
    blocks.push(`<details class="zg-group" data-zg-key="${esc(gradeKey)}"${isShown(gradeKey, holds) ? " open" : ""}><summary>${esc(t("common.grade.n", { n: grade }))}</summary>${units.join("")}</details>`);
  }
  return blocks.join("");
}

function renderList() {
  const box = main.querySelector("[data-zg-list]");
  if (!box) return;
  const topics = filtered();
  box.innerHTML = listMarkup(topics);
  // Only a reader's click opens or closes a group for good. (The toggle event also fires
  // when the list is drawn with groups already open, which would make them stick.)
  for (const summary of box.querySelectorAll("summary")) {
    summary.addEventListener("click", () => opened.set(summary.parentElement.dataset.zgKey, !summary.parentElement.open));
  }
  // With nothing written there is no search to answer: the list itself says so.
  main.querySelector("#zg-map-count").textContent = filtering() && !nothingWritten()
    ? t(topics.length === 0 ? "map.list.empty" : "map.list.found", { n: topics.length })
    : "";
}

// ----- the panel -------------------------------------------------------------------------------

function edgeList(edges, emptyKey, reasonOf, stateOf = () => ({})) {
  if (edges.length === 0) return `<p class="zg-hint">${esc(t(emptyKey))}</p>`;
  const items = edges.map((edge) => {
    const reason = reasonOf(edge.id);
    const { badge = "", hint = "" } = stateOf(edge);
    return `<li class="zg-edge"><span class="zg-edge-head"><a class="zg-topiclink" href="${esc(topicHref(edge.id))}">${esc(byId.get(edge.id)?.name ?? edge.id)}</a><span class="zg-badge">${esc(t(STRENGTH_KEYS[edge.strength] ?? "strength.soft"))}</span>${badge}</span>${hint ? `<p class="zg-hint zg-edge-reason">${esc(hint)}</p>` : ""}${reason ? `<p class="zg-hint zg-edge-reason">${renderMath(reason)}</p>` : ""}</li>`;
  });
  return `<ul class="zg-edges">${items.join("")}</ul>`;
}

/** An unmet hard prerequisite says so in words, not only in colour. */
function prereqState(edge) {
  return edge.strength === "hard" && mastery[edge.id] !== "mastered"
    ? { badge: `<span class="zg-badge zg-badge-warn">${esc(t("map.detail.prereq.needed"))}</span>` }
    : {};
}

/** A dependent topic is an open bridge once its hard prerequisites are mastered; otherwise it says what is missing. */
function dependentState(edge) {
  if (ready.has(edge.id)) {
    return ["mastered", "shaky", "weak"].includes(mastery[edge.id])
      ? {}
      : { badge: `<span class="zg-badge zg-badge-ok">${esc(t("map.detail.unlocked"))}</span>` };
  }
  const names = lockedPrereqs(graph, mastery, edge.id).map((prereq) => byId.get(prereq.id)?.name ?? prereq.id).join(", ");
  return { hint: t("map.detail.locked", { names }) };
}

function aliasMarkup(aliasFrom, targets) {
  // The names are links built here; the old id comes from the fragment, so it is escaped first.
  const names = targets.map((id) => `<a href="${esc(topicHref(id))}">${esc(byId.get(id)?.name ?? id)}</a>`).join(", ");
  return `<p class="zg-note" role="status">${t("map.detail.aliasHtml", { old: esc(aliasFrom), names })}</p>`;
}

// The box is the landmark and carries the name; the section around it is not a
// second landmark of the same name, which is what an aria-labelledby would make it.
function graphMarkup() {
  const option = (value, label, current) => `<option value="${esc(value)}"${value === current ? " selected" : ""}>${esc(label)}</option>`;
  const depth = params.depth === Infinity ? "sve" : String(params.depth ?? 1);
  const edges = params.soft === false ? "cvrste" : "sve";
  return `<section class="zg-detail-graph">
  <h3 class="zg-label">${esc(t("map.detail.graph.title"))}</h3>
  <p class="zg-hint">${esc(t("map.detail.graph.hint"))}</p>
  <div class="zg-graph-tools">
    <label class="zg-visually-hidden" for="zg-explore-depth">${esc(t("map.explore.depth.label"))}</label>
    <select class="zg-select" id="zg-explore-depth" data-zg-depth>${option("1", t("map.explore.depth.direct"), depth)}${option("2", t("map.explore.depth.two"), depth)}${option("3", t("map.explore.depth.three"), depth)}${option("sve", t("map.explore.depth.all"), depth)}</select>
    <label class="zg-visually-hidden" for="zg-explore-edges">${esc(t("map.explore.edges.label"))}</label>
    <select class="zg-select" id="zg-explore-edges" data-zg-edges>${option("cvrste", t("map.explore.edges.hard"), edges)}${option("sve", t("map.explore.edges.all"), edges)}</select>
    <span class="zg-graph-buttons">
      <button type="button" class="zg-btn zg-btn-quiet" data-zg-zoom="in" aria-label="${esc(t("map.explore.zoom.in"))}">+</button>
      <button type="button" class="zg-btn zg-btn-quiet" data-zg-zoom="out" aria-label="${esc(t("map.explore.zoom.out"))}">-</button>
      <button type="button" class="zg-btn zg-btn-quiet" data-zg-zoom="fit">${esc(t("map.explore.fit"))}</button>
    </span>
  </div>
  <div class="zg-plate zg-graph-plate">
    <p class="zg-plate-cap"><span>${esc(t("map.detail.graph.caption"))}</span><span data-zg-graph-count></span></p>
    <div class="zg-graph-box" data-zg-graph role="region" aria-label="${esc(t("map.detail.graph.title"))}" tabindex="0"></div>
    <div class="zg-graph-card" data-zg-card hidden></div>
  </div>
</section>`;
}

/** The depth and edge controls of the detail panel; bound after the panel gets its markup. */
function bindExploreControls(panel, id) {
  const redraw = () => {
    const topic = byId.get(id);
    if (topic) drawGraph(panel, topic);
  };
  const depth = panel.querySelector("[data-zg-depth]");
  depth?.addEventListener("change", () => {
    const next = { ...params };
    next.depth = depth.value === "sve" ? Infinity : Number(depth.value);
    replaceHash(next);
    params = parseHash(location.hash);
    redraw();
  });
  const edges = panel.querySelector("[data-zg-edges]");
  edges?.addEventListener("change", () => {
    const next = { ...params };
    next.soft = edges.value === "sve" ? true : false;
    replaceHash(next);
    params = parseHash(location.hash);
    redraw();
  });
}

function detailMarkup(topic, aliasFrom, targets) {
  const place = [Number.isInteger(topic.grade) ? t("common.grade.n", { n: topic.grade }) : "", topic.unit].filter(Boolean).join(DOT);
  return `<p class="zg-eyebrow">${esc(place)}</p>
  <h2 class="zg-subtitle" id="zg-detail-title" data-zg-focus tabindex="-1">${esc(topic.name)}</h2>
  <div class="zg-actions">
    <a class="zg-btn zg-btn-primary" href="${esc(hrefTo("dijagnostika/", { topic: topic.id }))}">${esc(t("map.detail.diagnose"))}</a>
    <a class="zg-btn zg-btn-quiet" href="${esc(hrefTo("pregled/", { grade: topic.grade }))}">${esc(t("map.detail.reviewSheet"))}</a>
    <a class="zg-btn zg-btn-quiet" href="${esc(ISSUES_URL + encodeURIComponent(`[${topic.id}] `))}" target="_blank" rel="noopener">${esc(t("map.detail.report"))}</a>
  </div>
  ${aliasFrom ? aliasMarkup(aliasFrom, targets) : ""}
  ${graphMarkup()}
  <dl class="zg-props">
    <dt>${esc(t("map.detail.summary"))}</dt><dd data-zg-slot="summary"><span class="zg-muted">${esc(t("common.loading"))}</span></dd>
    <dt>${esc(t("map.detail.mastery"))}</dt><dd data-zg-slot="mastery"></dd>
    <dt>${esc(t("map.detail.outcomes"))}</dt><dd data-zg-slot="outcomes"></dd>
    <dt>${esc(t("map.detail.sample"))}</dt><dd data-zg-slot="sample"></dd>
    <dd data-zg-slot="review"></dd>
    <dt>${esc(t("map.detail.prereq"))}</dt><dd data-zg-slot="prereq">${edgeList(graph.prereqsOf(topic.id), "map.detail.prereq.none", (id) => reasonOf(topic.id, id), prereqState)}</dd>
    <dt>${esc(t("map.detail.required"))}</dt><dd data-zg-slot="required">${edgeList(graph.dependentsOf(topic.id), "map.detail.required.none", (id) => reasonOf(id, topic.id), dependentState)}</dd>
  </dl>`;
}

async function renderDetail(moveFocus) {
  const my = ++ticket;
  const panel = main.querySelector("[data-zg-detail]");
  if (!panel) return;
  const requested = params.topic;
  const targets = requested ? resolveAlias(index, requested) : [];
  const id = targets.find((candidate) => byId.has(candidate));
  if (!id) {
    const title = requested ? t("map.detail.missing.title") : t("map.detail.empty.title");
    const text = requested ? t("map.detail.missing.text", { id: requested }) : t("map.detail.empty.text");
    panel.innerHTML = `<h2 class="zg-subtitle" id="zg-detail-title" data-zg-focus tabindex="-1">${esc(title)}</h2><p class="${requested ? "zg-note zg-note-warn" : "zg-hint"}">${esc(text)}</p>`;
    if (requested) panel.querySelector("[data-zg-focus]").focus();
    return;
  }
  panel.innerHTML = detailMarkup(byId.get(id), requested !== id ? requested : null, targets);
  bindExploreControls(panel, id);
  drawGraph(panel, byId.get(id));
  if (moveFocus) panel.querySelector("[data-zg-focus]").focus();
  await fillDetail(panel, byId.get(id), my);
}

function pickSample(questions) {
  return questions.find((question) => question.level === "standard") ?? questions[0] ?? null;
}

function sampleMarkup(question) {
  if (!question) return `<p class="zg-hint">${esc(t("map.detail.sample.none"))}</p>`;
  return `<div class="zg-sample">${renderPrompt(question)}<details><summary>${esc(t("map.detail.sample.answer"))}</summary><p>${renderMath(displayAnswer(question))}</p></details></div>`;
}

function bankItemMarkup(question) {
  const choices = question.type === "choice" && Array.isArray(question.choices)
    ? `<ul class="zg-bank-choices">${question.choices.map((choice) => `<li>${renderMath(choice?.text ?? "")}</li>`).join("")}</ul>`
    : "";
  const explanation = question.explanation ? `<p class="zg-hint">${renderMath(question.explanation)}</p>` : "";
  return `<article class="zg-bank-item">${renderPrompt(question)}${choices}<details><summary>${esc(t("map.detail.sample.answer"))}</summary><p>${renderMath(displayAnswer(question))}</p>${explanation}</details></article>`;
}

/** The whole bank of the topic behind one fold, grouped by level in the order the questions come; nothing for a lone question. */
function bankMarkup(questions) {
  if (questions.length < 2) return "";
  const levels = [...new Set(questions.map((question) => question.level))];
  const groups = levels.map((level) => {
    const label = LEVEL_KEYS[level] ? t(LEVEL_KEYS[level]) : String(level ?? "");
    return `<section class="zg-bank-group"><p class="zg-label">${esc(label)}</p>${questions.filter((question) => question.level === level).map(bankItemMarkup).join("")}</section>`;
  });
  return `<dt>${esc(t("map.detail.bank"))}</dt><dd data-zg-slot="bank"><details class="zg-bank"><summary>${esc(t("map.detail.bank.open", { n: questions.length }))}</summary><p class="zg-hint">${esc(t("map.detail.bank.note"))}</p>${groups.join("")}</details></dd>`;
}

function outcomesMarkup(entries, editions) {
  if (entries.length === 0) return `<p class="zg-hint">${esc(t("map.detail.outcomes.none"))}</p>`;
  const items = entries.map((entry) => {
    const edition = editions[entry.edition];
    // An outcome the edition file does not hold is said so; a file that could not be read says nothing.
    const missing = edition && !findOutcome(edition, entry.outcome) ? `<p class="zg-hint">${esc(t("map.detail.outcomes.missing", { id: entry.outcome }))}</p>` : "";
    const meta = [
      `<span class="zg-badge">${esc(t(MATCH_KEYS[entry.match] ?? "match.partial"))}</span>`,
      typeof edition?.applies_from === "string" ? esc(t("map.detail.outcomes.edition", { year: edition.applies_from })) : "",
    ].filter(Boolean).join(DOT);
    return `<li>${outcomeItemMarkup({ edition: entry.edition, id: entry.outcome }, edition)}${missing}<p class="zg-hint">${meta}</p></li>`;
  });
  return `<ul class="zg-outcomes">${items.join("")}</ul>`;
}

function reviewMarkup(review) {
  if (typeof review?.name !== "string" || review.name === "") return "";
  // The key ends in Html: the label is marked up in strings.js; everything filled in is escaped.
  return `<p class="zg-note zg-note-ok">${t("map.detail.reviewHtml", { name: esc(review.name), role: esc(review.role ?? ""), date: esc(review.date ?? "") })}${review.note ? ` ${esc(review.note)}` : ""}</p>`;
}

/** What the ledger says about the topic: one chip per gate, green once everything of the topic passed it. */
function checksMarkup(topic, questions, passed) {
  if (!passed || typeof passed !== "object" || passedEdges === null) return "";
  const chip = (done, total, key) => `<span class="zg-badge${total > 0 && done === total ? " zg-badge-ok" : ""}">${esc(t(key, { done, total }))}</span>`;
  const chips = [];
  for (const [gate, key] of Object.entries(CHECK_KEYS)) {
    const pool = gate === "cueing" ? questions.filter((question) => question.type === "choice") : questions;
    if (pool.length === 0) continue;
    const ids = new Set(pool.map((question) => question.id));
    const done = (Array.isArray(passed[gate]) ? passed[gate] : []).filter((id) => ids.has(id)).length;
    chips.push(chip(done, pool.length, key));
  }
  const edges = [
    ...graph.prereqsOf(topic.id).map((edge) => `${topic.id}>${edge.id}`),
    ...graph.dependentsOf(topic.id).map((edge) => `${edge.id}>${topic.id}`),
  ];
  if (edges.length > 0) chips.push(chip(edges.filter((id) => passedEdges.has(id)).length, edges.length, "map.detail.checks.edges"));
  if (chips.length === 0) return "";
  return `<dt>${esc(t("map.detail.checks"))}</dt><dd data-zg-slot="checks"><p class="zg-checks">${chips.join("")}</p><p class="zg-hint">${esc(t("map.detail.checks.hint"))}</p></dd>`;
}

/** Fills what needs the grade bundle: summary, mastery, a sample question, the review, the outcomes. */
async function fillDetail(panel, topic, my) {
  const put = (slot, html) => {
    const element = panel.querySelector(`[data-zg-slot="${slot}"]`);
    if (element) element.innerHTML = html;
  };
  try {
    const bundle = await loadGrade(topic.grade, script);
    if (my !== ticket) return;
    const record = bundle?.topics?.[topic.id] ?? {};
    put("summary", record.summary ? renderMath(record.summary) : "");
    // A topic nothing precedes says instead why it stands on its own.
    const rootReason = typeof record.root_reason === "string" ? record.root_reason.trim() : "";
    if (rootReason && graph.prereqsOf(topic.id).length === 0) put("prereq", `<p class="zg-hint">${renderMath(rootReason)}</p>`);
    const mastery = Array.isArray(record.mastery) ? record.mastery : [];
    put("mastery", mastery.length === 0 ? "" : `<span class="zg-hint">${esc(t("map.detail.mastery.lead"))}</span><ul>${mastery.map((item) => `<li>${renderMath(item)}</li>`).join("")}</ul>`);
    const questions = Object.entries(bundle?.questions ?? {}).filter(([id]) => topicOfQuestion(id) === topic.id).map(([id, question]) => ({ ...question, id }));
    put("sample", sampleMarkup(pickSample(questions)));
    panel.querySelector('[data-zg-slot="sample"]')?.insertAdjacentHTML("afterend", bankMarkup(questions));
    panel.querySelector('[data-zg-slot="required"]')?.insertAdjacentHTML("afterend", checksMarkup(topic, questions, bundle?.passed));
    put("review", reviewMarkup(record.review));

    const entries = (Array.isArray(record.curriculum) ? record.curriculum : []).filter((entry) => entry && entry.edition && entry.outcome);
    const editions = {};
    await Promise.all([...new Set(entries.map((entry) => entry.edition))].map(async (edition) => {
      editions[edition] = await loadOutcomes(edition, script).catch(() => null);
    }));
    if (my !== ticket) return;
    put("outcomes", outcomesMarkup(entries, editions));
  } catch (error) {
    console.error(error);
    if (my === ticket) put("summary", `<p class="zg-note zg-note-bad" role="alert">${esc(t("common.error.data"))}</p>`);
  }
}

// ----- the graph --------------------------------------------------------------------------------

/** The selected topic and its neighbourhood, as the explore controls ask for it. */
function subgraphOf(id) {
  const around = expand(graph, id, params.depth ?? 1, { soft: params.soft !== false });
  const shown = new Set(around.ids);
  return {
    nodes: graph.learningOrder(around.ids).map((topicId) => byId.get(topicId)).filter((topic) => Number.isInteger(topic?.grade)),
    edges: (index.edges || []).filter(([topic, requires, strength]) => shown.has(topic) && shown.has(requires) && (params.soft !== false || strength !== "soft")),
    truncated: around.truncated,
  };
}

function select(id) {
  go({ topic: id, grade: params.grade, area: params.area });
}

/** Above the limit the graph gives way to a plain list of the same topics. */
function listInsteadOfGraph(box, nodes) {
  const note = document.createElement("div");
  note.className = "zg-hint";
  note.innerHTML = `<p>${esc(t("map.detail.graph.tooBig", { n: GRAPH_LIMIT }))}</p><ul class="zg-linklist">${nodes.map((node) => `<li><a class="zg-topiclink" href="${esc(topicHref(node.id))}">${esc(node.name)}</a></li>`).join("")}</ul>`;
  box.replaceWith(note);
}

function drawGraph(panel, topic) {
  const box = panel.querySelector("[data-zg-graph]");
  if (!box) return;
  const around = subgraphOf(topic.id);
  const count = panel.querySelector("[data-zg-graph-count]");
  if (count) count.textContent = t("map.detail.graph.count", { n: around.nodes.length });
  box.parentElement?.querySelectorAll(".zg-graph-note")?.forEach((note) => note.remove());
  const staleCard = box.parentElement?.querySelector("[data-zg-card]");
  if (staleCard) staleCard.hidden = true;
  if (around.nodes.length === 0 || around.nodes.length > GRAPH_LIMIT || (around.truncated > 0 && (params.depth ?? 1) === 1)) return listInsteadOfGraph(box, around.nodes);
  let drawn;
  try {
    drawn = layout({ nodes: around.nodes, edges: around.edges, focus: topic.id });
    mountGraph(box, drawn, mastery, select);
  } catch (error) {
    console.error(error);
    box.hidden = true;
    return;
  }
  if (around.truncated > 0) box.insertAdjacentHTML("afterend", `<p class="zg-graph-note" role="status">${esc(t("map.explore.truncated", { n: around.truncated }))}</p>`);
  if (params.soft === false && depthAddsNothing(graph, topic.id, params.depth ?? 1, { soft: false })) {
    box.insertAdjacentHTML("afterend", `<p class="zg-graph-note" role="status">${esc(t("map.detail.graph.hardOnly"))}</p>`);
  }
  for (const node of box.querySelectorAll(".zg-node")) {
    if (!byId.has(node.dataset.id)) continue; // a "+N" box that stands for topics left out
    node.setAttribute("tabindex", "0");
    node.setAttribute("role", "link");
    node.setAttribute("aria-label", byId.get(node.dataset.id).name);
  }

  const chain = new Set(chainToRoot(graph, topic.id));
  for (const node of box.querySelectorAll(".zg-node")) {
    if (chain.has(node.dataset.id)) node.classList.add("zg-node--chain");
  }
  for (const edge of box.querySelectorAll(".zg-edge")) {
    if (chain.has(edge.dataset.from) && chain.has(edge.dataset.to)) edge.classList.add("zg-edge--chain");
    if (mastery[edge.dataset.from] === "mastered" && ready.has(edge.dataset.to)) edge.classList.add("zg-edge--open");
  }
  // A mastered node pulses once per page; a zoom or depth redraw must not pulse it again.
  for (const node of box.querySelectorAll(".zg-node")) {
    if (mastery[node.dataset.id] === "mastered" && !sparked.has(node.dataset.id)) {
      sparked.add(node.dataset.id);
      node.classList.add("zg-spark");
    }
  }

  const bounds = { width: drawn.width, height: drawn.height };
  const focusNode = drawn.nodes.find((node) => node.id === topic.id);
  const centerOf = (node) => ({ x: node.x + node.w / 2, y: node.y + node.h / 2 });
  const svg = box.querySelector("svg.zg-graph");
  let camera = fitCamera(bounds.width, bounds.height);
  if (focusNode) camera = centerCamera(camera, centerOf(focusNode), bounds);
  const apply = () => svg?.setAttribute("viewBox", `${camera.x} ${camera.y} ${camera.w} ${camera.h}`);
  apply();
  const center = () => focusNode ? centerOf(focusNode) : { x: camera.x + camera.w / 2, y: camera.y + camera.h / 2 };
  const anchorAt = (event) => {
    const matrix = svg?.getScreenCTM?.();
    if (!matrix) return center();
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return { x: point.x, y: point.y };
  };
  const zoomBy = (factor, anchor) => { camera = zoomAt(camera, factor, anchor, bounds); apply(); };
  const reset = () => { camera = fitCamera(bounds.width, bounds.height); if (focusNode) camera = centerCamera(camera, centerOf(focusNode), bounds); apply(); };

  const card = box.parentElement?.querySelector("[data-zg-card]");
  const hideCard = () => { if (card) card.hidden = true; };
  const showCard = (id, x, y) => {
    const topic = byId.get(id);
    if (!card || !topic) return;
    const place = [Number.isInteger(topic.grade) ? t("common.grade.n", { n: topic.grade }) : "", topic.unit].filter(Boolean).join(DOT);
    card.innerHTML = `<span class="zg-graph-card-name">${dotMarkup(topic, mastery)}${esc(topic.name)}</span>${place ? `<span class="zg-hint">${esc(place)}</span>` : ""}`;
    card.hidden = false;
    const pad = 12;
    card.style.left = `${Math.min(x + pad, window.innerWidth - card.offsetWidth - pad)}px`;
    card.style.top = `${Math.min(y + pad, window.innerHeight - card.offsetHeight - pad)}px`;
  };
  svg?.addEventListener("pointerover", (event) => {
    const node = event.target.closest?.(".zg-node");
    if (!node || !box.contains(node)) return;
    if (event.relatedTarget && node.contains(event.relatedTarget)) return;
    showCard(node.dataset.id, event.clientX, event.clientY);
  });
  svg?.addEventListener("pointerout", (event) => {
    const node = event.target.closest?.(".zg-node");
    if (!node) return;
    if (event.relatedTarget && node.contains(event.relatedTarget)) return;
    hideCard();
  });
  box.addEventListener("focusin", (event) => {
    const node = event.target.closest?.(".zg-node");
    if (!node) return;
    const rect = node.getBoundingClientRect();
    showCard(node.dataset.id, rect.right, rect.bottom);
  });
  box.addEventListener("focusout", (event) => {
    if (!event.target.closest?.(".zg-node")) return;
    hideCard();
  });

  for (const button of box.closest(".zg-detail-graph")?.querySelectorAll("[data-zg-zoom]") ?? []) {
    button.onclick = () => {
      const kind = button.dataset.zgZoom;
      if (kind === "fit") reset();
      else zoomBy(kind === "in" ? 1.25 : 0.8, center());
    };
  }

  svg?.addEventListener("wheel", (event) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    zoomBy(event.deltaY < 0 ? 1.2 : 1 / 1.2, anchorAt(event));
  }, { passive: false });

  const pointers = new Map();
  let start = null;
  svg?.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    svg.setPointerCapture(event.pointerId);
    if (pointers.size === 1) { start = { x: event.clientX, y: event.clientY }; delete box.dataset.zgDragged; box.classList.add("zg-graph-box--dragging"); }
  });
  svg?.addEventListener("pointermove", (event) => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const before = Math.hypot(a.x - b.x, a.y - b.y);
      const past = new Map(pointers);
      past.set(event.pointerId, previous);
      const [c, d] = [...past.values()];
      const was = Math.hypot(c.x - d.x, c.y - d.y);
      if (was > 0 && before > 0) zoomBy(before / was, anchorAt(event));
      return;
    }
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 3) box.dataset.zgDragged = "1";
    camera = panCamera(camera, event.clientX - previous.x, event.clientY - previous.y, svg.getBoundingClientRect().width || bounds.width, bounds);
    apply();
  });
  const finish = (event) => {
    pointers.delete(event.pointerId);
    if (pointers.size === 0) { box.classList.remove("zg-graph-box--dragging"); start = null; }
  };
  svg?.addEventListener("pointerup", finish);
  svg?.addEventListener("pointercancel", finish);
  if (!box.dataset.zgGuard) {
    box.dataset.zgGuard = "1";
    box.addEventListener("click", (event) => {
      if (box.dataset.zgDragged !== "1") return;
      event.preventDefault();
      event.stopPropagation();
      delete box.dataset.zgDragged;
    }, true);
  }

  box.onkeydown = (event) => {
    if (event.target.closest?.("select, button")) return;
    if (event.key === "Escape") { hideCard(); return; }
    const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const move = moves[event.key];
    if (move) {
      const node = event.target.closest?.(".zg-node");
      if (!node) return;
      const next = neighbourInDirection(drawn.nodes, node.dataset.id, move[0], move[1]);
      if (next && byId.has(next)) {
        event.preventDefault();
        const target = box.querySelector(`.zg-node[data-id="${CSS.escape(next)}"]`);
        if (target) {
          target.focus();
          const rect = target.getBoundingClientRect();
          showCard(next, rect.right, rect.bottom);
        }
      }
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      const node = event.target.closest?.(".zg-node");
      if (!node || !byId.has(node.dataset.id)) return;
      event.preventDefault();
      select(node.dataset.id);
      return;
    }
    if (event.key === "+" || event.key === "=") { event.preventDefault(); zoomBy(1.25, center()); }
    else if (event.key === "-") { event.preventDefault(); zoomBy(0.8, center()); }
    else if (event.key === "0" || event.key === "Home") { event.preventDefault(); reset(); }
  };
}

boot();
