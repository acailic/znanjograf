// site/js/storage.js - session, question rotation, preferences, last verdicts, the
// wrong-answer notebook, the active days and the seven-day plan in window.localStorage,
// plus the backup file that carries all of it from one browser to another.
//
// Every call is wrapped: in a private window, or on an origin where storage is blocked,
// localStorage throws, and the site has to keep working without it (spec 10.5). Nothing
// here touches the DOM at import time.

import { activityOf, mergeBackup } from "./learn.js";

export const KEYS = Object.freeze({
  session: "zg.session.v1",
  history: "zg.history.v1",
  prefs: "zg.prefs.v1",
  mastery: "zg.mastery.v1",
  notebook: "zg.notebook.v1",
  activity: "zg.activity.v1",
  plan: "zg.plan.v1",
});

const STATUSES = new Set(["mastered", "shaky", "weak", "inferred", "untested"]);

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const list = (value) => (Array.isArray(value) ? value : []);
const byId = (value) => (isRecord(value) ? value : {});

/** The storage object, or null when there is none or reading it is not allowed. */
function backend() {
  try {
    const store = globalThis.localStorage;
    return store && typeof store.getItem === "function" ? store : null;
  } catch {
    return null;
  }
}

function readJson(key) {
  const store = backend();
  if (!store) return null;
  try {
    const text = store.getItem(key);
    return typeof text === "string" ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

function writeJson(key, value) {
  const store = backend();
  if (!store) return false;
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function remove(key) {
  const store = backend();
  if (!store) return;
  try {
    store.removeItem(key);
  } catch {
    // Nothing stored, or removing is not allowed: either way there is nothing to do.
  }
}

function isSession(value) {
  return isRecord(value)
    && isRecord(value.scope)
    && typeof value.scope.kind === "string"
    && Array.isArray(value.log)
    && value.log.every((entry) => isRecord(entry) && typeof entry.questionId === "string" && typeof entry.correct === "boolean");
}

/** The saved session ({ scope, log, ... }), or null. Never throws. */
export function loadSession() {
  const value = readJson(KEYS.session);
  return isSession(value) ? value : null;
}

/** Keeps the session; null or undefined ends it. Returns false when nothing could be written. */
export function saveSession(session) {
  if (session === null || session === undefined) {
    remove(KEYS.session);
    return true;
  }
  return writeJson(KEYS.session, session);
}

/** Ends the session and leaves the rotation history and the script choice alone. */
export function clearSession() {
  remove(KEYS.session);
}

/** Forgets everything the site stored: session, rotation history and preferences. */
export function clearAll() {
  for (const key of Object.values(KEYS)) remove(key);
}

/** The preferences as a plain object; {} when there are none. */
export function getPrefs() {
  const value = readJson(KEYS.prefs);
  return isRecord(value) ? { ...value } : {};
}

/** Merges `prefs` into the stored preferences. */
export function setPrefs(prefs) {
  if (!isRecord(prefs)) return false;
  return writeJson(KEYS.prefs, { ...getPrefs(), ...prefs });
}

/** { questionId: times it was shown } */
export function loadHistory() {
  const value = readJson(KEYS.history);
  if (!isRecord(value)) return {};
  const history = {};
  for (const [id, count] of Object.entries(value)) {
    if (typeof count === "number" && Number.isFinite(count) && count > 0) history[id] = Math.floor(count);
  }
  return history;
}

/** Counts the given questions as shown once, so that later sessions rotate them away. */
export function pushHistory(questionIds) {
  if (!Array.isArray(questionIds)) return false;
  const history = loadHistory();
  let counted = false;
  for (const id of questionIds) {
    if (typeof id !== "string" || !id) continue;
    history[id] = (history[id] || 0) + 1;
    counted = true;
  }
  return counted ? writeJson(KEYS.history, history) : false;
}

// ----- the learn loop: last verdicts and the wrong-answer notebook -------------------------

const isTime = (value) => typeof value === "number" && Number.isFinite(value);

/** The last verdict per topic ({ id: { status, at } }); {} when there is none. Never throws. */
export function loadMastery() {
  const value = readJson(KEYS.mastery);
  if (!isRecord(value)) return {};
  const mastery = {};
  for (const [id, record] of Object.entries(value)) {
    if (isRecord(record) && STATUSES.has(record.status) && isTime(record.at)) mastery[id] = { status: record.status, at: record.at };
  }
  return mastery;
}

/** Keeps the last verdict per topic. Returns false when nothing could be written. */
export function saveMastery(mastery) {
  if (!isRecord(mastery)) return false;
  return writeJson(KEYS.mastery, mastery);
}

function isEntry(value) {
  return isRecord(value)
    && typeof value.questionId === "string" && value.questionId !== ""
    && typeof value.topic === "string" && value.topic !== ""
    && isTime(value.addedAt)
    && (value.dueAt === null || isTime(value.dueAt))
    && typeof value.streak === "number" && Number.isFinite(value.streak)
    && (value.graduatedAt === null || isTime(value.graduatedAt));
}

/** The notebook entries, in stored order; [] when there are none. Never throws. */
export function loadNotebook() {
  const value = readJson(KEYS.notebook);
  if (!Array.isArray(value)) return [];
  return value.filter(isEntry).map((entry) => ({ ...entry }));
}

/** Keeps the notebook. Returns false when nothing could be written. */
export function saveNotebook(entries) {
  if (!Array.isArray(entries)) return false;
  return writeJson(KEYS.notebook, entries);
}

// ----- active days and the plan -----------------------------------------------------------------

/** The days the pupil answered on, as { days: ["YYYY-MM-DD", ...] }; { days: [] } when there are none. */
export function loadActivity() {
  return activityOf(readJson(KEYS.activity)?.days);
}

/** Keeps the active days. Returns false when nothing could be written. */
export function saveActivity(activity) {
  return writeJson(KEYS.activity, activityOf(isRecord(activity) ? activity.days : activity));
}

function isPlan(value) {
  if (!isRecord(value) || !isTime(value.startedAt) || !isRecord(value.done) || !Object.values(value.done).every(isTime)) return false;
  // One plan slot: either for a grade, or for the exam areas (marked `exam`, without a grade).
  if (value.exam === true) return value.grade === undefined;
  return Number.isInteger(value.grade);
}

/** The plan ({ grade, startedAt, done }) or null. Never throws. */
export function loadPlan() {
  const value = readJson(KEYS.plan);
  return isPlan(value) ? value : null;
}

/** Keeps the plan; null removes it. Returns false when nothing could be written. */
export function savePlan(plan) {
  if (plan === null || plan === undefined) {
    remove(KEYS.plan);
    return true;
  }
  return isPlan(plan) ? writeJson(KEYS.plan, plan) : false;
}

// ----- the backup file ------------------------------------------------------------------------------

export const BACKUP_VERSION = 1;

/** Everything a backup carries, as the file holds it: no live session (it belongs to this browser's rotation). */
export function exportData() {
  return {
    app: "znanjograf",
    version: BACKUP_VERSION,
    exportedAt: Date.now(),
    data: {
      mastery: loadMastery(),
      notebook: loadNotebook(),
      history: loadHistory(),
      activity: loadActivity(),
      plan: loadPlan(),
      prefs: getPrefs(),
    },
  };
}

/** The data of a backup file, every record checked the way the loaders check it; null when it is not one of ours. */
export function parseBackup(text) {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(value) || value.app !== "znanjograf" || value.version !== BACKUP_VERSION || !isRecord(value.data)) return null;
  const data = value.data;
  return {
    mastery: Object.fromEntries(Object.entries(byId(data.mastery)).filter(([, record]) => isRecord(record) && STATUSES.has(record.status) && isTime(record.at))),
    notebook: list(data.notebook).filter(isEntry),
    history: Object.fromEntries(Object.entries(byId(data.history)).filter(([, count]) => typeof count === "number" && Number.isFinite(count) && count > 0)),
    activity: activityOf(byId(data.activity).days),
    plan: isPlan(data.plan) ? data.plan : null,
    prefs: { ...byId(data.prefs) },
  };
}

/**
 * Merges an imported copy into what is stored (see learn.mergeBackup) and writes the result.
 * Returns how many topics have a verdict and how many entries the notebook holds afterwards.
 */
export function importData(incoming) {
  const merged = mergeBackup({ mastery: loadMastery(), notebook: loadNotebook(), history: loadHistory(), activity: loadActivity(), plan: loadPlan(), prefs: getPrefs() }, incoming);
  saveMastery(merged.mastery);
  saveNotebook(merged.notebook);
  writeJson(KEYS.history, merged.history);
  saveActivity(merged.activity);
  if (merged.plan) savePlan(merged.plan);
  setPrefs(merged.prefs);
  return { mastery: Object.keys(merged.mastery).length, notebook: merged.notebook.length };
}
