// site/js/pages/zavrsni.js - the preparation path for the final exam (/zavrsni/):
// the five official areas of the mathematics test, each with its progress from the
// stored verdicts and an entry into the diagnostics of that area (scope `exam`),
// plus the plan toward the trial exam built from the weak topics of all five areas.
// How many tasks an area carries and how often a topic was asked come from the
// real tests of 2024-2026 (data/math/exam-tasks/, pointers in exam_sources), the
// day of the trial exam from the dates of the exam map; the points line and the
// facts around it are the ones verified on 7 December 2026 (the page shows the
// source lines itself).

import { esc, focusHeading, hrefTo, initCommon, renderError, renderLoading, t } from "../common.js";
import { loadIndex } from "../data.js";
import { buildIndex } from "../engine/graph.js";
import { PLAN_DAYS, PLAN_LIMIT, DAY, buildPlan, dueEntries, formatDate, planOfOtherKind, togglePlanDone } from "../learn.js";
import { weakTopics } from "../plan.js";
import { KEYS, loadMastery, loadNotebook, loadPlan, savePlan } from "../storage.js";
import { dotMarkup } from "../ui/mastery.js";

/**
 * The string for "n tasks on the test", by Serbian numeral government: 1 zadatak,
 * 2-4 zadatka, otherwise zadataka (0, 5 and up, and 11-14).
 */
export function tasksKey(n) {
  const count = Number.isInteger(n) ? n : 0;
  const last = count % 10;
  const lastTwo = count % 100;
  if (last === 1 && lastTwo !== 11) return "zavrsni.area.tasks.one";
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return "zavrsni.area.tasks.few";
  return "zavrsni.area.tasks.many";
}

/** The string for "n times on the tests": 1 put, otherwise puta (2-4, 5 and up, 11-14). */
export function examTimesKey(n) {
  const count = Number.isInteger(n) ? n : 0;
  return count === 1 ? "zavrsni.topic.examTimes.one" : "zavrsni.topic.examTimes.many";
}

/**
 * The years a topic was asked, as a run "2024-2026" when they follow one another,
 * as a list "2024, 2026" when they do not.
 */
export function formatYears(years) {
  const dash = "\u2013"; // the en dash of a year run, written as an escape to keep this file ASCII
  const list = (Array.isArray(years) ? years : []).filter((year) => Number.isInteger(year)).sort((a, b) => a - b);
  const runs = [];
  let start = 0;
  let previous = 0;
  for (const year of list) {
    if (start !== 0 && year === previous + 1) {
      previous = year;
      continue;
    }
    if (start !== 0) runs.push(start === previous ? `${start}` : `${start}${dash}${previous}`);
    start = previous = year;
  }
  if (start !== 0) runs.push(start === previous ? `${start}` : `${start}${dash}${previous}`);
  return runs.join(", ");
}

const STATUS_LABEL = { weak: "status.weak", shaky: "status.shaky" };

let main = null;
let script = "lat";
let index = null; // the data index, exam map included
let graph = null; // what buildIndex makes of it
let byId = new Map(); // topic id -> record of the data index
let todayIndex = 0; // the plan day that is today, for the day highlight

async function boot() {
  const context = initCommon();
  if (!context) return;
  main = document.getElementById("zg-main") || document.body;
  script = context.script;
  window.addEventListener("zg:cleared", () => render());
  window.addEventListener("storage", (event) => {
    if (event.key === null || event.key === KEYS.mastery || event.key === KEYS.notebook || event.key === KEYS.plan) render();
  });
  renderLoading(main);
  try {
    index = await loadIndex(script);
    graph = buildIndex(index.topics, index.edges, index.aliases, index.exam, index.examWeights);
    byId = new Map((index.topics || []).map((topic) => [topic.id, topic]));
  } catch (error) {
    renderError(main, error);
    return;
  }
  render();
}

/** Tasks of an area on the real tests, averaged over the mapped years, rounded; 0 without data. */
function areaTaskCount(areaId) {
  const average = index?.examAreaTasks?.[areaId];
  return typeof average === "number" && Number.isFinite(average) && average > 0 ? Math.round(average) : 0;
}

/** The morning of the trial exam, from the dates of the exam map; null without a date. */
function probniTime() {
  const day = index?.exam?.dates?.probni;
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date).getTime();
}

/** How often a topic was on the real tests; null when it never was. */
function examWeightOf(topicId) {
  const weight = index?.examWeights?.[topicId];
  return weight && Number.isInteger(weight.count) && weight.count > 0 ? weight : null;
}

/** The areas of the exam map the bundle carries, empty ones left out. */
function examAreas() {
  return (index?.exam?.areas ?? []).filter((area) => area && Array.isArray(area.topics) && area.topics.length > 0);
}

/** The records of an area's topics, in the order the map lists them. */
function areaTopics(area) {
  return area.topics.map((id) => byId.get(id)).filter(Boolean);
}

/** Every topic of the exam map once, in learning order. */
function examTopics() {
  const seen = new Set();
  for (const area of examAreas()) for (const id of area.topics) seen.add(id);
  return graph.learningOrder([...seen]).map((id) => byId.get(id)).filter(Boolean);
}

