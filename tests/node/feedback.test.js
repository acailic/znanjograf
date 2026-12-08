// tests/node/feedback.test.js - the feedback module (ideja C): a plain-text summary
// of a result that never carries entered answers, a link that opens the GitHub
// issue form with the fields of the template on disk (the mailto channel of O4
// waits for an address), one length budget for every field of the link, and the
// summary in both scripts.

import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { decodeSession, encodeSession } from "../../site/js/engine/encode.js";
import { strings } from "../../site/js/strings.js";
import { feedbackButtonMarkup, feedbackHref, feedbackLog, feedbackPanelMarkup, feedbackSummary } from "../../site/js/ui/feedback.js";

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

test("the summary never carries the answer log; feedbackLog makes it for its own field", () => {
  const plain = summary();
  assert.doesNotMatch(plain, /v1\./, "no encoded log in the summary");
  assert.doesNotMatch(plain, /q1|q2|q3/, "no question id at all in the summary");

  const encoded = encodeSession({ scope: SCOPE, log: LOG });
  const log = feedbackLog(SCOPE, LOG);
  assert.equal(log, `Tok odgovora: ${encoded}`);
  // What the log carries is only the question ids and whether they were right -
  // never the answers a pupil typed, which the session does not keep anywhere.
  const decoded = decodeSession(/Tok odgovora: (\S+)/.exec(log)[1]);
  assert.deepEqual(decoded.log, LOG.map((event) => ({ questionId: event.questionId, correct: event.correct })));
  assert.equal(feedbackLog(null, LOG), "", "no scope, no session to encode");
});

