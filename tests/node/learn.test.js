// Tests for site/js/learn.js, the pure half of the learn loop: a miss enters the notebook,
// retests schedule and graduate it, and verdicts merge into what the map colours from.
// The storage wrappers for the same records are tested at the end, on a storage stand-in.

import test from "node:test";
import assert from "node:assert/strict";
import {
  ACTIVITY_DAYS, DAY, GRADUATE_STREAK, activeEntries, activityCalendar, activityOf, addMiss, buildPlan, dayKey,
  dueEntries, formatDate, graduatedEntries, markActivity, masteryCounts, mergeBackup, mergeMastery, nextDue,
  planDayIndex, promoteOnGraduation, retest, streakOf, togglePlanDone,
} from "../../site/js/learn.js";
import { loadMastery, loadNotebook, saveMastery, saveNotebook } from "../../site/js/storage.js";

const NOW = Date.UTC(2026, 10, 30, 12); // 30. 11. 2026, midday
const miss = { questionId: "mat-sabiranje-do-10-q1", topic: "mat-sabiranje-do-10", grade: 1 };

test("a miss enters the notebook due the next day", () => {
  const entries = addMiss([], miss, NOW);
  assert.equal(entries.length, 1);
  assert.deepEqual(entries[0], {
    questionId: miss.questionId, topic: miss.topic, grade: 1,
    addedAt: NOW, dueAt: NOW + DAY, streak: 0, graduatedAt: null,
  });
  assert.deepEqual(addMiss([], null, NOW), []);
  assert.deepEqual(addMiss([], { questionId: 5 }, NOW), []);
  assert.equal(addMiss([], { questionId: "a-q1", topic: "a" }, NOW)[0].grade, null, "no grade given");
});

test("a task already active is not added twice; a graduated one starts over", () => {
  const once = addMiss([], miss, NOW);
  const again = addMiss(once, miss, NOW + 1000);
  assert.deepEqual(again, once, "the due date and the streak stay as they were");
  let entries = retest(retest(once, miss.questionId, true, NOW + DAY).entries, miss.questionId, true, NOW + 4 * DAY).entries;
  assert.ok(entries[0].graduatedAt, "two right answers graduate the task");
  const reborn = addMiss(entries, miss, NOW + 5 * DAY);
  assert.equal(reborn.length, 1, "no second entry for the same task");
  assert.equal(reborn[0].graduatedAt, null);
  assert.equal(reborn[0].streak, 0);
  assert.equal(reborn[0].dueAt, NOW + 6 * DAY);
});

test("two right retests graduate; the spacing is one day then three", () => {
  assert.equal(GRADUATE_STREAK, 2);
  const start = addMiss([], miss, NOW);
  const first = retest(start, miss.questionId, true, NOW + DAY);
  assert.equal(first.graduated, false);
  assert.equal(first.streak, 1);
  assert.equal(first.entries[0].dueAt, NOW + DAY + 3 * DAY, "the second review waits three days");
  const second = retest(first.entries, miss.questionId, true, NOW + 4 * DAY);
  assert.equal(second.graduated, true);
  assert.equal(second.streak, 2);
  assert.equal(second.entries[0].graduatedAt, NOW + 4 * DAY);
  assert.equal(second.entries[0].dueAt, null, "a graduated task is never due");
});

test("a wrong retest resets the streak and asks again the next day", () => {
  const start = addMiss([], miss, NOW);
  const first = retest(start, miss.questionId, true, NOW + DAY);
  const wrong = retest(first.entries, miss.questionId, false, NOW + 4 * DAY);
  assert.equal(wrong.graduated, false);
  assert.equal(wrong.streak, 0);
  assert.equal(wrong.entries[0].streak, 0);
  assert.equal(wrong.entries[0].dueAt, NOW + 5 * DAY);
  // a graduated task is not touched by a stray answer
  const done = retest(start, miss.questionId, true, NOW).entries;
  const graduated = retest(done, miss.questionId, true, NOW).entries;
  assert.deepEqual(retest(graduated, miss.questionId, false, NOW + DAY).entries, graduated);
});

