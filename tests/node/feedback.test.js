// tests/node/feedback.test.js - the feedback module (ideja C): a plain-text summary
// of a result that never carries entered answers, a link that opens the GitHub
// issue form with the fields of the template on disk (owner decision O4: GitHub
// is the only active channel; the mailto branch waits for an address), the
// mailto-safe length limit, and the sentences both scripts resolve.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { decodeSession, encodeSession } from "../../site/js/engine/encode.js";
import { strings } from "../../site/js/strings.js";
import { feedbackButtonMarkup, feedbackHref, feedbackPanelMarkup, feedbackSummary } from "../../site/js/ui/feedback.js";

const SUMMARY = {
  roots: [{ id: "mat-sabiranje-do-10", confirmed: true, missed: ["mat-sabiranje-do-10-q3"] }],
  path: [{ id: "mat-sabiranje-do-10", status: "weak" }],
  shaky: ["mat-geometrijski-oblici"],
  untested: ["mat-brojevi-do-10"],
  outcomes: [],
  counts: { mastered: 2, shaky: 1, weak: 1, inferred: 3, untested: 1 },
};
const INDEX = { topics: [{ id: "mat-sabiranje-do-10", grade: 1, unit: "Brojevi", name: "Sabiranje do 10" }] };
const SCOPE = { kind: "topic", id: "mat-sabiranje-do-10" };
const LOG = [
  { questionId: "mat-sabiranje-do-10-q1", correct: true },
  { questionId: "mat-sabiranje-do-10-q2", correct: false },
];
const DATE = new Date(2026, 11, 7, 21, 30);
const LABEL = "tema Sabiranje do 10 (1. razred)";

const summary = (options = {}) => feedbackSummary(SUMMARY, INDEX, { scope: SCOPE, log: LOG, date: DATE, scopeLabel: LABEL, ...options });

test("the summary says what was checked and what it found", () => {
  const text = summary();
  assert.match(text, /Datum: 2026-12-07/, "the day only, without the time");
  assert.doesNotMatch(text, /21:30/);
  assert.match(text, /Pismo: latinica/);
  assert.match(text, /Razred: 1/, "the grade of the scope's topic, from the data index");
  assert.match(text, /Opseg: tema Sabiranje do 10 \(1\. razred\)/);
  assert.match(text, /Pitanja: 2/);
  assert.match(text, /direktno proverene teme 4/, "mastered + shaky + weak are the directly verified ones");
  assert.match(text, /izvedene 3/);
  assert.match(text, /neproverene 1/);
  assert.match(text, /savladane 2, nesigurne 1, za vežbanje 1/, "the verdicts weak, shaky and mastered, by count");
  assert.match(text, /Korenske teme: mat-sabiranje-do-10 \(weak\)/);
});

test("the answer log is in the text only with withLog", () => {
  const plain = summary();
  assert.doesNotMatch(plain, /v1\./, "no encoded log by default");
  assert.doesNotMatch(plain, /q1|q2|q3/, "no question id at all without the log");

  const encoded = encodeSession({ scope: SCOPE, log: LOG });
  const withLog = summary({ withLog: true });
  assert.match(withLog, /Tok odgovora: v1\./);
  assert.ok(withLog.includes(encoded), "the log is the session's own encoding");
  // What the log carries is only the question ids and whether they were right -
  // never the answers a pupil typed, which the session does not keep anywhere.
  const decoded = decodeSession(/Tok odgovora: (\S+)/.exec(withLog)[1]);
  assert.deepEqual(decoded.log, LOG.map((event) => ({ questionId: event.questionId, correct: event.correct })));
});

test("an exam scope names no grade, and a scope of no topic names none either", () => {
  const exam = feedbackSummary(SUMMARY, { topics: [] }, { scope: { kind: "exam", area: "brojevi" }, log: [], date: DATE, scopeLabel: "oblast ispita Brojevi i operacije" });
  assert.doesNotMatch(exam, /Razred:/);
  assert.match(exam, /Opseg: oblast ispita Brojevi i operacije/);
  const bare = feedbackSummary(SUMMARY, null, { date: DATE });
  assert.doesNotMatch(bare, /Razred:/);
  assert.doesNotMatch(bare, /Opseg:/);
  assert.match(bare, /Korenske teme: mat-sabiranje-do-10 \(weak\)/, "the roots come from the summary alone");
});

