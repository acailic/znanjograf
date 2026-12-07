// site/js/pages/plan.js - the seven-day plan (/plan/#razred=N): the weak topics of the grade and
// of every grade before it, in learning order, spread over six days with a check-off per topic,
// and the seventh day for the notebook's retest. The plan lives in this browser (zg.plan.v1);
// without a grade the page offers the grades.

import { esc, focusHeading, hrefTo, initCommon, parseHash, renderError, renderLoading, t } from "../common.js";
import { loadIndex } from "../data.js";
import { buildIndex } from "../engine/graph.js";
import { PLAN_DAYS, PLAN_LIMIT, buildPlan, dayKey, dueEntries, formatDate, planOfOtherKind, togglePlanDone } from "../learn.js";
import { weakTopics } from "../plan.js";
import { KEYS, loadMastery, loadNotebook, loadPlan, savePlan } from "../storage.js";
import { dotMarkup } from "../ui/mastery.js";

let main = null;
let script = "lat";
let index = null; // the data index
let graph = null; // what buildIndex makes of it
let byId = new Map(); // topic id -> record of the data index

async function boot() {
  const context = initCommon();
  if (!context) return;
  main = document.getElementById("zg-main") || document.body;
  script = context.script;
  window.addEventListener("hashchange", () => render());
  window.addEventListener("zg:cleared", () => render());
  window.addEventListener("storage", (event) => {
    if (event.key === null || event.key === KEYS.mastery || event.key === KEYS.notebook || event.key === KEYS.plan) render();
  });
  renderLoading(main);
  try {
    index = await loadIndex(script);
    graph = buildIndex(index.topics, index.edges, index.aliases);
    byId = new Map((index.topics || []).map((topic) => [topic.id, topic]));
  } catch (error) {
    renderError(main, error);
    return;
  }
  render();
}

const STATUS_LABEL = { weak: "status.weak", shaky: "status.shaky" };

/** The grades the data covers, lowest first. */
function gradesOf() {
  return [...new Set((index?.topics || []).map((topic) => topic.grade))].filter(Number.isInteger).sort((a, b) => a - b);
}

const gradeTile = (grade) => `<li><a class="zg-grade" href="${esc(hrefTo("plan/", { grade }))}" aria-label="${esc(t("home.grades.link", { n: grade }))}">${esc(t("common.grade.n", { n: grade }))}</a></li>`;

function pickMarkup(title, text, grades) {
  return `<div class="zg-wrap">
  <section class="zg-hero">
    <p class="zg-eyebrow">${esc(t("plan.eyebrow"))}</p>
    <h1 class="zg-title" data-zg-focus>${esc(title)}</h1>
    <p class="zg-lead">${esc(text)}</p>
  </section>
  <ul class="zg-grades">${grades.map(gradeTile).join("")}</ul>
</div>`;
}

/** The weak topics of the grade and below, prerequisites first. */
function candidates(grade) {
  const weak = weakTopics(loadMastery(), index.topics, grade);
  const order = new Map(graph.learningOrder(weak.map((topic) => topic.id)).map((id, at) => [id, at]));
  return weak.filter((topic) => byId.has(topic.id) && order.has(topic.id)).sort((a, b) => order.get(a.id) - order.get(b.id));
}

function topicMarkup(topic, done, live) {
  return `<li class="zg-plan-topic${done ? " zg-plan-topic--done" : ""}">
  <span class="zg-plan-topic-name">${dotMarkup(topic, { [topic.id]: topic.status })}<a href="${esc(hrefTo("mapa/", { topic: topic.id }))}">${esc(topic.name)}</a></span>
  <span class="zg-badge">${esc(t(STATUS_LABEL[topic.status] ?? "status.weak"))}</span>
  <span class="zg-actions">
    <a class="zg-btn zg-btn-quiet" href="${esc(hrefTo("dijagnostika/", { topic: topic.id }))}">${esc(t("plan.topic.diagnose"))}</a>
    ${live ? `<button type="button" class="zg-btn ${done ? "zg-btn-quiet" : "zg-btn-secondary"}" data-zg-done="${esc(topic.id)}" aria-pressed="${done}">${esc(t(done ? "plan.uncheck" : "plan.check"))}</button>` : ""}
  </span>
</li>`;
}

function dayMarkup(day, live) {
  const finished = day.topics.every((topic) => topic.done);
  const today = dayKey(day.date) === dayKey(Date.now());
  return `<section class="zg-card zg-plan-day${finished ? " zg-plan-day--done" : ""}${today ? " zg-plan-day--today" : ""}" aria-labelledby="zg-plan-day-${day.index}">
  <h3 class="zg-subtitle" id="zg-plan-day-${day.index}">${esc(t("plan.day", { n: day.index + 1 }))} <span class="zg-hint">${esc(formatDate(day.date))}</span>${today ? ` <span class="zg-badge zg-badge-warn">${esc(t("plan.today"))}</span>` : ""}${finished ? ` <span class="zg-badge zg-badge-ok">${esc(t("plan.day.done"))}</span>` : ""}</h3>
  <ul class="zg-plan-topics">${day.topics.map((topic) => topicMarkup(topic, topic.done, live)).join("")}</ul>
</section>`;
}