test("due, active and graduated are three views of one list", () => {
  const other = { questionId: "mat-brojevi-do-10-q2", topic: "mat-brojevi-do-10", grade: 1 };
  let entries = addMiss(addMiss([], miss, NOW), other, NOW + DAY);
  entries = retest(entries, other.questionId, true, NOW + 2 * DAY).entries;
  entries = retest(entries, other.questionId, true, NOW + 5 * DAY).entries;
  const due = dueEntries(entries, NOW + DAY);
  assert.deepEqual(due.map((entry) => entry.questionId), [miss.questionId], "only the active task whose day has come");
  assert.deepEqual(activeEntries(entries).map((entry) => entry.questionId), [miss.questionId]);
  assert.deepEqual(graduatedEntries(entries).map((entry) => entry.questionId), [other.questionId]);
  assert.equal(nextDue(entries, NOW), NOW + DAY);
  assert.equal(nextDue(graduatedEntries(entries), NOW), null);
  assert.deepEqual(dueEntries([], NOW), []);
  assert.deepEqual(dueEntries("junk", NOW), []);
});

test("mergeMastery takes the newest verdict and ignores what is not one", () => {
  const stored = { "mat-a": { status: "weak", at: 1 }, "mat-b": { status: "mastered", at: 1 } };
  const merged = mergeMastery(stored, new Map([["mat-a", "mastered"], ["mat-c", "shaky"], ["mat-d", "nonsense"]]), NOW);
  assert.deepEqual(merged["mat-a"], { status: "mastered", at: NOW });
  assert.deepEqual(merged["mat-b"], { status: "mastered", at: 1 }, "what the session did not judge stays");
  assert.deepEqual(merged["mat-c"], { status: "shaky", at: NOW });
  assert.equal("mat-d" in merged, false);
  assert.deepEqual(mergeMastery(null, { "mat-a": "weak" }, NOW), { "mat-a": { status: "weak", at: NOW } }, "a plain object works too");
  assert.deepEqual(mergeMastery(undefined, undefined, NOW), {});
  assert.deepEqual(stored["mat-a"], { status: "weak", at: 1 }, "the stored record is not changed in place");
});

test("a topic graduates to mastered only when its last active task does", () => {
  const weak = { "mat-sabiranje-do-10": { status: "weak", at: 1 }, "mat-x": { status: "mastered", at: 1 } };
  const entries = addMiss([], miss, NOW);
  assert.deepEqual(promoteOnGraduation(weak, entries, miss.topic, NOW + DAY), weak, "a task is still active");
  const graduated = retest(retest(entries, miss.questionId, true, NOW + DAY).entries, miss.questionId, true, NOW + 4 * DAY).entries;
  const promoted = promoteOnGraduation(weak, graduated, miss.topic, NOW + 4 * DAY);
  assert.deepEqual(promoted[miss.topic], { status: "mastered", at: NOW + 4 * DAY });
  assert.deepEqual(promoted["mat-x"], { status: "mastered", at: 1 });
  // an untested or inferred topic is not promoted by a notebook graduation
  const inferred = { [miss.topic]: { status: "inferred", at: 1 } };
  assert.deepEqual(promoteOnGraduation(inferred, graduated, miss.topic, NOW), inferred);
  assert.deepEqual(promoteOnGraduation({}, graduated, "mat-nepoznata", NOW), {}, "nothing stored about the topic");
});

test("formatDate writes the date the Serbian way", () => {
  assert.equal(formatDate(NOW), "30. 11. 2026.");
  assert.equal(formatDate(Date.UTC(2027, 0, 5, 12)), "5. 1. 2027.");
});

// ----- active days and the streak -----------------------------------------------------------------

const local = (year, month, day, hour = 12) => new Date(year, month - 1, day, hour).getTime();
const noon = (time) => new Date(new Date(time).setHours(12, 0, 0, 0)).getTime();
const midnight = (time) => new Date(new Date(time).setHours(0, 0, 0, 0)).getTime();
const TODAY = local(2026, 11, 30); // a local midday, so that no time zone moves it to another date