test("the href opens the GitHub issue form with the fields of the template on disk", () => {
  const template = readFileSync(new URL("../../.github/ISSUE_TEMPLATE/povratna-informacija.yml", import.meta.url), "utf8");
  assert.ok(template.includes('title: "[povratna informacija] "'), "the title prefix the helper encodes");
  for (const id of ["summary", "role", "agrees", "comment", "log"]) assert.ok(template.includes(`id: ${id}`), id);
  assert.ok(/javan/i.test(template), "the template says in plain words that the issue is public");
  for (const option of ["Roditelj", "Nastavnik", "Učenik"]) assert.ok(template.includes(`- "${option}"`), option);
  for (const option of ["Da", "Delimično", "Ne"]) assert.ok(template.includes(`- "${option}"`), option);

  const text = summary();
  const href = feedbackHref(text, "github", { role: "Roditelj", agrees: "Da", comment: "Sviđa se." });
  const url = new URL(href);
  assert.equal(`${url.origin}${url.pathname}`, "https://github.com/acailic/znanjograf/issues/new");
  assert.equal(url.searchParams.get("template"), "povratna-informacija.yml");
  assert.equal(url.searchParams.get("title"), strings["feedback.subject"]);
  assert.equal(url.searchParams.get("summary"), text, "the text is encoded whole, without raw spaces");
  assert.equal(url.searchParams.get("role"), "Roditelj");
  assert.equal(url.searchParams.get("agrees"), "Da");
  assert.equal(url.searchParams.get("comment"), "Sviđa se.");
  assert.ok(!href.includes(" "), "no raw space is left in the href");
  assert.equal(url.searchParams.get("log"), null, "an empty field is left out of the link");
});

test("the text is cut below the mailto-safe limit", () => {
  const url = new URL(feedbackHref("x".repeat(2500)));
  const clipped = url.searchParams.get("summary");
  assert.ok(clipped.length <= 1800, `${clipped.length} characters is too long for a mail client`);
  assert.ok(clipped.endsWith("…"), "the cut says it is a cut");
  const exact = "y".repeat(1800);
  assert.equal(new URL(feedbackHref(exact)).searchParams.get("summary"), exact, "the limit itself is not cut");
  assert.equal(new URL(feedbackHref("kratko")).searchParams.get("summary"), "kratko");
});

test("the mailto channel is implemented but inactive while no address is recorded (O4)", () => {
  assert.equal(feedbackHref("tekst", "mailto"), "");
});

test("every sentence the module reads exists in strings.js and fills its placeholders", () => {
  const source = readFileSync(new URL("../../site/js/ui/feedback.js", import.meta.url), "utf8");
  const keys = [...new Set([...source.matchAll(/"(feedback\.[A-Za-z0-9.]+)"/g)].map((match) => match[1]))];
  assert.ok(keys.length >= 10, "the module reads its sentences from strings.js");
  for (const key of keys) {
    assert.ok(typeof strings[key] === "string" && strings[key].length > 0, key);
    assert.doesNotMatch(strings[key].replace(/\$\{[a-z][A-Za-z0-9]*\}/g, "x"), /\$\{/, key);
  }
});

test("the button and the panel are marked for the page that wires them", () => {
  const button = feedbackButtonMarkup();
  assert.match(button, /data-zg-feedback-open/);
  assert.match(button, /aria-controls="zg-feedback-panel"/);
  assert.match(button, /aria-expanded="false"/);
  assert.doesNotMatch(button, /\$\{/, "no placeholder is left unfilled");

  const panel = feedbackPanelMarkup();
  assert.match(panel, /data-zg-feedback-panel hidden/, "the panel starts closed");
  assert.match(panel, /data-zg-feedback-form/);
  assert.match(panel, /id="zg-feedback-panel"/, "the button's aria-controls names this section");
  assert.match(panel, /data-zg-feedback-log/, "the answer-log checkbox");
  assert.doesNotMatch(panel, /\$\{/);
});

test("the form offers the three senders and the three answers, labelled from strings.js", () => {
  const panel = feedbackPanelMarkup();
  for (const key of ["feedback.role.parent", "feedback.role.teacher", "feedback.role.pupil", "feedback.agrees.yes", "feedback.agrees.partial", "feedback.agrees.no"]) {
    assert.ok(panel.includes(strings[key]), key);
  }
  for (const value of ["Roditelj", "Nastavnik", "Učenik", "Da", "Delimično", "Ne"]) {
    assert.match(panel, new RegExp(`value="${value}"`), value, "the values are the options of the issue template");
  }
});
