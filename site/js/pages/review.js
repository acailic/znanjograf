// site/js/pages/review.js - the printable teacher review sheet for one grade.

import { esc, hrefTo, initCommon, parseHash, renderError, renderLoading, t } from "../common.js";
import { loadGrade, loadIndex, loadOutcomes } from "../data.js";
import { displayAnswer, renderMath, renderPrompt } from "../ui/question.js";
import { outcomeItemMarkup } from "../ui/result.js";
import { sheetOf } from "../review-sheet.js";

const DOT = " \u00b7 ";
const AREA_KEYS = { numbers: "area.numbers", geometry: "area.geometry", data: "area.data" };
const STRENGTH_KEYS = { hard: "strength.hard", soft: "strength.soft" };
const LEVEL_KEYS = { basic: "review.level.basic", standard: "review.level.standard" };
const ANSWER_SLOT = "\u0000";

let main = null;
let script = "lat";
let index = null;
let ticket = 0;

async function boot() {
  const context = initCommon();
  if (!context) return;
  script = context.script;
  main = document.getElementById("zg-main") || document.body;
  renderLoading(main);
  try {
    index = await loadIndex(script);
  } catch (error) {
    renderError(main, error);
    return;
  }
  window.addEventListener("hashchange", render);
  render();
}

function gradesOf() {
  return [...new Set((index?.topics || []).map((topic) => topic.grade))]
    .filter((grade) => Number.isInteger(grade) && grade >= 1 && grade <= 8)
    .sort((left, right) => left - right);
}

function gradeLinks() {
  return `<ul class="zg-sheet-grades">${gradesOf().map((grade) => `<li><a class="zg-btn zg-btn-secondary" href="${esc(hrefTo("pregled/", { grade }))}">${esc(t("common.grade.n", { n: grade }))}</a></li>`).join("")}</ul>`;
}

function leadMarkup() {
  return esc(t("review.lead", { command: "python3 -m zg review add" }));
}

function chooserMarkup(missing = false) {
  const title = missing ? t("review.grade.missing") : t("review.pick");
  const intro = missing ? `<p class="zg-note zg-note-warn">${esc(t("review.pick"))}</p>` : "";
  return `<div class="zg-wrap zg-narrow">
  <h1 class="zg-title" data-zg-focus>${esc(title)}</h1>
  <p class="zg-lead">${leadMarkup()}</p>
  ${intro}
  ${gradeLinks()}
</div>`;
}

