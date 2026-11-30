// Tests for site/js/learn.js, the pure half of the learn loop: a miss enters the notebook,
// retests schedule and graduate it, and verdicts merge into what the map colours from.
// The storage wrappers for the same records are tested at the end, on a storage stand-in.

import test from "node:test";
import assert from "node:assert/strict";
import {
  DAY, GRADUATE_STREAK, activeEntries, addMiss, dueEntries, formatDate, graduatedEntries,
  mergeMastery, nextDue, promoteOnGraduation, retest,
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