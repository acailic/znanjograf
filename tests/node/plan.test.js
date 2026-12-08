// tests/node/plan.test.js - which topics the seven-day plan picks up: the weak and shaky ones of
// the grade and of every grade before it, in index order, and nothing the index does not know.
// It also holds the one-plan-slot rule: the grade plan (/plan/) and the exam plan (/zavrsni/)
// share the one storage key, so a page that starts the one kind must ask before it erases the
// other. The page modules start themselves on import, so their wiring is read from the source.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { weakTopics } from "../../site/js/plan.js";
import { planOfOtherKind } from "../../site/js/learn.js";
import { strings } from "../../site/js/strings.js";
import { examTimesKey, tasksKey } from "../../site/js/pages/zavrsni.js";

import { loadEngineFixture } from "./helpers.js";

const fixture = loadEngineFixture();

test("weak and shaky topics of the grade and below are picked, in index order", () => {
  const mastery = {
    "mat-sabiranje-do-100": { status: "weak", at: 1 }, // grade 2
    "mat-brojevi-do-10": { status: "shaky", at: 1 }, // grade 1
    "mat-oduzimanje-do-100": { status: "mastered", at: 1 },
    "mat-poredjenje-do-100": { status: "inferred", at: 1 },
  };
  assert.deepEqual(weakTopics(mastery, fixture.topics, 2).map((topic) => [topic.id, topic.status, topic.grade]), [
    ["mat-brojevi-do-10", "shaky", 1],
    ["mat-sabiranje-do-100", "weak", 2],
  ]);
  assert.deepEqual(weakTopics(mastery, fixture.topics, 1).map((topic) => topic.id), ["mat-brojevi-do-10"], "a grade-2 weakness is not in the grade-1 plan");
  assert.deepEqual(weakTopics(mastery, fixture.topics, 8).map((topic) => topic.id), ["mat-brojevi-do-10", "mat-sabiranje-do-100"]);
});

test("a verdict without a topic, or with a broken one, is left out; nothing is mutated", () => {
  const mastery = { "mat-nepostojeca": { status: "weak", at: 1 }, "mat-brojevi-do-10": { status: "weak", at: 1 } };
  const topics = fixture.topics.map((topic) => (topic.id === "mat-brojevi-do-10" ? { id: topic.id, name: "Brojevi do 10" } : topic)); // no grade
  const before = structuredClone({ mastery, topics });
  assert.deepEqual(weakTopics(mastery, topics, 3), []);
  assert.deepEqual(weakTopics(mastery, [...topics, { id: "mat-sabiranje-do-10", name: "x", grade: 1 }], 3), []);
  assert.deepEqual({ mastery, topics }, before);
  assert.deepEqual(weakTopics(null, null, 1), []);
});

// ----- the one plan slot ---------------------------------------------------------------------
// The grade plan and the exam plan share zg.plan.v1: one is { grade }, the other { exam: true }.
// A page that shows only its own kind still writes over whatever kind is stored, so before the
// write it must ask, and only a yes may erase the plan of the other kind.

test("a stored plan of the other kind is recognised, of the same kind and nothing at all is not", () => {
  const exam = { exam: true, startedAt: 1, done: {} };
  const grade = { grade: 8, startedAt: 1, done: {} };
  assert.equal(planOfOtherKind(exam, false), true, "/plan/ would erase the exam plan: it must ask first");
  assert.equal(planOfOtherKind(grade, false), false, "a grade plan is the plan /plan/ owns: no ask");
  assert.equal(planOfOtherKind(grade, true), true, "/zavrsni/ would erase the grade plan: it must ask first");
  assert.equal(planOfOtherKind(exam, true), false, "an exam plan is the plan /zavrsni/ owns: no ask");
  assert.equal(planOfOtherKind(null, false), false);
  assert.equal(planOfOtherKind(null, true), false);
  assert.equal(planOfOtherKind("junk", false), false);
});

/** The source between the click on the start button and the write of the plan. */
function startGuard(pageName, saveCall) {
  const source = readFileSync(new URL(`../../site/js/pages/${pageName}`, import.meta.url), "utf8");
  const start = source.indexOf("[data-zg-start]");
  const save = source.indexOf(saveCall, start);
  assert.ok(start !== -1 && save !== -1, `${pageName}: the start button writes the plan`);
  return source.slice(start, save);
}

test("neither page overwrites the other kind's plan without a confirmed ask", () => {
  const plan = startGuard("plan.js", "savePlan({ grade");
  assert.match(plan, /planOfOtherKind\(loadPlan\(\), false\)/, "/plan/ checks what kind of plan is stored");
  assert.match(plan, /window\.confirm\(t\("plan\.start\.confirm"\)\)/, "/plan/ asks, and stops on no");
  const zavrsni = startGuard("zavrsni.js", "savePlan({ exam: true");
  assert.match(zavrsni, /planOfOtherKind\(loadPlan\(\), true\)/, "/zavrsni/ checks what kind of plan is stored");
  assert.match(zavrsni, /window\.confirm\(t\("zavrsni\.plan\.start\.confirm"\)\)/, "/zavrsni/ asks, and stops on no");
  assert.match(strings["plan.start.confirm"], /zavr\u0161ni ispit/, "the ask names the plan that would be erased");
  assert.match(strings["zavrsni.plan.start.confirm"], /razred/, "the ask names the plan that would be erased");
});

test("the tasks line picks the Serbian plural form: 1 zadatak, 2-4 zadatka, otherwise zadataka", () => {
  assert.equal(tasksKey(1), "zavrsni.area.tasks.one");
  assert.equal(tasksKey(2), "zavrsni.area.tasks.few");
  assert.equal(tasksKey(3), "zavrsni.area.tasks.few");
  assert.equal(tasksKey(4), "zavrsni.area.tasks.few");
  assert.equal(tasksKey(5), "zavrsni.area.tasks.many");
  assert.equal(tasksKey(0), "zavrsni.area.tasks.many");
  assert.equal(tasksKey(11), "zavrsni.area.tasks.many");
  assert.equal(tasksKey(12), "zavrsni.area.tasks.many");
  assert.equal(tasksKey(14), "zavrsni.area.tasks.many");
  assert.equal(tasksKey(21), "zavrsni.area.tasks.one");
  assert.equal(tasksKey(22), "zavrsni.area.tasks.few");
  assert.equal(tasksKey(100), "zavrsni.area.tasks.many");
  assert.equal(strings[tasksKey(2)], "u proseku ${n} zadatka na testu", "the variants live in strings.js");
  assert.equal(strings[tasksKey(5)], "u proseku ${n} zadataka na testu");
  assert.equal(strings[tasksKey(21)], "u proseku ${n} zadatak na testu");
});

test("times on the tests: put after 1, 21, 31 (not 11), otherwise puta", () => {
  for (const n of [1, 21, 31, 101]) assert.equal(examTimesKey(n), "zavrsni.topic.examTimes.one", String(n));
  for (const n of [0, 2, 5, 11, 12, 111]) assert.equal(examTimesKey(n), "zavrsni.topic.examTimes.many", String(n));
});
