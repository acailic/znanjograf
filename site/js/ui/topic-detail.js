// site/js/ui/topic-detail.js - the detail panel a topic gets on the map and on the atlas:
// what the topic is about, what the pupil should be able to do, its outcomes, a sample
// question and the whole bank, the review note, the checks and the prerequisite lists.
// The builders are strings; the one async fill reads the grade bundle. The page owns its
// state (filters, history, the graph) and hands in what the panel needs.

import { esc, t } from "../common.js";
import { findOutcome, loadGrade, loadOutcomes, topicOfQuestion } from "../data.js";
import { lockedPrereqs } from "../unlock.js";
import { displayAnswer, renderMath, renderPrompt } from "./question.js";
import { outcomeItemMarkup } from "./result.js";

const DOT = " \u00b7 "; // a spaced middle dot, written as an escape to keep this file ASCII

export const STRENGTH_KEYS = { hard: "strength.hard", soft: "strength.soft" };
export const MATCH_KEYS = { exact: "match.exact", partial: "match.partial" };
export const LEVEL_KEYS = { basic: "review.level.basic", standard: "review.level.standard" };
export const CHECK_KEYS = { verify: "map.detail.checks.verify", "blind-solve": "map.detail.checks.blind", classify: "map.detail.checks.classify", cueing: "map.detail.checks.cueing" };

/** "5. razred, Jedinica": the line over every topic title. */
export function topicPlace(topic) {
  return [Number.isInteger(topic.grade) ? t("common.grade.n", { n: topic.grade }) : "", topic.unit].filter(Boolean).join(DOT);
}

/** A list of prerequisite or dependent edges: name, strength, the page's verdict, the reason. */
export function edgeList(edges, { emptyKey, reasonOf = () => "", stateOf = () => ({}), topicHref, byId }) {
  if (edges.length === 0) return `<p class="zg-hint">${esc(t(emptyKey))}</p>`;
  const items = edges.map((edge) => {
    const reason = reasonOf(edge.id);
    const { badge = "", hint = "" } = stateOf(edge);
    return `<li class="zg-edge"><span class="zg-edge-head"><a class="zg-topiclink" href="${esc(topicHref(edge.id))}">${esc(byId.get(edge.id)?.name ?? edge.id)}</a><span class="zg-badge">${esc(t(STRENGTH_KEYS[edge.strength] ?? "strength.soft"))}</span>${badge}</span>${hint ? `<p class="zg-hint zg-edge-reason">${esc(hint)}</p>` : ""}${reason ? `<p class="zg-hint zg-edge-reason">${renderMath(reason)}</p>` : ""}</li>`;
  });
  return `<ul class="zg-edges">${items.join("")}</ul>`;
}

/** The badges an edge list adds from the reader's stored verdicts: an unmet hard prerequisite, an open bridge, what is still missing. */
export function edgeStates({ mastery = {}, ready = new Set(), graph, byId }) {
  const prereqState = (edge) => edge.strength === "hard" && mastery[edge.id] !== "mastered"
    ? { badge: `<span class="zg-badge zg-badge-warn">${esc(t("map.detail.prereq.needed"))}</span>` }
    : {};
  const dependentState = (edge) => {
    if (ready.has(edge.id)) {
      return ["mastered", "shaky", "weak"].includes(mastery[edge.id])
        ? {}
        : { badge: `<span class="zg-badge zg-badge-ok">${esc(t("map.detail.unlocked"))}</span>` };
    }
    const names = lockedPrereqs(graph, mastery, edge.id).map((prereq) => byId.get(prereq.id)?.name ?? prereq.id).join(", ");
    return { hint: t("map.detail.locked", { names }) };
  };
  return { prereqState, dependentState };
}

function aliasMarkup(aliasFrom, targets, ctx) {
  // The names are links built here; the old id comes from the fragment, so it is escaped first.
  const names = targets.map((id) => `<a href="${esc(ctx.topicHref(id))}">${esc(ctx.byId.get(id)?.name ?? id)}</a>`).join(", ");
  return `<p class="zg-note" role="status">${t("map.detail.aliasHtml", { old: esc(aliasFrom), names })}</p>`;
}

/**
 * The panel markup for one topic. The caller hands in what it alone knows: the actions it
 * offers, the graph section (the atlas has none - the plate is the graph), the links and the
 * state of the edges. `orderHtml` is an optional line under the eyebrow.
 */