test("the log goes into the template's own log field, not into the summary", () => {
  const href = feedbackHref(summary(), "github", { role: "Roditelj", agrees: "Da", log: feedbackLog(SCOPE, LOG) });
  const url = new URL(href);
  assert.equal(url.searchParams.get("log"), feedbackLog(SCOPE, LOG));
  assert.doesNotMatch(url.searchParams.get("summary"), /Tok odgovora/);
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

const linkLength = (href) => href.length - href.indexOf("?");

test("every field of the link shares one budget, counted after encoding", () => {
  const short = new URL(feedbackHref("kratko"));
  assert.equal(short.searchParams.get("summary"), "kratko", "a short text is not cut");

  const long = feedbackHref("x".repeat(9000));
  assert.ok(linkLength(long) <= 7200, `${linkLength(long)} characters is too long an address`);
  assert.ok(new URL(long).searchParams.get("summary").endsWith("\u2026"), "the cut says it is a cut");

  // Cyrillic letters take six characters each once encoded; the budget counts that.
  const cyrillic = feedbackHref("\u0436".repeat(3000));
  assert.ok(linkLength(cyrillic) <= 7200, `${linkLength(cyrillic)} characters is too long an address`);

  // A long comment is cut too, before it can push the summary or the role out.
  const comment = feedbackHref("sažetak", "github", { role: "Roditelj", agrees: "Ne", comment: "k".repeat(9000) });
  const url = new URL(comment);
  assert.ok(linkLength(comment) <= 7200);
  assert.equal(url.searchParams.get("summary"), "sažetak");
  assert.equal(url.searchParams.get("role"), "Roditelj");
  assert.ok(url.searchParams.get("comment").endsWith("\u2026"));

  // The log is kept whole or left out: a cut encoding would not decode.
  const crowded = new URL(feedbackHref("s", "github", { comment: "k".repeat(9000), log: feedbackLog(SCOPE, LOG) }));
  assert.equal(crowded.searchParams.get("log"), null);
});

test("the mail channel is on: it opens the owner's mail with the subject and the form's answers in the body (O4)", () => {
  const href = feedbackHref(summary(), "mailto", { role: "Roditelj", agrees: "Da", comment: "Sviđa se.", log: feedbackLog(SCOPE, LOG) });
  const cut = href.indexOf("?");
  assert.match(href.slice(0, cut), /^mailto:[^@/?#]+@[^@/?#]+\.[a-z]{2,}$/, "the owner's address, and nothing else, before the question mark");
  assert.ok(!href.includes(" "), "no raw space is left in the href");
  const params = new URLSearchParams(href.slice(cut + 1));
  assert.equal(params.get("subject"), strings["feedback.subject"]);
  // A mail is read by the owner, so it speaks the form's own words, not the template's ids.
  const parts = params.get("body").split("\r\n\r\n");
  assert.equal(parts[0], `${strings["feedback.form.role"]}: ${strings["feedback.role.parent"]}`);
  assert.equal(parts[1], `${strings["feedback.form.agrees"]}: ${strings["feedback.agrees.yes"]}`);
  assert.equal(parts[2], summary().replace(/\n/g, "\r\n"), "the summary follows whole, its lines broken as CRLF");
  assert.equal(parts[3], `${strings["feedback.mail.comment"]}: Sviđa se.`);
  assert.equal(parts[4], feedbackLog(SCOPE, LOG), "the log keeps its own sentence");
  assert.equal(params.get("body").split("Tok odgovora:").length - 1, 1, "the log is named once");
  assert.ok(!/(^|[^\r])\n/.test(params.get("body")), "every line break is CRLF (RFC 6068)");

  const bare = new URLSearchParams(feedbackHref("kratko", "mailto").split("?")[1]).get("body");
  assert.equal(bare, "kratko", "a field without text is left out of the mail");
});

test("the mail shares one budget of 1800 characters, counted after encoding", () => {
  const long = feedbackHref("x".repeat(9000), "mailto", { role: "Roditelj", agrees: "Ne", comment: "k".repeat(9000), log: feedbackLog(SCOPE, LOG) });
  assert.ok(long.length <= 1800, `${long.length} characters is too long a mail address`);
  const body = new URLSearchParams(long.slice(long.indexOf("?") + 1)).get("body");
  assert.match(body, /Roditelj/, "who sends survives the cut");
  assert.ok(body.includes("\u2026"), "the cut says it is a cut");
  assert.equal(body.split("Tok odgovora:").length - 1, 0, "the log is left out whole when it does not fit");

  // Cyrillic letters take six characters each once encoded; the budget counts that.
  const cyrillic = feedbackHref("\u0436".repeat(3000), "mailto");
  assert.ok(cyrillic.length <= 1800, `${cyrillic.length} characters is too long a mail address`);
});

test("the form offers the owner's mail first and the public issue second (O4)", () => {
  const panel = feedbackPanelMarkup();
  const submits = [...panel.matchAll(/<button type="submit" class="([^"]+)" value="([^"]+)">([^<]+)<\/button>/g)];
  assert.deepEqual(submits.map((match) => match[2]), ["mailto", "github"], "the mail is the first channel, the issue the second");
  assert.equal(submits[0][3], strings["feedback.form.submit.mail"]);
  assert.equal(submits[1][3], strings["feedback.form.submit"]);
  assert.match(submits[0][1], /zg-btn-primary/, "the first channel is the primary button");
  assert.ok(panel.includes(strings["feedback.panel.text"]), "the panel's sentence names both channels");
});

test("the result page builds the link for the channel of the button that was pressed", () => {
  const source = readFileSync(new URL("../../site/js/pages/diagnose.js", import.meta.url), "utf8");
  assert.match(source, /function buildFeedbackLink\(session, summary, \{ role, agrees, comment, withLog, channel \}\)/);
  assert.match(source, /feedbackHref\(text, channel, \{ role, agrees, comment, log \}\)/);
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

test("the form's values are exactly the options of the issue template", () => {
  const template = readFileSync(new URL("../../.github/ISSUE_TEMPLATE/povratna-informacija.yml", import.meta.url), "utf8");
  const optionsOf = (id) => {
    const block = template.slice(template.indexOf(`id: ${id}`));
    const list = block.slice(block.indexOf("options:"), block.indexOf("validations:"));
    return [...list.matchAll(/- "([^"]+)"/g)].map((match) => match[1]);
  };
  const panel = feedbackPanelMarkup();
  const valuesOf = (name) => [...panel.matchAll(new RegExp(`name="${name}" value="([^"]+)"`, "g"))].map((match) => match[1]);
  assert.deepEqual(valuesOf("zg-feedback-role"), optionsOf("role"), "GitHub pre-fills a dropdown only by its exact text");
  assert.deepEqual(valuesOf("zg-feedback-agrees"), optionsOf("agrees"));
});

test("the summary reads in Cyrillic with the mirror's strings, ids and the log untouched", () => {
  // The Cyrillic strings.js exactly as zg/build.py writes it into the mirror.
  const mirror = execFileSync("python3", ["-c", [
    "import sys",
    "from zg import build, corpus",
    "source = open('site/js/strings.js', encoding='utf-8').read()",
    "sys.stdout.write(build._translit_js_strings(source, corpus.Corpus.load('math').lexicon))",
  ].join("\n")], { cwd: new URL("../..", import.meta.url), encoding: "utf8" });
  const dir = mkdtempSync(join(tmpdir(), "zg-feedback-"));
  const saved = { ...strings };
  try {
    const file = join(dir, "strings.js");
    writeFileSync(file, mirror);
    return import(pathToFileURL(file).href).then(({ strings: cyrillic }) => {
      for (const key of Object.keys(cyrillic)) if (key.startsWith("feedback.")) strings[key] = cyrillic[key];
      // On the page the scope label comes from the same mirrored strings.js.
      const text = summary({ script: "cyr", scopeLabel: "\u0442\u0435\u043c\u0430 \u0421\u0430\u0431\u0438\u0440\u0430\u045a\u0435 \u0434\u043e 10 (1. \u0440\u0430\u0437\u0440\u0435\u0434)" });
      assert.match(text, /\u0414\u0430\u0442\u0443\u043c: 2026-12-07/, "Датум, with the day in digits");
      assert.match(text, /\u045b\u0438\u0440\u0438\u043b\u0438\u0446\u0430/, "the script is named: ћирилица");
      assert.match(text, /mat-sabiranje-do-10 \(weak\)/, "ids and verdicts are machine values and stay Latin");
      const words = text.replace(/mat-[a-z0-9-]+|\((?:weak|shaky)\)|\d{4}-\d{2}-\d{2}/g, "");
      assert.doesNotMatch(words, /[A-Za-z]/, "every sentence of the summary is Cyrillic");
      const log = feedbackLog(SCOPE, LOG);
      assert.ok(log.endsWith(encodeSession({ scope: SCOPE, log: LOG })), "the encoded log is the same in both scripts");
      const url = new URL(feedbackHref(text, "github", { role: "Roditelj", agrees: "Da", log }));
      assert.equal(url.searchParams.get("summary"), text);
      assert.equal(url.searchParams.get("role"), "Roditelj", "the template's options are Latin, in both scripts");
    }).finally(() => {
      for (const key of Object.keys(strings)) strings[key] = saved[key];
      rmSync(dir, { recursive: true, force: true });
    });
  } catch (error) {
    rmSync(dir, { recursive: true, force: true });
    throw error;
  }
});