test("a day is keyed YYYY-MM-DD in local time; marking adds it once and keeps a year at most", () => {
  assert.equal(dayKey(TODAY), "2026-11-30");
  assert.equal(dayKey("soon"), "");
  const activity = markActivity({ days: ["2026-11-29", "bad", "2026-11-29"] }, TODAY);
  assert.deepEqual(activity, { days: ["2026-11-29", "2026-11-30"] });
  assert.deepEqual(markActivity(activity, TODAY), activity, "marking the same day twice changes nothing");
  assert.deepEqual(markActivity(null, TODAY), { days: ["2026-11-30"] });
  const year = Array.from({ length: 400 }, (_, at) => dayKey(local(2025, 1, 1) + at * DAY));
  assert.equal(activityOf(year).days.length, ACTIVITY_DAYS);
  assert.equal(activityOf(year).days.at(-1), year.at(-1), "the newest days are the ones kept");
});

test("the streak counts back from today, or from yesterday while today has no answer yet", () => {
  const days = [local(2026, 11, 27), local(2026, 11, 28), local(2026, 11, 29)].map(dayKey);
  assert.equal(streakOf({ days }, TODAY), 3, "today is not active yet: yesterday's run still counts");
  assert.equal(streakOf({ days: [...days, "2026-11-30"] }, TODAY), 4);
  assert.equal(streakOf({ days: ["2026-11-29"] }, TODAY), 1);
  assert.equal(streakOf({ days: ["2026-11-28"] }, TODAY), 0, "a skipped day ends the streak");
  assert.equal(streakOf({ days: ["2026-11-30"] }, TODAY), 1);
  assert.equal(streakOf(null, TODAY), 0);
  assert.equal(streakOf({ days: ["2026-11-30"] }, NaN), 0);
  // Across a month end and a year end the calendar steps, not 24-hour slices.
  const newYear = local(2027, 1, 1);
  assert.equal(streakOf({ days: ["2026-12-30", "2026-12-31"] }, newYear), 2);
});

// ----- the verdict tally and the calendar ---------------------------------------------------------------

test("masteryCounts tallies the judged topics and counts the rest as untested", () => {
  const zero = { mastered: 0, shaky: 0, weak: 0, untested: 0, total: 0, judged: 0 };
  assert.deepEqual(masteryCounts([], {}), zero, "no topics");
  const verdicts = {
    "mat-a": { status: "mastered", at: 1 },
    "mat-b": { status: "shaky", at: 1 },
    "mat-c": { status: "weak", at: 1 },
    "mat-d": { status: "inferred", at: 1 },
    "mat-e": { status: "unknown", at: 1 },
    "mat-f": null,
  };
  const ids = ["mat-a", "mat-b", "mat-c", "mat-d", "mat-e", "mat-f", "mat-g"];
  const expected = { mastered: 1, shaky: 1, weak: 1, untested: 4, total: 7, judged: 3 };
  assert.deepEqual(masteryCounts(ids, verdicts), expected, "topics as ids");
  assert.deepEqual(masteryCounts(ids.map((id) => ({ id, grade: 1 })), verdicts), expected, "topics as records");
  assert.deepEqual(masteryCounts(ids, null), { mastered: 0, shaky: 0, weak: 0, untested: 7, total: 7, judged: 0 }, "no verdicts at all");
});

const DEC = local(2026, 12, 1); // a Tuesday, midday, so no time zone moves it to another date

test("an empty activity or a time that is not one gives an empty calendar", () => {
  const empty = { weeks: [], labels: [], monthly: [], total: 0, span: { from: "", to: "" } };
  assert.deepEqual(activityCalendar(null, DEC), empty);
  assert.deepEqual(activityCalendar({ days: [] }, DEC), empty);
  assert.deepEqual(activityCalendar({ days: ["2026-12-01"] }, NaN), empty);
  assert.deepEqual(activityCalendar({ days: ["2026-12-01"] }, "2026-12-01"), empty);
});

