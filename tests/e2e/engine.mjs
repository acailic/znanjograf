// tests/e2e/engine.mjs - the scripted pupil, computed by a real `node` run of
// the same engine code the browser runs (tests/node/helpers.js + site/js/engine).
//
// This file is executed as a subprocess by helpers.js, not imported by
// Playwright: Playwright's loader cannot read the site's package-less ES
// modules, while plain Node can. It prints ONE JSON object on stdout with the
// whole expected run, and the string tables of both built trees.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { buildIndex } from "../../site/js/engine/graph.js";
import { encodeSession } from "../../site/js/engine/encode.js";
import { parseRat } from "../../site/js/engine/rational.js";
import { pupilKnowingAllBut, questionById, runSession } from "../node/helpers.js";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, "..", "..");
const BUILT_DATA = join(repoRoot, "_site", "podaci");

// The journey's scope and the one topic the scripted pupil is missing; both are
// real topics of the built atlas, and the missing one sits on the scope's only
// hard prerequisite edge - the walk-back must find it as the confirmed root.
// (Grades 1 and 2 have had no hard edge since the edge review of 7 December 2026.)
const SCOPE = { kind: "topic", id: "mat-uporedjivanje-razlomaka" };
const MISSING = "mat-razlomci-oblika-m-preko-n";

const index = JSON.parse(readFileSync(join(BUILT_DATA, "index.lat.json"), "utf8"));
const graph = buildIndex(index.topics, index.edges, index.aliases);
const topicsById = new Map(index.topics.map((topic) => [topic.id, topic]));
// The Cyrillic tree names its topics from index.cyr.json; the engine's answer
// sheet is script-independent, only the names on the screen are not.
const indexCyr = JSON.parse(readFileSync(join(repoRoot, "_site", "cir", "podaci", "index.cyr.json"), "utf8"));
const topicsByIdCyr = new Map(indexCyr.topics.map((topic) => [topic.id, topic]));
const nameOf = (script, id) => (script === "cyr" ? topicsByIdCyr : topicsById).get(id)?.name ?? id;

// The grades the diagnosis page loads for this scope: its topic's grade and the
// grade of every ancestor (the rule of gradesNeeded in pages/diagnose.js).
const grades = [...new Set([SCOPE.id, ...graph.ancestorsOf(SCOPE.id)].map((id) => graph.gradeOf.get(id)))]
  .filter(Number.isInteger)
  .sort((a, b) => a - b);
const questions = {};
for (const grade of grades) {
  const bundle = JSON.parse(readFileSync(join(BUILT_DATA, `g${grade}.lat.json`), "utf8"));
  for (const [id, question] of Object.entries(bundle.questions ?? {})) {
    if (!(id in questions)) questions[id] = question;
  }
}
const bank = {};
for (const [id, question] of Object.entries(questions)) {
  const topic = id.replace(/-q\d+$/, "");
  (bank[topic] ||= []).push({ ...question, id, topic });
}

// The pupil: knows everything except the missing topic and its hard descendants.
const pupil = pupilKnowingAllBut(graph, [MISSING]);
const run = runSession({ scope: SCOPE, index: graph, bank, history: {} }, pupil);
const summary = run.summary;

// A numeric value that is certainly not the answer - the same rule as in
// tests/node/helpers.js, so the browser test types what that pupil would.
function wrongValue(question) {
  const expected = parseRat(question.answer);
  if (expected === null) return "0";
  return expected.d === 1n ? String(expected.n + 1n) : `${expected.n + expected.d}/${expected.d}`;
}

function responseFor(question, correct) {
  if (question.type === "choice") {
    const ids = question.choices.map((choice) => choice.id);
    return { kind: "choice", choiceId: correct ? question.answer : ids.find((id) => id !== question.answer) };
  }
  return { kind: "numeric", value: correct ? question.answer : wrongValue(question) };
}

const missedIds = run.log.filter((event) => !event.correct).map((event) => event.questionId).sort();
const missedTopics = [...new Set(run.log.filter((event) => !event.correct).map((event) => event.questionId.replace(/-q\d+$/, "")))];
const weak = [...run.statuses].filter(([, status]) => status === "weak").map(([id]) => id);
const grade = topicsById.get(MISSING)?.grade;

const strings = {};
const scripts = {};
for (const script of ["lat", "cyr"]) {
  const file = script === "cyr" ? join(repoRoot, "_site", "cir", "js", "strings.js") : join(repoRoot, "_site", "js", "strings.js");
  strings[script] = (await import(pathToFileURL(file).href)).strings;
  scripts[script] = {
    rootNames: summary.roots.map((root) => nameOf(script, root.id)),
    pathNames: summary.path.map((entry) => nameOf(script, entry.id)),
    planTopicNames: graph.learningOrder(weak).map((id) => nameOf(script, id)),
    missedEntryTopicNames: missedIds.map((id) => nameOf(script, id.replace(/-q\d+$/, ""))).sort(),
  };
}

const out = {
  scopeId: SCOPE.id,
  missing: MISSING,
  grade,
  log: run.log.map((event) => {
    const question = questionById(bank, event.questionId);
    return { questionId: event.questionId, correct: event.correct, ...responseFor(question, event.correct) };
  }),
  pauses: run.pauses.length,
  roots: summary.roots.map((root) => ({ ...root })),
  path: summary.path.map((entry) => ({ ...entry })),
  counts: summary.counts,
  missedIds,
  missedTopics: missedTopics.map((id) => topicsById.get(id)?.name ?? id).sort(),
  shared: encodeSession({ scope: SCOPE, log: run.log.map((event) => ({ questionId: event.questionId, correct: event.correct })) }),
  strings,
  scripts,
};

console.log(JSON.stringify(out));