// ----- the five areas --------------------------------------------------------------------

function topicItem(topic, verdicts) {
  const status = verdicts[topic.id]?.status;
  const badge = status && STATUS_LABEL[status] ? `<span class="zg-badge">${esc(t(STATUS_LABEL[status]))}</span>` : "";
  const weight = examWeightOf(topic.id);
  const onTests = weight
    ? `<span class="zg-badge">${esc(t(examTimesKey(weight.count), { n: weight.count, years: formatYears(weight.years) }))}</span>`
    : "";
  return `<li class="zg-plan-topic">
  <span class="zg-plan-topic-name">${dotMarkup(topic, { [topic.id]: status })}<a href="${esc(hrefTo("mapa/", { topic: topic.id }))}">${esc(topic.name)}</a></span>
  ${badge}${onTests}
</li>`;
}

function areaMarkup(area, verdicts) {
  const topics = areaTopics(area);
  const id = `zg-zavrsni-area-${area.id}`;
  const weak = topics.filter((topic) => ["weak", "shaky"].includes(verdicts[topic.id]?.status)).length;
  const mastered = topics.filter((topic) => verdicts[topic.id]?.status === "mastered").length;
  const tasks = areaTaskCount(area.id);
  return `<section class="zg-card zg-stack" aria-labelledby="${id}">
  <h2 class="zg-subtitle" id="${id}">${esc(area.name)}</h2>
  ${tasks > 0 ? `<p class="zg-hint">${esc(t(tasksKey(tasks), { n: tasks }))}</p>` : ""}
  <p role="status">${esc(t("zavrsni.area.status", { done: mastered, total: topics.length, weak }))}</p>
  <div class="zg-actions"><a class="zg-btn zg-btn-primary" href="${esc(hrefTo("dijagnostika/", { exam: true, area: area.id }))}">${esc(t("zavrsni.area.diagnose"))}</a></div>
  <details class="zg-scope">
    <summary>${esc(t("zavrsni.area.topics", { n: topics.length }))}</summary>
    <ul class="zg-plan-topics">${topics.map((topic) => topicItem(topic, verdicts)).join("")}</ul>
  </details>
</section>`;
}

// ----- the plan toward the trial exam -------------------------------------------------------

/** The weak and shaky topics of all five areas, prerequisites first. */
function candidates(verdicts) {
  const weak = weakTopics(verdicts, examTopics(), null);
  const order = new Map(graph.learningOrder(weak.map((topic) => topic.id)).map((id, at) => [id, at]));
  return weak.filter((topic) => byId.has(topic.id) && order.has(topic.id)).sort((a, b) => order.get(a.id) - order.get(b.id));
}

function topicRow(topic, done, live) {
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
  const today = day.index === todayIndex;
  return `<section class="zg-card zg-plan-day${finished ? " zg-plan-day--done" : ""}${today ? " zg-plan-day--today" : ""}" aria-labelledby="zg-zavrsni-day-${day.index}">
  <h3 class="zg-subtitle" id="zg-zavrsni-day-${day.index}">${esc(t("plan.day", { n: day.index + 1 }))} <span class="zg-hint">${esc(formatDate(day.date))}</span>${today ? ` <span class="zg-badge zg-badge-warn">${esc(t("plan.today"))}</span>` : ""}${finished ? ` <span class="zg-badge zg-badge-ok">${esc(t("plan.day.done"))}</span>` : ""}</h3>
  <ul class="zg-plan-topics">${day.topics.map((topic) => topicRow(topic, topic.done, live)).join("")}</ul>
</section>`;
}

