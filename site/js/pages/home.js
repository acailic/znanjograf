// site/js/pages/home.js - the promise, what this browser has learned, the three steps, the way
// in by grade or through the map, and how large the graph is. Every number comes from the data index.

import { esc, hrefTo, initCommon, parseHash, t } from "../common.js";
import { currentScript, loadIndex } from "../data.js";
import { activeEntries, dueEntries, masteryCounts, streakOf } from "../learn.js";
import { KEYS, loadActivity, loadMastery, loadNotebook } from "../storage.js";
import { calendarMarkup } from "../ui/activity.js";
import { verdictsOf } from "../ui/mastery.js";
import { demoTopic, rootRedirect } from "../catalog.js";

const BLIND_SHOWN = 6; // weak topics listed on the home page; the rest are counted

let index = null; // the data index, once read
const byId = new Map(); // topic id -> record of the data index, for the names of weak topics

/** The grades the data covers, lowest first. */
function gradesOf(index) {
  const grades = Array.isArray(index?.grades) ? index.grades.filter((grade) => Number.isInteger(grade)) : [];
  return grades.length > 0 ? [...grades].sort((a, b) => a - b) : [];
}

/** The number of questions, wherever the index keeps its counts; null when it keeps none. */
function countQuestions(index) {
  const walk = (node) => {
    if (!node || typeof node !== "object") return null;
    if (typeof node.questions === "number") return node.questions;
    for (const child of Object.values(node)) {
      const found = walk(child);
      if (found !== null) return found;
    }
    return null;
  };
  return walk(index?.counts);
}

function markup() {
  // The three steps are marked up in strings.js (keys ending in Html), so they go in unescaped.
  const step = (key) => `<li><p>${t(key)}</p></li>`;
  return `<div class="zg-wrap">
  <section class="zg-hero">
    <h1 class="zg-title" data-zg-focus>${esc(t("home.title"))}</h1>
    <p class="zg-lead">${esc(t("home.lead"))}</p>
  </section>
  <section class="zg-section" aria-labelledby="zg-home-learn">
    <h2 class="zg-subtitle" id="zg-home-learn">${esc(t("home.learn.title"))}</h2>
    <div data-zg-learn></div>
  </section>
  <section class="zg-section" aria-labelledby="zg-home-steps">
    <h2 class="zg-subtitle" id="zg-home-steps">${esc(t("home.steps.title"))}</h2>
    <ol class="zg-steps">${step("home.steps.pickHtml")}${step("home.steps.answerHtml")}${step("home.steps.seeHtml")}</ol>
  </section>
  <section class="zg-section" aria-labelledby="zg-home-grades">
    <h2 class="zg-subtitle" id="zg-home-grades">${esc(t("home.grades.title"))}</h2>
    <p>${esc(t("home.grades.text"))}</p>
    <ul class="zg-grades" data-zg-grades></ul>
    <div class="zg-grade-progress" data-zg-grade-progress></div>
  </section>
  <section class="zg-section" aria-labelledby="zg-home-demo"><h2 class="zg-subtitle" id="zg-home-demo">${esc(t("home.demo.title"))}</h2><p data-zg-demo></p></section>
  <section class="zg-section" aria-labelledby="zg-home-map">
    <h2 class="zg-subtitle" id="zg-home-map">${esc(t("home.map.title"))}</h2>
    <p>${esc(t("home.map.text"))}</p>
    <p><a class="zg-btn zg-btn-secondary" href="${esc(hrefTo("mapa/"))}">${esc(t("home.map.link"))}</a></p>
  </section>
  <section class="zg-section" aria-labelledby="zg-home-stats">
    <h2 class="zg-subtitle" id="zg-home-stats">${esc(t("home.stats.title"))}</h2>
    <dl class="zg-stats" data-zg-stats></dl>
  </section>
</div>`;
}

function fill(root, index) {
  root.querySelector("[data-zg-grades]").innerHTML = gradesOf(index).map((grade) => {
    const label = t("home.grades.link", { n: grade });
    return `<li><a class="zg-grade" href="${esc(hrefTo("razred/", { grade }))}" aria-label="${esc(label)}">${esc(t("common.grade.n", { n: grade }))}</a></li>`;
  }).join("");

  const mastery = verdictsOf();
  root.querySelector("[data-zg-grade-progress]").innerHTML = gradesOf(index).map((grade) => {
    const topics = (index.topics || []).filter((topic) => topic.grade === grade);
    const counts = masteryCounts(topics, mastery);
    const share = (n) => counts.total === 0 ? "0%" : `${Math.round((n / counts.total) * 1000) / 10}%`;
    const segment = (status) => counts[status] === 0 ? "" : `<span class="zg-unit-bar-seg zg-unit-bar-seg--${status}" style="width:${share(counts[status])}"></span>`;
    return `<section class="zg-grade-row"><a href="${esc(hrefTo("razred/", { grade }))}">${esc(t("common.grade.n", { n: grade }))}</a><div class="zg-unit-bar" aria-hidden="true">${segment("mastered")}${segment("shaky")}${segment("weak")}${segment("untested")}</div><span class="zg-hint">${esc(t("home.grades.progress", { done: counts.mastered, total: counts.total }))}</span></section>`;
  }).join("");

  const demo = demoTopic(index);
  const demoBox = root.querySelector("[data-zg-demo]");
  if (demoBox && demo) demoBox.innerHTML = `<a class="zg-btn zg-btn-secondary" href="${esc(hrefTo("dijagnostika/", { topic: demo.id }))}">${esc(t("home.demo.link", { name: demo.name }))}</a>`;

  const questions = countQuestions(index);
  const stat = (key, value) => `<div><dt>${esc(t(key))}</dt><dd>${esc(value)}</dd></div>`;
  root.querySelector("[data-zg-stats]").innerHTML = [
    stat("home.stats.topics", Array.isArray(index?.topics) ? index.topics.length : 0),
    stat("home.stats.edges", Array.isArray(index?.edges) ? index.edges.length : 0),
    questions === null ? "" : stat("home.stats.questions", questions),
    stat("home.stats.grades", gradesOf(index).length),
  ].join("");
}

