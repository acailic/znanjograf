// site/js/ui/feedback.js - povratna informacija bez backenda (ideja C): a short
// summary of a diagnosis result the reader sends with one click to the project's
// GitHub issue form. Like report.js, the core is pure string building; only
// wireFeedback touches the page, and it writes nothing anywhere - the link is
// built on the submit click alone, and opening it leaves the browser.
//
// What the summary may say (decision C1 of the plan): the grade, the scope, the
// question count, the directly verified and inferred counts, the root topic ids
// with their verdicts, the script and the day. What it never says: a name, an
// entered answer, or any free text from this browser. The answer log joins the
// text only when the reader asks for it with the checkbox, and even then it is
// the session's own encoding (question ids and right/wrong, nothing else).

import { esc, focusHeading, t } from "../common.js";
import { encodeSession } from "../engine/encode.js";
import { dayKey } from "../learn.js";
import { ISSUES_NEW } from "./report.js";

const TEMPLATE = "povratna-informacija.yml";

// Plan decision O4 names mailto: to the owner as the first channel and a GitHub issue
// as the second. No address is recorded in the repository yet, so while this constant
// is empty feedbackHref returns "" for the mailto channel and the page offers only the
// GitHub form. Recording the address here turns the mailto channel on.
const MAILTO = "";

// The longest address each channel opens, counted after encoding, because that is what
// the receiver measures: mail clients refuse a mailto: link past roughly two thousand
// characters, GitHub an issue address past roughly eight thousand. Every text field of
// the link shares one budget, so neither the summary nor a long comment can break it.
const LIMITS = { github: 7000, mailto: 1800 };

// The values are the options of .github/ISSUE_TEMPLATE/povratna-informacija.yml,
// which prefill matches by exact text; the keys are the sentences of strings.js.
const ROLES = [
  ["Roditelj", "feedback.role.parent"],
  ["Nastavnik", "feedback.role.teacher"],
  ["U\u010denik", "feedback.role.pupil"],
];
const AGREES = [
  ["Da", "feedback.agrees.yes"],
  ["Delimi\u010dno", "feedback.agrees.partial"],
  ["Ne", "feedback.agrees.no"],
];

const number = (value) => Math.max(0, Number(value) || 0);

/** The grade of the scope: its own, or the grade of its one topic. Null when there is none (an exam, no scope). */
function gradeOf(scope, index) {
  if (Number.isInteger(scope?.grade)) return scope.grade;
  if (scope?.kind === "topic") {
    const topic = (Array.isArray(index?.topics) ? index.topics : []).find((entry) => entry?.id === scope.id);
    if (Number.isInteger(topic?.grade)) return topic.grade;
  }
  return null;
}

/** "id (verdict)" for every root of the summary; the engine's roots are its weak topics. */
function rootsOf(summary) {
  const roots = (Array.isArray(summary?.roots) ? summary.roots : []).map((root) => `${root?.id ?? "?"} (${root?.status ?? "weak"})`);
  return t(roots.length > 0 ? "feedback.summary.roots" : "feedback.summary.roots.none", { roots: roots.join(", ") });
}

/**
 * The plain text a feedback issue carries. `summary` is what the engine's
 * summarise() returned; `index` is the data index, read only for the grade of a
 * topic scope. Options: `scope` and `log` of the session, `script` ("lat" or
 * "cyr"), `date` (a Date or a time; only the day is written), `scopeLabel` (the
 * label the page shows for the scope, so both speak the same words). The answer
 * log is never part of it: feedbackLog makes that text, for the template's own field.
 */
export function feedbackSummary(summary, index, { scope = null, log = null, script = "lat", date = Date.now(), scopeLabel = "" } = {}) {
  const counts = summary?.counts ?? {};
  const events = Array.isArray(log) ? log : [];
  const lines = [
    t("feedback.summary.head"),
    t("feedback.summary.date", { date: dayKey(date instanceof Date ? date.getTime() : date) }),
    t("feedback.summary.script", { script: t(script === "cyr" ? "feedback.script.cyr" : "feedback.script.lat") }),
  ];
  const grade = gradeOf(scope, index);
  if (grade !== null) lines.push(t("feedback.summary.grade", { grade }));
  if (scopeLabel) lines.push(t("feedback.summary.scope", { scope: scopeLabel }));
  lines.push(t("feedback.summary.asked", { n: events.length }));
  lines.push(
    t("feedback.summary.counts", {
      direct: number(counts.mastered) + number(counts.shaky) + number(counts.weak),
      inferred: number(counts.inferred),
      untested: number(counts.untested),
      mastered: number(counts.mastered),
      shaky: number(counts.shaky),
      weak: number(counts.weak),
    })
  );
  lines.push(rootsOf(summary));
  return lines.join("\n");
}