test("the last seven days are Monday-first weeks, one today, with a month label and tally", () => {
  const calendar = activityCalendar({ days: ["2026-11-29", "2026-12-01"] }, DEC, 7);
  assert.deepEqual(calendar.span, { from: "2026-11-25", to: "2026-12-01" });
  assert.ok(calendar.weeks.every((week) => week.length === 7), "each week is a row of seven squares");
  assert.deepEqual(calendar.weeks.map((week) => week.map((cell) => (cell ? cell.key : null))), [
    [null, null, "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29"],
    ["2026-11-30", "2026-12-01", null, null, null, null, null],
  ], "the Monday and Tuesday before the window are empty squares");
  assert.deepEqual(calendar.weeks.flat().filter((cell) => cell && cell.today).map((cell) => cell.key), ["2026-12-01"], "exactly one today");
  assert.deepEqual(calendar.weeks.flat().filter((cell) => cell && cell.on).map((cell) => cell.key), ["2026-11-29", "2026-12-01"]);
  assert.equal(calendar.total, 2);
  assert.deepEqual(calendar.monthly, [{ month: 10, count: 1 }, { month: 11, count: 1 }], "November first, then December");
  assert.deepEqual(calendar.labels, [{ week: 0, month: 10 }, { week: 1, month: 11 }], "each month starts in its week");
});

test("the calendar is aligned so that every week begins on a Monday", () => {
  const calendar = activityCalendar({ days: ["2026-11-29", "2026-12-01"] }, DEC, 7);
  assert.equal(calendar.weeks[1][0].key, "2026-11-30", "the second week starts on a Monday");
  for (const week of calendar.weeks) {
    const at = week.findIndex((cell) => cell !== null);
    const first = new Date(`${week[at].key}T12:00:00`);
    first.setDate(first.getDate() - at);
    assert.equal(first.getDay(), 1, `the week of ${week[at].key} starts on a Monday`);
  }
});

test("a year of active days fills the calendar and leaves the activity it was given alone", () => {
  const days = Array.from({ length: 400 }, (_, at) => dayKey(new Date(2026, 11, 1 - (399 - at)).getTime()));
  const activity = { days };
  const before = structuredClone(activity);
  const calendar = activityCalendar(activity, DEC);
  assert.equal(calendar.span.from, "2025-11-27", "the first of the last 370 days");
  assert.equal(calendar.span.to, "2026-12-01");
  assert.equal(calendar.total, 370);
  assert.equal(calendar.weeks.flat().filter((cell) => cell !== null).length, 370, "one square per active day");
  assert.equal(calendar.monthly.reduce((sum, month) => sum + month.count, 0), 370, "the months add up");
  assert.deepEqual(activity, before, "the activity object is not changed");
});

// ----- the seven-day plan ----------------------------------------------------------------------------

const topics = (count) => Array.from({ length: count }, (_, at) => ({ id: `mat-t${at}`, name: `Tema ${at}`, grade: 1 }));

test("the plan spreads the topics over six days, five a day at most, and names the retest day", () => {
  const plan = buildPlan(topics(13), noon(TODAY), { "mat-t0": 1 }, TODAY);
  assert.deepEqual(plan.days.map((day) => day.topics.length), [3, 2, 2, 2, 2, 2], "balanced: the first day takes the odd one");
  assert.equal(plan.days[0].date, midnight(TODAY), "a plan day is a calendar day, from midnight");
  assert.equal(dayKey(plan.days[1].date), "2026-12-01");
  assert.equal(dayKey(plan.retestDate), "2026-12-06", "the seventh day");
  assert.equal(plan.left, 0);
  assert.deepEqual(plan.days[0].topics[0], { id: "mat-t0", name: "Tema 0", grade: 1, done: true });
  assert.equal(plan.days[0].topics[1].done, false);
  assert.equal(plan.today, 0);
  const long = buildPlan(topics(40), TODAY, {}, TODAY);
  assert.deepEqual(long.days.map((day) => day.topics.length), [5, 5, 5, 5, 5, 5]);
  assert.equal(long.left, 10);
  assert.deepEqual(buildPlan([], TODAY, {}, TODAY).days, []);
  assert.equal(buildPlan([{ id: 7 }, null], TODAY, {}, TODAY).days.length, 0, "what is not a topic is left out");
});