/** What this browser has learned so far: the notebook, the verdicts, the streak and the weak topics, no data needed. */
function fillLearn(root) {
  const box = root.querySelector("[data-zg-learn]");
  if (!box) return;
  const entries = loadNotebook();
  const now = Date.now();
  const activity = loadActivity();
  const due = dueEntries(entries, now).length;
  const active = activeEntries(entries).length;
  const mastery = loadMastery();
  const mastered = Object.values(mastery).filter((record) => record?.status === "mastered").length;
  const streak = streakOf(activity, now);
  const calendar = calendarMarkup(activity, now);
  const blind = Object.entries(mastery)
    .filter(([id, record]) => (record?.status === "weak" || record?.status === "shaky") && byId.has(id))
    .map(([id, record]) => ({ id, status: record.status, ...byId.get(id) }));
  if (active === 0 && mastered === 0 && streak === 0 && blind.length === 0) {
    box.innerHTML = `<p class="zg-hint">${esc(t("home.learn.none"))}</p>
    <p><a class="zg-btn zg-btn-secondary" href="${esc(hrefTo("dijagnostika/"))}">${esc(t("diag.start"))}</a></p>
    ${calendar}`;
    return;
  }
  const chip = (key, n, extra = "") => `<li class="zg-learn-item${extra}">${esc(t(key, { n }))}</li>`;
  const shown = blind.slice(0, BLIND_SHOWN);
  const planGrade = blind.reduce((top, topic) => Math.max(top, topic.grade ?? 0), 0) || gradesOf(index).at(-1);
  box.innerHTML = `<ul class="zg-learn-row">
    ${chip("home.learn.due", due, due > 0 ? " zg-learn-item--due" : "")}
    ${chip("home.learn.active", active)}
    ${chip("home.learn.mastered", mastered)}
    ${chip("home.learn.streak", streak)}
  </ul>
  ${blind.length > 0 ? `<section class="zg-blind" aria-labelledby="zg-blind-title">
    <h3 class="zg-label" id="zg-blind-title">${esc(t("home.learn.blind.title"))}</h3>
    <ul class="zg-blind-list">${shown.map((topic) => `<li><span class="zg-dot zg-dot--${topic.status}" aria-hidden="true"></span><a href="${esc(hrefTo("mapa/", { topic: topic.id }))}">${esc(topic.name)}</a><a class="zg-btn zg-btn-quiet" href="${esc(hrefTo("dijagnostika/", { topic: topic.id }))}">${esc(t("home.learn.blind.again"))}</a></li>`).join("")}</ul>
    ${blind.length > shown.length ? `<p class="zg-hint">${esc(t("home.learn.blind.more", { n: blind.length - shown.length }))}</p>` : ""}
  </section>` : ""}
  <div class="zg-actions">
    <a class="zg-btn zg-btn-primary" href="${esc(hrefTo("greske/"))}">${esc(t("home.learn.link"))}</a>
    ${blind.length > 0 && planGrade ? `<a class="zg-btn zg-btn-secondary" href="${esc(hrefTo("plan/", { grade: planGrade }))}">${esc(t("home.learn.plan"))}</a>` : ""}
  </div>
  ${calendar}`;
}

/** What the two data-driven sections say when the index could not be read. */
function failed(root) {
  root.querySelector("[data-zg-stats]").innerHTML = "";
  root.querySelector("[data-zg-grades]").innerHTML = `<li class="zg-note zg-note-bad" role="alert">${esc(t("common.error.data"))}</li>`;
}

async function main() {
  const context = initCommon();
  if (!context) return;
  const root = document.getElementById("zg-main") || document.body;
  let loaded;
  try {
    loaded = await loadIndex(context.script || currentScript());
  } catch (error) {
    root.innerHTML = markup();
    failed(root);
    console.error(error);
    return;
  }
  const redirect = rootRedirect(loaded, parseHash(location.hash));
  if (redirect) { location.replace(hrefTo(redirect.path, redirect.params)); return; }
  index = loaded;
  root.innerHTML = markup();
  for (const topic of index?.topics ?? []) byId.set(topic.id, topic);
  fillLearn(root);
  window.addEventListener("zg:cleared", () => fillLearn(root));
  window.addEventListener("storage", (event) => {
    if (event.key === null || event.key === KEYS.notebook || event.key === KEYS.mastery || event.key === KEYS.activity || event.key === KEYS.plan) fillLearn(root);
    if (index && (event.key === null || event.key === KEYS.mastery)) fill(root, index);
  });
  try {
    fill(root, index);
  } catch (error) {
    console.error(error);
    failed(root);
  }
}

main();