/**
 * The answer log as the session's own encoding (question ids and right/wrong, nothing
 * else), for the `log` field of the form. The page asks for it only when the reader
 * ticked the checkbox; without a scope there is no session to encode, and it is "".
 */
export function feedbackLog(scope, log) {
  if (!scope) return "";
  return t("feedback.summary.log", { log: encodeSession({ scope, log: Array.isArray(log) ? log : [] }) });
}

const encodedLength = (text) => encodeURIComponent(text).length;

/** The longest start of `text` whose encoding, with the cut mark, fits `budget`; whole when it fits. */
function clip(text, budget) {
  if (encodedLength(text) <= budget) return text;
  const chars = Array.from(text); // whole code points, so a cut never splits a surrogate pair
  let low = 0;
  let high = chars.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (encodedLength(`${chars.slice(0, mid).join("")}\u2026`) <= budget) low = mid;
    else high = mid - 1;
  }
  return low === 0 ? "" : `${chars.slice(0, low).join("")}\u2026`;
}

/**
 * The fields of a link, each cut so that all of them together stay inside the channel's
 * budget. They are served in order - role and agreement, the summary, the comment, the
 * log - so a long comment is cut before the summary is. The log is kept whole or left
 * out: a cut encoding no longer decodes.
 */
function fit(entries, budget) {
  let left = budget;
  const kept = [];
  for (const [key, value] of entries) {
    const text = String(value ?? "");
    if (text.length === 0) continue;
    const piece = key === "log" ? (encodedLength(text) <= left ? text : "") : clip(text, left);
    if (piece.length === 0) continue;
    kept.push([key, piece]);
    left -= encodedLength(piece);
  }
  return kept;
}

/**
 * The address a submit click opens. The GitHub channel pre-fills the fields of
 * povratna-informacija.yml: `text` goes into its `summary` field, and every
 * entry of `fields` (role, agrees, comment, log) into the field of the same id; a
 * field without text is left out. The mailto channel returns "" while MAILTO is
 * empty (decision O4); with an address it folds the fields into the body.
 */
export function feedbackHref(text, channel = "github", fields = {}) {
  const { role, agrees, comment, log } = fields ?? {};
  const order = [["role", role], ["agrees", agrees], ["summary", text], ["comment", comment], ["log", log]];
  if (channel === "mailto") {
    if (!MAILTO) return ""; // inactive until the owner records an address above
    const subject = `subject=${encodeURIComponent(t("feedback.subject"))}`;
    const label = (key) => (key === "summary" ? "" : `${key}: `);
    // What the body adds around the values when every field is kept: a label per field and
    // a blank line between fields. Reserving all of it keeps the cut on the safe side.
    const frame = order.reduce((sum, [key]) => sum + encodedLength(label(key)), 0) + encodedLength("\n\n") * (order.length - 1);
    const parts = fit(order, LIMITS.mailto - `mailto:${MAILTO}?${subject}&body=`.length - frame);
    const body = parts.map(([key, value]) => `${label(key)}${value}`).join("\n\n");
    return `mailto:${MAILTO}?${subject}&body=${encodeURIComponent(body)}`;
  }
  const params = new URLSearchParams();
  params.set("template", TEMPLATE);
  params.set("title", t("feedback.subject"));
  for (const [key, value] of fit(order, LIMITS.github)) params.set(key, value);
  return `${ISSUES_NEW}?${params.toString()}`;
}

// ----- the page pieces ---------------------------------------------------------------------

/** The button on the result screen that opens the form. Demo and shared results show none. */
export function feedbackButtonMarkup() {
  return `<button type="button" class="zg-btn zg-btn-secondary" data-zg-feedback-open aria-controls="zg-feedback-panel" aria-expanded="false">${esc(t("feedback.open"))}</button>`;
}