test("the plan knows which day is today's, before the first day and on the retest day", () => {
  const started = noon(local(2026, 11, 28));
  assert.equal(planDayIndex({ startedAt: started }, noon(local(2026, 11, 27))), -1);
  assert.equal(planDayIndex({ startedAt: started }, local(2026, 11, 29, 23)), 1);
  assert.equal(planDayIndex({ startedAt: started }, noon(local(2026, 12, 4))), 6);
  assert.equal(planDayIndex({ startedAt: started }, noon(local(2027, 1, 9))), 42);
  assert.equal(planDayIndex({}, TODAY), null);
});

test("a check-off toggles and leaves the plan it was given alone", () => {
  const plan = { grade: 3, startedAt: 5, done: { "mat-a": 6 } };
  const checked = togglePlanDone(plan, "mat-b", 7);
  assert.deepEqual(checked, { grade: 3, startedAt: 5, done: { "mat-a": 6, "mat-b": 7 } });
  assert.deepEqual(togglePlanDone(checked, "mat-a", 8), { grade: 3, startedAt: 5, done: { "mat-b": 7 } });
  assert.deepEqual(plan, { grade: 3, startedAt: 5, done: { "mat-a": 6 } });
});

test("a plan for the exam areas spreads its weak topics over the six days too", () => {
  // The candidates come from the exam map's topic lists, lowest grade first
  // (the page puts them in learning order before the call).
  const candidates = [
    { id: "mat-citanje-dijagrama-tabela", name: "Čitanje dijagrama i tabela", grade: 1, status: "weak" },
    { id: "mat-procenat-velicine", name: "Procenat date veličine", grade: 5, status: "shaky" },
    { id: "mat-sistem-dve-linearne-jednacine", name: "Sistem dve linearne jednačine", grade: 8, status: "weak" },
  ];
  const plan = buildPlan(candidates, noon(TODAY), {}, TODAY);
  assert.deepEqual(plan.days.map((day) => day.topics.length), [1, 1, 1], "one topic a day; days without topics are not drawn");
  assert.equal(plan.days[0].topics[0].id, "mat-citanje-dijagrama-tabela");
  assert.equal(plan.left, 0);

  // A check-off keeps the exam mark; a grade plan keeps having no exam mark.
  const examPlan = { exam: true, startedAt: 5, done: {} };
  const checked = togglePlanDone(examPlan, "mat-procenat-velicine", 6);
  assert.deepEqual(checked, { exam: true, startedAt: 5, done: { "mat-procenat-velicine": 6 } });
  assert.equal(JSON.parse(JSON.stringify(togglePlanDone({ grade: 3, startedAt: 5, done: {} }, "mat-a", 6))).exam, undefined,
    "a grade plan carries no exam mark, in storage or out of it");
});

// ----- an imported copy -----------------------------------------------------------------------------