function planSection(chosen, stored, now) {
  const plan = buildPlan(chosen, stored ? stored.startedAt : now, stored ? stored.done : {}, now);
  const live = !!stored;
  const total = plan.days.reduce((sum, day) => sum + day.topics.length, 0);
  const done = plan.days.reduce((sum, day) => sum + day.topics.filter((topic) => topic.done).length, 0);
  const due = dueEntries(loadNotebook(), now).length;
  const probni = probniTime();
  const until = probni === null ? null : Math.ceil((probni - new Date(new Date(now).setHours(0, 0, 0, 0)).getTime()) / DAY);
  const days = plan.days.map((day) => dayMarkup(day, live)).join("");
  return `<section class="zg-stack" aria-labelledby="zg-zavrsni-plan-title">
  <h2 class="zg-subtitle" id="zg-zavrsni-plan-title">${esc(t("zavrsni.plan.title"))}</h2>
  <p class="zg-hint">${esc(t("zavrsni.plan.lead"))}</p>
  ${until !== null && until >= 0 ? `<p class="zg-hint">${esc(t("zavrsni.plan.until", { n: until, date: formatDate(probni) }))}</p>` : ""}
  ${chosen.length === 0 ? `<section class="zg-card zg-stack"><p>${esc(t("zavrsni.plan.empty"))}</p></section>` : `
  ${stored ? `<p class="zg-hint" role="status">${esc(t("zavrsni.plan.progress", { done, total }))}</p>` : `<section class="zg-card zg-stack">
    <p>${esc(t("zavrsni.plan.proposal", { n: chosen.length, max: Math.min(chosen.length, PLAN_LIMIT), days: PLAN_DAYS }))}</p>
    <div class="zg-actions"><button type="button" class="zg-btn zg-btn-primary" data-zg-start>${esc(t("zavrsni.plan.start"))}</button></div>
  </section>`}
  <div class="zg-plan-days" aria-label="${esc(t("zavrsni.plan.title"))}">${days}
    <section class="zg-card zg-plan-day zg-plan-day--retest" aria-labelledby="zg-zavrsni-retest">
      <h3 class="zg-subtitle" id="zg-zavrsni-retest">${esc(t("plan.retest.title", { n: PLAN_DAYS + 1 }))} <span class="zg-hint">${esc(formatDate(plan.retestDate))}</span></h3>
      <p>${esc(t("plan.retest.text", { n: due }))}</p>
      <div class="zg-actions"><a class="zg-btn zg-btn-secondary" href="${esc(hrefTo("greske/"))}">${esc(t("plan.retest.link"))}</a></div>
    </section>
  </div>
  ${plan.left > 0 ? `<p class="zg-hint">${esc(t("plan.left", { n: plan.left }))}</p>` : ""}`}
  ${stored ? `<div class="zg-actions"><button type="button" class="zg-btn zg-btn-quiet" data-zg-drop>${esc(t("zavrsni.plan.drop"))}</button></div>` : ""}
</section>`;
}

// ----- the verified facts ------------------------------------------------------------------

function factsMarkup() {
  return `<div class="zg-wrap">
  <section class="zg-card zg-stack" aria-labelledby="zg-zavrsni-dates">
    <h2 class="zg-subtitle" id="zg-zavrsni-dates">${esc(t("zavrsni.dates.title"))}</h2>
    <p>${esc(t("zavrsni.dates.probni"))}</p>
    <p>${esc(t("zavrsni.dates.ispit"))}</p>
    <p class="zg-hint">${esc(t("zavrsni.dates.sources"))}</p>
  </section>
  <section class="zg-card zg-stack" aria-labelledby="zg-zavrsni-test">
    <h2 class="zg-subtitle" id="zg-zavrsni-test">${esc(t("zavrsni.test.title"))}</h2>
    <p>${esc(t("zavrsni.test.text"))}</p>
    <p class="zg-hint">${esc(t("zavrsni.test.sources"))}</p>
    <p class="zg-note">${esc(t("zavrsni.levels.note"))}</p>
  </section>
  <section class="zg-card zg-stack" aria-labelledby="zg-zavrsni-points">
    <h2 class="zg-subtitle" id="zg-zavrsni-points">${esc(t("zavrsni.points.title"))}</h2>
    <p>${esc(t("zavrsni.points.text"))}</p>
    <p class="zg-hint">${esc(t("zavrsni.points.sources"))}</p>
  </section>
</div>`;
}

// ----- the page ------------------------------------------------------------------------------

function render() {
  const now = Date.now();
  const verdicts = loadMastery();
  const areas = examAreas();
  const chosen = candidates(verdicts);
  const storedPlan = loadPlan();
  const stored = storedPlan && storedPlan.exam === true ? storedPlan : null;
  todayIndex = buildPlan(chosen, stored ? stored.startedAt : now, stored ? stored.done : {}, now).today ?? -1;
  main.innerHTML = `<div class="zg-wrap">
  <section class="zg-hero">
    <p class="zg-eyebrow">${esc(t("zavrsni.eyebrow"))}</p>
    <h1 class="zg-title" data-zg-focus>${esc(t("zavrsni.title"))}</h1>
    <p class="zg-lead">${esc(t("zavrsni.lead"))}</p>
  </section>
  ${factsMarkup()}
  <div class="zg-wrap">
    <section class="zg-stack" aria-labelledby="zg-zavrsni-areas">
      <h2 class="zg-subtitle" id="zg-zavrsni-areas">${esc(t("zavrsni.areas.title"))}</h2>
      <p class="zg-hint">${esc(t("zavrsni.areas.lead"))}</p>
      ${areas.map((area) => areaMarkup(area, verdicts)).join("")}
    </section>
    ${planSection(chosen, stored, now)}
  </div>
</div>`;
  wirePlan();
  focusHeading(main);
}

function wirePlan() {
  main.querySelector("[data-zg-start]")?.addEventListener("click", () => {
    // One plan slot: a grade plan stored by /plan/ is invisible here, so ask before it is erased.
    if (typeof window.confirm === "function" && planOfOtherKind(loadPlan(), true) && !window.confirm(t("zavrsni.plan.start.confirm"))) return;
    savePlan({ exam: true, startedAt: Date.now(), done: {} });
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
    if (typeof window.confirm === "function" && !window.confirm(t("zavrsni.plan.drop.confirm"))) return;
    savePlan(null);
    render();
    focusHeading(main);
  });
}

boot();