/**
 * The inline form: who is writing, whether the result agrees with what you know
 * about the child, an optional comment, and the answer-log checkbox, off by
 * default. It starts closed; the link is built only when the form is submitted.
 */
export function feedbackPanelMarkup() {
  const radios = (name, entries) =>
    entries.map(([value, key]) => `<label class="zg-radio"><input type="radio" name="${name}" value="${esc(value)}"><span class="zg-radio-text">${esc(t(key))}</span></label>`).join("");
  return `<section class="zg-card zg-feedback-panel" id="zg-feedback-panel" data-zg-feedback-panel hidden aria-labelledby="zg-feedback-title">
  <h2 class="zg-subtitle" id="zg-feedback-title" data-zg-focus tabindex="-1">${esc(t("feedback.panel.title"))}</h2>
  <p class="zg-hint">${esc(t("feedback.panel.text"))}</p>
  <form data-zg-feedback-form novalidate>
    <fieldset class="zg-fieldset">
      <legend>${esc(t("feedback.form.role"))}</legend>
      ${radios("zg-feedback-role", ROLES)}
    </fieldset>
    <fieldset class="zg-fieldset">
      <legend>${esc(t("feedback.form.agrees"))}</legend>
      ${radios("zg-feedback-agrees", AGREES)}
    </fieldset>
    <div class="zg-field">
      <label for="zg-feedback-comment">${esc(t("feedback.form.comment"))}</label>
      <textarea class="zg-input" id="zg-feedback-comment" data-zg-feedback-comment rows="3"></textarea>
    </div>
    <label class="zg-radio"><input type="checkbox" data-zg-feedback-log><span class="zg-radio-text">${esc(t("feedback.form.log"))}</span></label>
    <p class="zg-hint">${esc(t("feedback.form.log.hint"))}</p>
    <p class="zg-note zg-note-warn" role="status" data-zg-feedback-required hidden></p>
    <div class="zg-actions">
      <button type="submit" class="zg-btn zg-btn-primary">${esc(t("feedback.form.submit"))}</button>
      <button type="button" class="zg-btn zg-btn-quiet" data-zg-feedback-cancel>${esc(t("feedback.form.cancel"))}</button>
    </div>
  </form>
</section>`;
}

/** Opens `url` in a new tab the way the JSON export opens a download: a link that clicks itself. */
function openInNewTab(url) {
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  document.body.append(link);
  link.click();
  link.remove();
}

/**
 * Wires the button and the panel that mountResult drew. `build(values)` is the
 * page's callback: it makes the address from {role, agrees, comment, withLog}
 * and returns a string (or "" when there is nothing to open). Nothing here
 * writes to storage - the only effect of a submit is the new tab.
 */
export function wireFeedback(root, build) {
  const open = root?.querySelector?.("[data-zg-feedback-open]");
  const panel = root?.querySelector?.("[data-zg-feedback-panel]");
  if (!open || !panel || typeof build !== "function") return;
  const form = panel.querySelector("[data-zg-feedback-form]");
  const required = panel.querySelector("[data-zg-feedback-required]");
  open.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    open.setAttribute("aria-expanded", panel.hidden ? "false" : "true");
    if (!panel.hidden) {
      required.hidden = true;
      focusHeading(panel);
    }
  });
  panel.querySelector("[data-zg-feedback-cancel]")?.addEventListener("click", () => {
    panel.hidden = true;
    open.setAttribute("aria-expanded", "false");
    open.focus();
  });
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const role = form.querySelector("input[name=zg-feedback-role]:checked");
    const agrees = form.querySelector("input[name=zg-feedback-agrees]:checked");
    if (!role || !agrees) {
      required.hidden = false;
      required.textContent = t("feedback.form.required");
      (role ?? agrees ?? form.querySelector("input[name=zg-feedback-role]"))?.focus();
      return;
    }
    let url = "";
    try {
      url = build({
        role: role.value,
        agrees: agrees.value,
        comment: form.querySelector("[data-zg-feedback-comment]")?.value ?? "",
        withLog: form.querySelector("[data-zg-feedback-log]")?.checked === true,
      });
    } catch (error) {
      console.error(error);
    }
    // A submit that opens nothing has to say so: the status note is the reader's only cue.
    if (typeof url !== "string" || url === "") {
      required.hidden = false;
      required.textContent = t("feedback.form.failed");
      return;
    }
    openInNewTab(url);
  });
}