test("an imported copy merges: newer verdicts, further-practised entries, larger counts, united days, newer plan", () => {
  const mine = {
    mastery: { "mat-a": { status: "mastered", at: 150 }, "mat-b": { status: "weak", at: 200 } },
    notebook: [
      { questionId: "mat-a-q1", topic: "mat-a", grade: 1, addedAt: 100, dueAt: null, streak: 2, graduatedAt: 120 },
      { questionId: "mat-b-q1", topic: "mat-b", grade: 1, addedAt: 100, dueAt: 500, streak: 1, graduatedAt: null },
    ],
    history: { "mat-a-q1": 2 },
    activity: { days: ["2026-11-30"] },
    plan: { grade: 1, startedAt: 5, done: {} },
    prefs: { script: "cyr", other: 1 },
  };
  const theirs = {
    mastery: { "mat-a": { status: "weak", at: 100 }, "mat-c": { status: "shaky", at: 50 } },
    notebook: [
      { questionId: "mat-a-q1", topic: "mat-a", grade: 1, addedAt: 100, dueAt: 500, streak: 0, graduatedAt: null },
      { questionId: "mat-b-q1", topic: "mat-b", grade: 1, addedAt: 90, dueAt: 500, streak: 1, graduatedAt: null },
      { questionId: "mat-d-q1", topic: "mat-d", grade: 1, addedAt: 300, dueAt: 500, streak: 0, graduatedAt: null },
    ],
    history: { "mat-a-q1": 1, "mat-c-q1": 3 },
    activity: { days: ["2026-11-29", "2026-11-30"] },
    plan: { grade: 2, startedAt: 50, done: {} },
    prefs: { script: "lat" },
  };
  const before = structuredClone({ mine, theirs });
  const merged = mergeBackup(mine, theirs);
  assert.deepEqual(merged.mastery, { "mat-a": { status: "mastered", at: 150 }, "mat-b": { status: "weak", at: 200 }, "mat-c": { status: "shaky", at: 50 } });
  assert.deepEqual(merged.notebook.map((entry) => [entry.questionId, entry.streak, entry.graduatedAt]), [["mat-a-q1", 2, 120], ["mat-b-q1", 1, null], ["mat-d-q1", 0, null]]);
  assert.deepEqual(merged.history, { "mat-a-q1": 2, "mat-c-q1": 3 });
  assert.deepEqual(merged.activity, { days: ["2026-11-29", "2026-11-30"] });
  assert.deepEqual(merged.plan, theirs.plan);
  assert.deepEqual(merged.prefs, { script: "lat", other: 1 });
  assert.deepEqual({ mine, theirs }, before, "neither side is changed");
  assert.deepEqual(mergeBackup(null, null), { mastery: {}, notebook: [], history: {}, activity: { days: [] }, plan: null, prefs: {} });
});

// ----- the storage wrappers ------------------------------------------------------------------

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  };
}

function useStorage(value) {
  Object.defineProperty(globalThis, "localStorage", { value, configurable: true, writable: true });
}

test("mastery and notebook round-trip through storage and come back as fresh copies", () => {
  useStorage(memoryStorage());
  const mastery = { "mat-a": { status: "shaky", at: NOW } };
  assert.equal(saveMastery(mastery), true);
  const loaded = loadMastery();
  assert.deepEqual(loaded, mastery);
  loaded["mat-a"].status = "weak";
  assert.equal(loadMastery()["mat-a"].status, "shaky", "the caller cannot change what is stored");
  const entries = addMiss([], miss, NOW);
  assert.equal(saveNotebook(entries), true);
  assert.deepEqual(loadNotebook(), entries);
  saveNotebook([]);
  assert.deepEqual(loadNotebook(), []);
});

test("broken or foreign records are dropped, not thrown", () => {
  const storage = memoryStorage();
  useStorage(storage);
  storage.setItem("zg.mastery.v1", "{broken");
  assert.deepEqual(loadMastery(), {});
  storage.setItem("zg.mastery.v1", JSON.stringify({
    "mat-a": { status: "weak", at: 1 },
    "mat-b": { status: "bogus", at: 1 },
    "mat-c": { status: "mastered", at: "yesterday" },
    "mat-d": null,
  }));
  assert.deepEqual(loadMastery(), { "mat-a": { status: "weak", at: 1 } });
  storage.setItem("zg.notebook.v1", JSON.stringify([
    { questionId: "mat-a-q1", topic: "mat-a", grade: 1, addedAt: 1, dueAt: 2, streak: 0, graduatedAt: null },
    { questionId: "", topic: "mat-a", addedAt: 1, dueAt: 2, streak: 0, graduatedAt: null },
    { questionId: "mat-b-q1", topic: "mat-b", addedAt: 1, dueAt: "soon", streak: 0, graduatedAt: null },
    null,
    "junk",
  ]));
  assert.deepEqual(loadNotebook().map((entry) => entry.questionId), ["mat-a-q1"]);
});

test("a storage that throws still gives the defaults", () => {
  const boom = () => {
    throw new Error("QuotaExceededError");
  };
  useStorage({ getItem: boom, setItem: boom, removeItem: boom });
  assert.deepEqual(loadMastery(), {});
  assert.deepEqual(loadNotebook(), []);
  assert.equal(saveMastery({}), false);
  assert.equal(saveNotebook([]), false);
  useStorage(undefined);
  assert.deepEqual(loadMastery(), {});
  assert.deepEqual(loadNotebook(), []);
});