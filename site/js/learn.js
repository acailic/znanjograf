// site/js/learn.js - the learn loop as pure functions: a missed task enters the notebook,
// two right retests graduate it, and the last verdicts color the map.
//
// An entry is { questionId, topic, grade, addedAt, dueAt, streak, graduatedAt }.
// A mastery record is { status, at } per topic. Nothing here touches the DOM or storage;
// the page reads and writes through storage.js and passes the values in.

export const DAY = 86400000;
export const GRADUATE_STREAK = 2;

const STATUSES = new Set(["mastered", "shaky", "weak", "inferred", "untested"]);

const list = (value) => (Array.isArray(value) ? value : []);
const active = (entry) => entry && !entry.graduatedAt;

/**
 * A wrong answer (or "I don't know") puts the task in the notebook, due the next day.
 * A task already active stays as it is; one that graduated and is missed again starts over.
 */
export function addMiss(entries, miss, now) {
  if (!miss || typeof miss.questionId !== "string" || typeof miss.topic !== "string") return list(entries);
  const current = list(entries);
  const existing = current.find((entry) => entry.questionId === miss.questionId);
  if (active(existing)) return current;
  const entry = {
    questionId: miss.questionId,
    topic: miss.topic,
    grade: Number.isInteger(miss.grade) ? miss.grade : null,
    addedAt: now,
    dueAt: now + DAY,
    streak: 0,
    graduatedAt: null,
  };
  return [...current.filter((item) => item.questionId !== miss.questionId), entry];
}

/**
 * One retest answer. Right: the streak grows; at GRADUATE_STREAK the task graduates,
 * otherwise the next review is spaced (one day, then three). Wrong: the streak resets
 * and the task is due the next day. Returns { entries, graduated, streak }.
 */
export function retest(entries, questionId, correct, now) {
  let graduated = false;
  let streak = 0;
  const next = list(entries).map((entry) => {
    if (entry.questionId !== questionId || !active(entry)) return entry;
    if (correct) {
      streak = entry.streak + 1;
      if (streak >= GRADUATE_STREAK) {
        graduated = true;
        return { ...entry, streak, graduatedAt: now, dueAt: null };
      }
      return { ...entry, streak, dueAt: now + (streak === 1 ? 3 * DAY : DAY) };
    }
    streak = 0;
    return { ...entry, streak: 0, dueAt: now + DAY };
  });
  return { entries: next, graduated, streak };
}

/** Active entries due now or earlier, soonest first. */
export function dueEntries(entries, now) {
  return list(entries)
    .filter((entry) => active(entry) && entry.dueAt !== null && entry.dueAt <= now)
    .sort((a, b) => a.dueAt - b.dueAt || a.addedAt - b.addedAt);
}

/** Active entries, in stored order. */
export function activeEntries(entries) {
  return list(entries).filter(active);
}

/** Graduated entries, most recently graduated first. */
export function graduatedEntries(entries) {
  return list(entries).filter((entry) => !active(entry)).sort((a, b) => b.graduatedAt - a.graduatedAt);
}

/** The soonest future review among active entries; null when none is scheduled. */
export function nextDue(entries, now) {
  const times = list(entries).filter(active).map((entry) => entry.dueAt).filter((time) => typeof time === "number" && time > now);
  return times.length > 0 ? Math.min(...times) : null;
}

/** Merges the verdicts a session settled into the stored ones; the newest wins. */
export function mergeMastery(stored, statuses, now) {
  const out = { ...(stored && typeof stored === "object" ? stored : {}) };
  const pairs = statuses instanceof Map ? [...statuses.entries()] : Object.entries(statuses ?? {});
  for (const [id, status] of pairs) {
    if (typeof id === "string" && STATUSES.has(status)) out[id] = { status, at: now };
  }
  return out;
}

/**
 * A topic whose every notebook task has graduated is mastered, if it was weak or shaky.
 * Returns the mastery unchanged when any task of the topic is still active.
 */
export function promoteOnGraduation(mastery, entries, topicId, now) {
  const out = { ...(mastery && typeof mastery === "object" ? mastery : {}) };
  if (list(entries).some((entry) => entry.topic === topicId && active(entry))) return out;
  const current = out[topicId];
  if (current && (current.status === "weak" || current.status === "shaky")) out[topicId] = { status: "mastered", at: now };
  return out;
}

/** A date the way Serbian writes it: 30. 11. 2026. */
export function formatDate(time) {
  const date = new Date(time);
  return `${date.getDate()}. ${date.getMonth() + 1}. ${date.getFullYear()}.`;
}