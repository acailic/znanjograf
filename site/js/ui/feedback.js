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

const TEMPLATE = "povratna-informacija.yml";
const ISSUES = "https://github.com/acailic/znanjograf/issues/new";

// Owner decision O4 (7 December 2026): GitHub issues is the only active channel.
// The mailto branch below is implemented and waits for an address; while this
// constant is empty, feedbackHref returns "" for the mailto channel and the UI
// offers only the GitHub button. To activate it, put the address here.
const MAILTO = "";

// Mail clients refuse addresses whose text grows past roughly two thousand
// characters, so the text is kept under this limit before it is encoded.
const LIMIT = 1800;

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
 * label the page shows for the scope, so both speak the same words) and
 * `withLog`, which alone adds the encoded answer log to the text.
 */
export function feedbackSummary(summary, index, { withLog = false, scope = null, log = null, script = "lat", date = Date.now(), scopeLabel = "" } = {}) {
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
  if (withLog && scope) lines.push(t("feedback.summary.log", { log: encodeSession({ scope, log: events }) }));
  return lines.join("\n");
}

/** The text, cut below the mail clients' limit when it is longer; the cut says it is one. */
function clip(text) {
  if (text.length <= LIMIT) return text;
  return `${text.slice(0, LIMIT - 1)}\u2026`;
}

/**
 * The address a submit click opens. The GitHub channel pre-fills the fields of
 * povratna-informacija.yml: `text` goes into its `summary` field, and every
 * entry of `fields` (role, agrees, comment) into the field of the same id; a
 * field without text is left out. The mailto channel returns "" while MAILTO is
 * empty (decision O4); with an address it folds the fields into the body.
 */
export function feedbackHref(text, channel = "github", fields = {}) {
  const body = clip(String(text ?? ""));
  if (channel === "mailto") {
    if (!MAILTO) return ""; // inactive until the owner records an address above
    const extra = Object.entries(fields ?? {})
      .filter(([, value]) => String(value ?? "").length > 0)
      .map(([key, value]) => `\n\n${key}: ${value}`)
      .join("");
    return `mailto:${MAILTO}?subject=${encodeURIComponent(t("feedback.subject"))}&body=${encodeURIComponent(`${body}${extra}`)}`;
  }
  const params = new URLSearchParams();
  params.set("template", TEMPLATE);
  params.set("title", t("feedback.subject"));
  params.set("summary", body);
  for (const [key, value] of Object.entries(fields ?? {})) {
    if (String(value ?? "").length > 0) params.set(key, String(value));
  }
  return `${ISSUES}?${params.toString()}`;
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
    if (typeof url === "string" && url !== "") openInNewTab(url);
  });
}