function gradeWasRequested() {
  return /(?:^#|&)razred=/.test(String(location.hash ?? ""));
}

function outcomeList(entries, editions) {
  if (entries.length === 0) return `<p class="zg-hint">${esc(t("map.detail.outcomes.none"))}</p>`;
  return `<ul class="zg-outcomes">${entries.map((entry) => `<li>${outcomeItemMarkup(entry, editions[entry.edition])}</li>`).join("")}</ul>`;
}

function prerequisiteList(prereqs) {
  if (prereqs.length === 0) return `<p class="zg-hint">${esc(t("map.detail.prereq.none"))}</p>`;
  const items = prereqs.map((prereq) => {
    const place = Number.isInteger(prereq.grade) ? t("common.grade.n", { n: prereq.grade }) : "";
    const strength = STRENGTH_KEYS[prereq.strength] ? t(STRENGTH_KEYS[prereq.strength]) : "";
    const meta = [place, strength].filter(Boolean).map(esc).join(DOT);
    return `<li><span>${esc(prereq.name)}</span>${meta ? `<span class="zg-sheet-meta">${meta}</span>` : ""}</li>`;
  });
  return `<ul class="zg-linklist">${items.join("")}</ul>`;
}

function masteryList(items) {
  if (items.length === 0) return "";
  return `<section class="zg-sheet-block"><h3>${esc(t("map.detail.mastery"))}</h3><ul>${items.map((item) => `<li>${renderMath(item)}</li>`).join("")}</ul></section>`;
}

function answerMarkup(question) {
  const [before = "", after = ""] = t("review.answer", { answer: ANSWER_SLOT }).split(ANSWER_SLOT);
  return `<p class="zg-sheet-answer"><strong>${esc(before)}</strong>${renderMath(displayAnswer(question))}${esc(after)}</p>`;
}

function choicesMarkup(question) {
  if (question.type !== "choice") return "";
  const choices = Array.isArray(question.choices) ? question.choices : [];
  return `<ul class="zg-sheet-choices">${choices.map((choice) => {
    const correct = choice?.id === question.answer;
    return `<li>${renderMath(choice?.text)}${correct ? ` <strong class="zg-sheet-correct">${esc(t("review.choice.correct"))}</strong>` : ""}</li>`;
  }).join("")}</ul>`;
}

function questionMarkup(question) {
  const level = LEVEL_KEYS[question.level] ? t(LEVEL_KEYS[question.level]) : "";
  const explanation = question.explanation ? `<p class="zg-sheet-explanation">${renderMath(question.explanation)}</p>` : "";
  return `<article class="zg-sheet-question">
  <p class="zg-eyebrow">${esc(level)}</p>
  ${renderPrompt(question)}
  ${choicesMarkup(question)}
  ${answerMarkup(question)}
  ${explanation}
  <div class="zg-sheet-checks">
    <p><span class="zg-sheet-checkbox" aria-hidden="true">&#9744;</span> ${esc(t("review.check.done"))}</p>
    <p>${esc(t("review.check.notes"))} <span class="zg-sheet-note-line" aria-hidden="true"></span></p>
  </div>
</article>`;
}

function topicMarkup(topic, editions) {
  const area = AREA_KEYS[topic.area] ? t(AREA_KEYS[topic.area]) : topic.area;
  const place = [topic.unit, area].filter(Boolean).join(DOT);
  const summary = topic.summary ? `<section class="zg-sheet-block"><h3>${esc(t("map.detail.summary"))}</h3><p>${renderMath(topic.summary)}</p></section>` : "";
  const outcomes = (Array.isArray(topic.curriculum) ? topic.curriculum : []).filter((entry) => entry && entry.edition && entry.outcome);
  const questions = Array.isArray(topic.questions) ? topic.questions : [];
  const questionContent = questions.length === 0
    ? `<p class="zg-hint">${esc(t("review.topic.questions.none"))}</p>`
    : questions.map(questionMarkup).join("");
  const prereqs = Array.isArray(topic.prereqs) ? topic.prereqs : [];

  return `<article class="zg-card zg-sheet-topic" aria-labelledby="zg-sheet-topic-${esc(topic.id)}">
  <p class="zg-eyebrow">${esc(place)}</p>
  <h2 class="zg-subtitle" id="zg-sheet-topic-${esc(topic.id)}">${esc(topic.name)}</h2>
  ${summary}
  ${masteryList(Array.isArray(topic.mastery) ? topic.mastery : [])}
  <section class="zg-sheet-block"><h3>${esc(t("map.detail.outcomes"))}</h3>${outcomeList(outcomes, editions)}</section>
  <section class="zg-sheet-block"><h3>${esc(t("review.prereqs"))}</h3>${prerequisiteList(prereqs)}</section>
  <section class="zg-sheet-block"><h3 class="zg-label">${esc(t("review.questions.title"))}</h3>${questionContent}</section>
</article>`;
}

function sheetMarkup(sheet, editions) {
  return `<div class="zg-wrap">
  <h1 class="zg-title" data-zg-focus>${esc(t("review.title", { n: sheet.grade }))}</h1>
  <p class="zg-lead">${leadMarkup()}</p>
  <div class="zg-actions">
    <button type="button" class="zg-btn zg-btn-primary" data-zg-print>${esc(t("review.print"))}</button>
    <a class="zg-btn zg-btn-secondary" href="${esc(hrefTo("pregled/"))}">${esc(t("review.grade.change"))}</a>
  </div>
  <div class="zg-sheet-topics">${sheet.topics.map((topic) => topicMarkup(topic, editions)).join("")}</div>
</div>`;
}

async function render() {
  const myTicket = ++ticket;
  const params = parseHash(location.hash);
  const grade = params.grade;
  if (!gradeWasRequested()) {
    main.innerHTML = chooserMarkup();
    return;
  }
  if (!Number.isInteger(grade) || !gradesOf().includes(grade)) {
    main.innerHTML = chooserMarkup(true);
    return;
  }

  // While the bundles load, the page keeps its heading: the status goes under it, not in place of everything.
  main.innerHTML = `<div class="zg-wrap">
  <h1 class="zg-title">${esc(t("review.title", { n: grade }))}</h1>
  <div data-zg-sheet-loading></div>
</div>`;
  renderLoading(main.querySelector("[data-zg-sheet-loading]"));
  try {
    const gradeData = await loadGrade(grade, script);
    if (myTicket !== ticket) return;
    const sheet = sheetOf(index, gradeData, grade);
    if (sheet.topics.length === 0) {
      main.innerHTML = chooserMarkup(true);
      return;
    }
    const editions = {};
    const editionIds = [...new Set(sheet.topics.flatMap((topic) => topic.curriculum.map((entry) => entry?.edition).filter(Boolean)))];
    await Promise.all(editionIds.map(async (edition) => {
      editions[edition] = await loadOutcomes(edition, script).catch(() => null);
    }));
    if (myTicket !== ticket) return;
    main.innerHTML = sheetMarkup(sheet, editions);
    main.querySelector("[data-zg-print]")?.addEventListener("click", () => window.print());
  } catch (error) {
    if (myTicket === ticket) renderError(main, error);
  }
}

boot();
