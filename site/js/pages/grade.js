// site/js/pages/grade.js - the overview of one grade (/razred/#razred=N): its units and topics
// with a line about each, the progress of this browser, and the ways in: the whole grade's
// diagnosis, the map and the teacher's sheet. Without a grade the page offers the grades.

import { esc, focusHeading, hrefTo, initCommon, parseHash, renderError, renderLoading, t } from "../common.js";
import { loadGrade, loadIndex } from "../data.js";
import { overviewOf } from "../overview.js";
import { KEYS } from "../storage.js";
import { dotMarkup, progressMarkup, unitBarMarkup, verdictsOf } from "../ui/mastery.js";
import { renderMath } from "../ui/question.js";

let main = null;
let script = "lat";
let index = null; // the data index
let ticket = 0; // a grade chosen while another is still loading wins

async function boot() {
  const context = initCommon();
  if (!context) return;
  main = document.getElementById("zg-main") || document.body;
  script = context.script;
  window.addEventListener("hashchange", () => render());
  // A diagnosis in another tab (or a cleared history) changes the colours of the topics.
  window.addEventListener("zg:cleared", () => render());
  window.addEventListener("storage", (event) => {
    if (event.key === null || event.key === KEYS.mastery || event.key === KEYS.notebook) render();
  });
  renderLoading(main);
  try {
    index = await loadIndex(script);
  } catch (error) {
    renderError(main, error);
    return;
  }
  render();
}

/** The grades the data covers, lowest first. */
function gradesOf() {
  const grades = (index?.topics || []).map((topic) => topic.grade).filter(Number.isInteger);
  return [...new Set(grades)].sort((a, b) => a - b);
}

const gradeTile = (grade) => `<li><a class="zg-grade" href="${esc(hrefTo("razred/", { grade }))}" aria-label="${esc(t("home.grades.link", { n: grade }))}">${esc(t("common.grade.n", { n: grade }))}</a></li>`;

function pickMarkup(grades) {
  return `<div class="zg-wrap">
  <section class="zg-hero">
    <h1 class="zg-title" data-zg-focus>${esc(t("grade.pick.title"))}</h1>
    <p class="zg-lead">${esc(t("grade.pick.text"))}</p>
  </section>
  <ul class="zg-grades">${grades.map(gradeTile).join("")}</ul>
</div>`;
}

function missingMarkup(grade) {
  return `<div class="zg-wrap"><section class="zg-hero">
  <h1 class="zg-title" data-zg-focus>${esc(t("grade.missing.title"))}</h1>
  <p class="zg-note zg-note-warn">${esc(t("grade.missing.text", { n: grade }))}</p>
</section>
<ul class="zg-grades">${gradesOf().map(gradeTile).join("")}</ul></div>`;
}

function topicMarkup(topic, mastery) {
  const questions = topic.questions > 0 ? `<p class="zg-hint">${esc(t("grade.topic.questions", { n: topic.questions }))}</p>` : "";
  const diagnose = `${t("grade.topic.diagnose")}: ${topic.name}`;
  return `<li class="zg-card zg-overview-item">
  <h3 class="zg-overview-name"><a href="${esc(hrefTo("mapa/", { topic: topic.id }))}">${dotMarkup(topic, mastery)}${esc(topic.name)}</a></h3>
  ${topic.summary ? `<p>${renderMath(topic.summary)}</p>` : ""}
  ${questions}
  <div class="zg-actions"><a class="zg-btn zg-btn-quiet" href="${esc(hrefTo("dijagnostika/", { topic: topic.id }))}" aria-label="${esc(diagnose)}">${esc(t("grade.topic.diagnose"))}</a></div>
</li>`;
}

function overviewMarkup(overview, mastery) {
  const stat = (key, value) => `<div><dt>${esc(t(key))}</dt><dd>${esc(value)}</dd></div>`;
  const units = overview.units
    .map((unit, at) => `<section class="zg-unit" aria-labelledby="zg-unit-${at}"><h3 class="zg-label" id="zg-unit-${at}">${esc(unit.name)}</h3>${unitBarMarkup(unit.topics, mastery)}<ul class="zg-overview">${unit.topics.map((topic) => topicMarkup(topic, mastery)).join("")}</ul></section>`)
    .join("");
  const gradeTopics = (index.topics || []).filter((topic) => topic.grade === overview.grade);
  return `<div class="zg-wrap">
  <section class="zg-hero">
    <p class="zg-eyebrow">${esc(t("grade.eyebrow"))}</p>
    <h1 class="zg-title" data-zg-focus>${esc(t("common.grade.n", { n: overview.grade }))}</h1>
    <p class="zg-lead">${esc(t("grade.lead"))}</p>
    <dl class="zg-stats">
      ${stat("home.stats.topics", overview.counts.topics)}
      ${stat("home.stats.questions", overview.counts.questions)}
      ${stat("home.stats.edges", overview.counts.edges)}
    </dl>
  </section>
  <div class="zg-actions">
    <a class="zg-btn zg-btn-primary" href="${esc(hrefTo("dijagnostika/", { grade: overview.grade }))}">${esc(t("grade.diagnose"))}</a>
    <a class="zg-btn zg-btn-secondary" href="${esc(hrefTo("mapa/", { grade: overview.grade }))}">${esc(t("grade.map"))}</a>
    <a class="zg-btn zg-btn-quiet" href="${esc(hrefTo("pregled/", { grade: overview.grade }))}">${esc(t("grade.sheet"))}</a>
  </div>
  ${progressMarkup(gradeTopics, mastery, overview.grade)}
  <section class="zg-section" aria-labelledby="zg-units">
    <h2 class="zg-subtitle" id="zg-units">${esc(t("grade.units"))}</h2>
    ${units}
  </section>
</div>`;
}

async function render() {
  const my = ++ticket;
  const grade = parseHash(location.hash).grade;
  if (grade === undefined) {
    main.innerHTML = pickMarkup(gradesOf());
    focusHeading(main);
    return;
  }
  // A grade the data does not cover has no bundle to load: say so before asking for it.
  if (!gradesOf().includes(grade)) {
    main.innerHTML = missingMarkup(grade);
    focusHeading(main);
    return;
  }
  try {
    const bundle = await loadGrade(grade, script);
    if (my !== ticket) return;
    main.innerHTML = overviewMarkup(overviewOf(index, bundle, grade), verdictsOf());
    focusHeading(main);
  } catch (error) {
    console.error(error);
    if (my === ticket) renderError(main, error);
  }
}

boot();