export function detailMarkup(topic, ctx) {
  const prereqState = ctx.prereqState ?? (() => ({}));
  const dependentState = ctx.dependentState ?? (() => ({}));
  return `<p class="zg-eyebrow">${esc(topicPlace(topic))}</p>
  ${ctx.orderHtml ?? ""}
  <h2 class="zg-subtitle" id="zg-detail-title" data-zg-focus tabindex="-1">${esc(topic.name)}</h2>
  <div class="zg-actions">${ctx.actionsHtml ?? ""}</div>
  ${ctx.aliasFrom ? aliasMarkup(ctx.aliasFrom, ctx.targets ?? [], ctx) : ""}
  ${ctx.graphHtml ?? ""}
  <dl class="zg-props">
    <dt>${esc(t("map.detail.summary"))}</dt><dd data-zg-slot="summary"><span class="zg-muted">${esc(t("common.loading"))}</span></dd>
    <dt>${esc(t("map.detail.mastery"))}</dt><dd data-zg-slot="mastery"></dd>
    <dt>${esc(t("map.detail.outcomes"))}</dt><dd data-zg-slot="outcomes"></dd>
    <dt>${esc(t("map.detail.sample"))}</dt><dd data-zg-slot="sample"></dd>
    ${ctx.levelsSlot ? `<dt>${esc(t("karta.detail.levels.label"))}</dt><dd data-zg-slot="levels"></dd>` : ""}
    <dd data-zg-slot="review"></dd>
    <dt>${esc(t("map.detail.prereq"))}</dt><dd data-zg-slot="prereq">${edgeList(ctx.graph.prereqsOf(topic.id), { emptyKey: "map.detail.prereq.none", reasonOf: (id) => ctx.reasonOf(topic.id, id), stateOf: prereqState, topicHref: ctx.topicHref, byId: ctx.byId })}</dd>
    <dt>${esc(t("map.detail.required"))}</dt><dd data-zg-slot="required">${edgeList(ctx.graph.dependentsOf(topic.id), { emptyKey: "map.detail.required.none", reasonOf: (id) => ctx.reasonOf(id, topic.id), stateOf: dependentState, topicHref: ctx.topicHref, byId: ctx.byId })}</dd>
  </dl>`;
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
function checksMarkup(topic, questions, passed, ctx) {
  if (!passed || typeof passed !== "object" || ctx.passedEdges === null) return "";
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
    ...ctx.graph.prereqsOf(topic.id).map((edge) => `${topic.id}>${edge.id}`),
    ...ctx.graph.dependentsOf(topic.id).map((edge) => `${edge.id}>${topic.id}`),
  ];
  if (edges.length > 0) chips.push(chip(edges.filter((id) => ctx.passedEdges.has(id)).length, edges.length, "map.detail.checks.edges"));
  if (chips.length === 0) return "";
  return `<dt>${esc(t("map.detail.checks"))}</dt><dd data-zg-slot="checks"><p class="zg-checks">${chips.join("")}</p><p class="zg-hint">${esc(t("map.detail.checks.hint"))}</p></dd>`;
}

/** Fills what needs the grade bundle: summary, mastery, a sample question, the review, the outcomes. */
export async function fillDetail(panel, topic, ctx) {
  const isCurrent = ctx.isCurrent ?? (() => true);
  const put = (slot, html) => {
    const element = panel.querySelector(`[data-zg-slot="${slot}"]`);
    if (element) element.innerHTML = html;
  };
  try {
    const bundle = await loadGrade(topic.grade, ctx.script);
    if (!isCurrent()) return;
    const record = bundle?.topics?.[topic.id] ?? {};
    put("summary", record.summary ? renderMath(record.summary) : "");
    // A topic nothing precedes says instead why it stands on its own.
    const rootReason = typeof record.root_reason === "string" ? record.root_reason.trim() : "";
    if (rootReason && ctx.graph.prereqsOf(topic.id).length === 0) put("prereq", `<p class="zg-hint">${renderMath(rootReason)}</p>`);
    const mastery = Array.isArray(record.mastery) ? record.mastery : [];
    put("mastery", mastery.length === 0 ? "" : `<span class="zg-hint">${esc(t("map.detail.mastery.lead"))}</span><ul>${mastery.map((item) => `<li>${renderMath(item)}</li>`).join("")}</ul>`);
    const questions = Object.entries(bundle?.questions ?? {}).filter(([id]) => topicOfQuestion(id) === topic.id).map(([id, question]) => ({ ...question, id }));
    put("sample", sampleMarkup(pickSample(questions)));
    if (panel.querySelector('[data-zg-slot="levels"]')) {
      const counts = questionLevels(questions);
      put("levels", `<p class="zg-hint">${esc(t("karta.detail.levels", { basic: counts.basic, standard: counts.standard }))}</p>`);
    }
    panel.querySelector('[data-zg-slot="sample"]')?.insertAdjacentHTML("afterend", bankMarkup(questions));
    panel.querySelector('[data-zg-slot="required"]')?.insertAdjacentHTML("afterend", checksMarkup(topic, questions, bundle?.passed, ctx));
    put("review", reviewMarkup(record.review));

    const entries = (Array.isArray(record.curriculum) ? record.curriculum : []).filter((entry) => entry && entry.edition && entry.outcome);
    const editions = {};
    await Promise.all([...new Set(entries.map((entry) => entry.edition))].map(async (edition) => {
      editions[edition] = await loadOutcomes(edition, ctx.script).catch(() => null);
    }));
    if (!isCurrent()) return;
    put("outcomes", outcomesMarkup(entries, editions));
  } catch (error) {
    console.error(error);
    if (isCurrent()) put("summary", `<p class="zg-note zg-note-bad" role="alert">${esc(t("common.error.data"))}</p>`);
  }
}

/** The number of questions a grade bundle holds for one topic, by level; missing levels count zero. */
export function questionLevels(questions) {
  const counts = { basic: 0, standard: 0 };
  for (const question of questions) {
    if (counts[question.level] === undefined) counts[question.level] = 0;
    counts[question.level] += 1;
  }
  return counts;
}