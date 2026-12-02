// site/js/pages/notebook.js - the wrong-answer notebook: every task missed in a diagnosis
// waits here, a retest asks it again, and two right answers in a row graduate it.
//
// The list, its filters and the print sheet are drawn from what storage holds; a retest
// runs in memory and writes each answer through learn.js and storage.js as it lands.

import { esc, focusHeading, hrefTo, initCommon, renderError, renderLoading, t } from "../common.js";
import { loadGrades, loadIndex, mergeGrades, topicOfQuestion } from "../data.js";
import { buildIndex } from "../engine/graph.js";
import { activeEntries, dueEntries, formatDate, graduatedEntries, markActivity, promoteOnGraduation, retest } from "../learn.js";
import { KEYS, loadActivity, loadMastery, loadNotebook, saveActivity, saveMastery, saveNotebook } from "../storage.js";
import { newlyUnlocked } from "../unlock.js";
import { displayAnswer, feedbackMarkup, renderMath, renderPrompt, renderQuestion, wireQuestion } from "../ui/question.js";

const FILTERS = ["due", "active", "graduated"];
const FILTER_KEYS = { due: "notebook.filter.due", active: "notebook.filter.active", graduated: "notebook.filter.graduated" };
const EMPTY_KEYS = { due: "notebook.empty.due", active: "notebook.empty.active", graduated: "notebook.empty.graduated" };
const DOT = " \u00b7 "; // a spaced middle dot, written as an escape to keep this file ASCII

let main = null;
let script = "lat";
let index = null; // the data index
let graph = null; // what buildIndex makes of it
let byId = new Map(); // topic id -> record of the data index
let qById = new Map(); // question id -> the question, with its topic
let filter = null; // what the reader picked; until then: due when there is due work, else active
let run = null; // the live retest: { queue, at, graduated }
let ticket = 0;

// ----- boot ----------------------------------------------------------------------------------

async function boot() {
  const context = initCommon();
  if (!context) return;
  main = document.getElementById("zg-main") || document.body;
  script = context.script;
  window.addEventListener("zg:cleared", () => {
    run = null;
    route();
  });
  // Another tab changed the notebook: draw it again, unless a retest is on screen.
  window.addEventListener("storage", (event) => {
    if (!run && (event.key === null || event.key === KEYS.notebook || event.key === KEYS.mastery)) route();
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
  await route();
}

/** Loads the bundles the entries ask from, prunes what the bank no longer holds, draws the list. */
async function route() {
  const my = ++ticket;
  try {
    let entries = loadNotebook();
    const grades = [...new Set(entries.map((entry) => entry.grade ?? byId.get(entry.topic)?.grade).filter(Number.isInteger))];
    qById = new Map();
    if (grades.length > 0) {
      const merged = mergeGrades(await loadGrades(grades, script));
      for (const [id, question] of Object.entries(merged.questions ?? {})) qById.set(id, { ...question, id, topic: topicOfQuestion(id) });
    }
    if (my !== ticket) return;
    const kept = entries.filter((entry) => qById.has(entry.questionId));
    if (kept.length !== entries.length) saveNotebook(kept);
    entries = kept;
    if (run) return questionScreen();
    listScreen(entries);
  } catch (error) {
    if (my === ticket) renderError(main, error);
  }
}

// ----- the list --------------------------------------------------------------------------------

function shownEntries(entries, now) {
  if (filter === "due") return dueEntries(entries, now);
  if (filter === "graduated") return graduatedEntries(entries);
  return [...activeEntries(entries)].sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0) || a.addedAt - b.addedAt);
}

function metaMarkup(entry, now) {
  const badges = [`<span class="zg-badge">${esc(t("notebook.entry.added", { date: formatDate(entry.addedAt) }))}</span>`];
  if (entry.graduatedAt) {
    badges.push(`<span class="zg-badge zg-badge-ok">${esc(t("notebook.entry.graduated.date", { date: formatDate(entry.graduatedAt) }))}</span>`);
  } else {
    badges.push(entry.dueAt !== null && entry.dueAt <= now
      ? `<span class="zg-badge zg-badge-warn">${esc(t("notebook.entry.due.today"))}</span>`
      : `<span class="zg-badge">${esc(t("notebook.entry.due.date", { date: formatDate(entry.dueAt) }))}</span>`);
    if (entry.streak > 0) badges.push(`<span class="zg-badge zg-badge-ok">${esc(t("notebook.entry.streak", { n: entry.streak }))}</span>`);
  }
  return badges.join("");
}