function planMarkup(grade, topics, stored, now) {
  const plan = buildPlan(topics, stored ? stored.startedAt : now, stored ? stored.done : {}, now);
  const total = plan.days.reduce((sum, day) => sum + day.topics.length, 0);
  const done = plan.days.reduce((sum, day) => sum + day.topics.filter((topic) => topic.done).length, 0);
  const due = dueEntries(loadNotebook(), now).length;
  const days = plan.days.map((day) => dayMarkup(day, !!stored)).join("");
  return `<div class="zg-wrap">
  <section class="zg-hero">
    <p class="zg-eyebrow">${esc(t("plan.eyebrow"))}</p>
    <h1 class="zg-title" data-zg-focus>${esc(t("common.grade.n", { n: grade }))}</h1>
    <p class="zg-lead">${esc(t("plan.lead"))}</p>
    ${stored ? `<p class="zg-hint" role="status">${esc(t("plan.progress", { done, total }))}</p>` : ""}
  </section>
  ${stored ? "" : `<section class="zg-card zg-stack">
    <p>${esc(t("plan.proposal", { n: topics.length, max: Math.min(topics.length, PLAN_LIMIT), days: PLAN_DAYS }))}</p>
    <div class="zg-actions"><button type="button" class="zg-btn zg-btn-primary" data-zg-start>${esc(t("plan.start"))}</button></div>
  </section>`}
  <section class="zg-plan-days" aria-label="${esc(t("plan.eyebrow"))}">${days}
    <section class="zg-card zg-plan-day zg-plan-day--retest" aria-labelledby="zg-plan-retest">
      <h3 class="zg-subtitle" id="zg-plan-retest">${esc(t("plan.retest.title", { n: PLAN_DAYS + 1 }))} <span class="zg-hint">${esc(formatDate(plan.retestDate))}</span></h3>
      <p>${esc(t("plan.retest.text", { n: due }))}</p>
      <div class="zg-actions"><a class="zg-btn zg-btn-secondary" href="${esc(hrefTo("greske/"))}">${esc(t("plan.retest.link"))}</a></div>
    </section>
  </section>
  ${plan.left > 0 ? `<p class="zg-hint">${esc(t("plan.left", { n: plan.left }))}</p>` : ""}
  ${stored ? `<div class="zg-actions"><button type="button" class="zg-btn zg-btn-quiet" data-zg-drop>${esc(t("plan.drop"))}</button></div>` : ""}
</div>`;
}

function render() {
  const now = Date.now();
  const grade = parseHash(location.hash).grade;
  if (grade === undefined) {
    main.innerHTML = pickMarkup(t("plan.pick.title"), t("plan.pick.text"), gradesOf());
    focusHeading(main);
    return;
  }
  if (!gradesOf().includes(grade)) {
    main.innerHTML = `<div class="zg-wrap zg-narrow"><section class="zg-hero">
  <h1 class="zg-title" data-zg-focus>${esc(t("grade.missing.title"))}</h1>
  <p class="zg-note zg-note-warn">${esc(t("grade.missing.text", { n: grade }))}</p>
</section>
<ul class="zg-grades">${gradesOf().map(gradeTile).join("")}</ul></div>`;
    focusHeading(main);
    return;
  }
  const topics = candidates(grade);
  if (topics.length === 0) {
    main.innerHTML = `<div class="zg-wrap zg-narrow">
  <section class="zg-hero">
    <p class="zg-eyebrow">${esc(t("plan.eyebrow"))}</p>
    <h1 class="zg-title" data-zg-focus>${esc(t("common.grade.n", { n: grade }))}</h1>
    <p class="zg-lead">${esc(t("plan.lead"))}</p>
  </section>
  <section class="zg-card zg-stack">
    <h2 class="zg-subtitle">${esc(t("plan.empty.title"))}</h2>
    <p>${esc(t("plan.empty.text", { n: grade }))}</p>
    <div class="zg-actions"><a class="zg-btn zg-btn-primary" href="${esc(hrefTo("dijagnostika/", { grade }))}">${esc(t("grade.diagnose"))}</a></div>
  </section>
</div>`;
    focusHeading(main);
    return;
  }
  const stored = loadPlan();
  main.innerHTML = planMarkup(grade, topics, stored && stored.grade === grade ? stored : null, now);
  main.querySelector("[data-zg-start]")?.addEventListener("click", () => {
    // One plan slot: an exam plan stored by /zavrsni/ is invisible here, so ask before it is erased.
    if (typeof window.confirm === "function" && planOfOtherKind(loadPlan(), false) && !window.confirm(t("plan.start.confirm"))) return;
    savePlan({ grade, startedAt: Date.now(), done: {} });
    render();
    focusHeading(main);
  });
  for (const button of main.querySelectorAll("[data-zg-done]")) {
    button.addEventListener("click", () => {
      const current = loadPlan();
      if (!current) return;
      savePlan(togglePlanDone(current, button.dataset.zgDone, Date.now()));
      render();
      main.querySelector(`[data-zg-done="${button.dataset.zgDone}"]`)?.focus();
    });
  }
  main.querySelector("[data-zg-drop]")?.addEventListener("click", () => {
    if (typeof window.confirm === "function" && !window.confirm(t("plan.drop.confirm"))) return;
    savePlan(null);
    render();
    focusHeading(main);
  });
}

boot();