function entryMarkup(entry, now) {
  const question = qById.get(entry.questionId);
  const topic = byId.get(entry.topic);
  const grade = topic?.grade ?? entry.grade;
  const place = [
    `<a href="${esc(hrefTo("mapa/", { topic: entry.topic }))}">${esc(topic?.name ?? entry.topic)}</a>`,
    Number.isInteger(grade) ? esc(t("common.grade.n", { n: grade })) : "",
  ].filter(Boolean).join(DOT);
  const explanation = question.explanation ? `<p class="zg-hint">${renderMath(question.explanation)}</p>` : "";
  return `<article class="zg-card zg-entry">
  <p class="zg-eyebrow">${place}</p>
  <div class="zg-entry-prompt">${renderPrompt(question)}</div>
  <details class="zg-entry-answer">
    <summary>${esc(t("map.detail.sample.answer"))}</summary>
    <p>${renderMath(displayAnswer(question))}</p>${explanation}
  </details>
  <p class="zg-entry-meta">${metaMarkup(entry, now)}</p>
  <div class="zg-actions zg-entry-actions">
    <button type="button" class="zg-btn zg-btn-quiet" data-zg-delete="${esc(entry.questionId)}">${esc(t("notebook.entry.delete"))}</button>
  </div>
</article>`;
}

function listScreen(entries) {
  const now = Date.now();
  const counts = {
    due: dueEntries(entries, now).length,
    active: activeEntries(entries).length,
    graduated: graduatedEntries(entries).length,
  };
  if (!FILTERS.includes(filter)) filter = counts.due > 0 ? "due" : "active";
  const shown = shownEntries(entries, now);
  const tabs = FILTERS.map((name) => `<button type="button" class="zg-btn ${name === filter ? "zg-btn-primary" : "zg-btn-quiet"}" data-zg-filter="${name}" aria-pressed="${name === filter}">${esc(t(FILTER_KEYS[name], { n: counts[name] }))}</button>`);
  const retest = counts.due > 0
    ? `<button type="button" class="zg-btn zg-btn-primary" data-zg-retest="due">${esc(t("notebook.retest.due", { n: counts.due }))}</button>`
    : counts.active > 0
      ? `<button type="button" class="zg-btn zg-btn-primary" data-zg-retest="all">${esc(t("notebook.retest.all", { n: counts.active }))}</button>`
      : "";
  main.innerHTML = `<div class="zg-wrap zg-narrow">
  <h1 class="zg-title" data-zg-focus>${esc(t("notebook.title"))}</h1>
  <p class="zg-lead">${esc(t("notebook.lead"))}</p>
  <div class="zg-print-only"><h2>${esc(t("notebook.print.title", { date: formatDate(now) }))}</h2></div>
  <div class="zg-actions zg-notebook-tools" role="group" aria-label="${esc(t("notebook.title"))}">${tabs.join("")}</div>
  <div class="zg-actions">${retest}${shown.length > 0 ? `<button type="button" class="zg-btn zg-btn-secondary" data-zg-print>${esc(t("notebook.print"))}</button>` : ""}</div>
  <div class="zg-notebook-list">${shown.length > 0 ? shown.map((entry) => entryMarkup(entry, now)).join("") : `<p class="zg-note">${esc(t(EMPTY_KEYS[filter]))}</p>`}</div>
  ${shown.length > 0 ? `<section class="zg-print-only zg-print-answers"><h2>${esc(t("notebook.print.answers"))}</h2><ol>${shown.map((entry) => `<li>${renderMath(qById.get(entry.questionId).prompt)} \u2014 ${esc(displayAnswer(qById.get(entry.questionId)))}</li>`).join("")}</ol></section>` : ""}
</div>`;
  for (const button of main.querySelectorAll("[data-zg-filter]")) {
    button.addEventListener("click", () => {
      filter = button.dataset.zgFilter;
      listScreen(loadNotebook().filter((entry) => qById.has(entry.questionId)));
    });
  }
  main.querySelector("[data-zg-retest]")?.addEventListener("click", (event) => {
    const current = loadNotebook();
    const queue = (event.currentTarget.dataset.zgRetest === "due" ? dueEntries(current, Date.now()) : activeEntries(current)).map((entry) => entry.questionId);
    if (queue.length === 0) return;
    run = { queue, at: 0, graduated: 0 };
    questionScreen();
  });
  main.querySelector("[data-zg-print]")?.addEventListener("click", () => window.print());
  for (const button of main.querySelectorAll("[data-zg-delete]")) {
    button.addEventListener("click", () => {
      if (typeof window.confirm === "function" && !window.confirm(t("notebook.entry.delete.confirm"))) return;
      saveNotebook(loadNotebook().filter((entry) => entry.questionId !== button.dataset.zgDelete));
      listScreen(loadNotebook().filter((entry) => qById.has(entry.questionId)));
    });
  }
  focusHeading(main);
}

// ----- the retest ------------------------------------------------------------------------------

function questionScreen() {
  const question = qById.get(run.queue[run.at]);
  if (!question) {
    run.at += 1;
    return run.at >= run.queue.length ? doneScreen() : questionScreen();
  }
  main.innerHTML = `<div class="zg-wrap zg-narrow">
  <h1 class="zg-title" data-zg-focus>${esc(t("notebook.retest.title"))}</h1>
  <p class="zg-hint" role="status">${esc(t("notebook.retest.progress", { i: run.at + 1, n: run.queue.length }))}</p>
  ${renderQuestion(question, index, run.at + 1)}
</div>`;
  wireQuestion(main.querySelector("[data-zg-question]"), (answer) => answerReceived(question, answer), question);
  focusHeading(main);
}

function answerReceived(question, { correct, dontKnow }) {
  const now = Date.now();
  saveActivity(markActivity(loadActivity(), now));
  const outcome = retest(loadNotebook(), question.id, correct, now);
  saveNotebook(outcome.entries);
  let unlocked = [];
  if (outcome.graduated) {
    run.graduated += 1;
    const before = loadMastery();
    const after = promoteOnGraduation(before, outcome.entries, question.topic, now);
    saveMastery(after);
    unlocked = newlyUnlocked(graph, before, after);
  }
  const line = outcome.graduated ? "notebook.retest.graduated" : correct ? "notebook.retest.wait" : "notebook.retest.again";
  main.querySelector("[data-zg-feedback]")?.remove();
  // Practice, not diagnosis: the explanation is always shown with the verdict.
  main.querySelector("[data-zg-question]").insertAdjacentHTML("afterend", feedbackMarkup({ correct, dontKnow, explanation: question.explanation ?? "" }));
  const box = main.querySelector("[data-zg-feedback]");
  box.querySelector(".zg-feedback-verdict").insertAdjacentHTML("afterend", `<p class="zg-hint">${esc(t(line))}</p>`);
  if (unlocked.length > 0) {
    const names = unlocked.map((id) => byId.get(id)?.name ?? id).join(", ");
    box.querySelector(".zg-actions").insertAdjacentHTML("beforebegin", `<p class="zg-hint">${esc(t("notebook.unlock.opened", { names }))}</p>`);
  }
  box.querySelector("[data-zg-next]").addEventListener("click", () => {
    run.at += 1;
    if (run.at >= run.queue.length) doneScreen();
    else questionScreen();
  });
  box.focus();
}

function doneScreen() {
  const left = activeEntries(loadNotebook()).length;
  main.innerHTML = `<div class="zg-wrap zg-narrow">
  <section class="zg-card zg-stack">
    <h1 class="zg-subtitle" data-zg-focus>${esc(t("notebook.done.title"))}</h1>
    <p>${esc(t("notebook.done.text", { graduated: run.graduated, left }))}</p>
    <div class="zg-actions"><button type="button" class="zg-btn zg-btn-primary" data-zg-back>${esc(t("notebook.done.back"))}</button></div>
  </section>
</div>`;
  main.querySelector("[data-zg-back]").addEventListener("click", () => {
    run = null;
    // The due pile the run started from may be empty now: pick the default view again.
    if (filter === "due" && dueEntries(loadNotebook(), Date.now()).length === 0) filter = null;
    route();
  });
  focusHeading(main);
}

boot();