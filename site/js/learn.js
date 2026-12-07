// site/js/learn.js - the learn loop as pure functions: a missed task enters the notebook,
// two right retests graduate it, and the last verdicts color the map. The same file holds
// the days the pupil was active (and the streak read off them), the seven-day plan built
// from the weak topics, and the merge of an imported copy of the local data.
//
// An entry is { questionId, topic, grade, addedAt, dueAt, streak, graduatedAt }.
// A mastery record is { status, at } per topic. Nothing here touches the DOM or storage;
// the page reads and writes through storage.js and passes the values in.

export const DAY = 86400000;
export const GRADUATE_STREAK = 2;
export const PLAN_DAYS = 6;
export const PLAN_RETEST_DAY = 7;
export const PLAN_PER_DAY = 5;
export const PLAN_LIMIT = PLAN_DAYS * PLAN_PER_DAY;
export const ACTIVITY_DAYS = 370;

const STATUSES = new Set(["mastered", "shaky", "weak", "inferred", "untested"]);
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

const list = (value) => (Array.isArray(value) ? value : []);
const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isTime = (value) => typeof value === "number" && Number.isFinite(value);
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

// ----- activity: the days on which the pupil answered something ---------------------------------

/** A local date as YYYY-MM-DD; "" for a time that is not one. */
export function dayKey(time) {
  if (!isTime(time)) return "";
  const date = new Date(time);
  const pad = (part) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The days kept: unique YYYY-MM-DD keys, in order, at most the last ACTIVITY_DAYS of them. */
export function activityOf(days) {
  return { days: [...new Set(list(days).filter((key) => typeof key === "string" && DATE_KEY.test(key)))].sort().slice(-ACTIVITY_DAYS) };
}

/** The activity with the day of `now` added. */
export function markActivity(activity, now) {
  const today = dayKey(now);
  const days = activityOf(isRecord(activity) ? activity.days : activity).days;
  return activityOf(today ? [...days, today] : days);
}

/** Consecutive active days that end today, or yesterday when today has no answer yet. */
export function streakOf(activity, now) {
  const days = new Set(activityOf(isRecord(activity) ? activity.days : activity).days);
  const today = new Date(isTime(now) ? now : NaN);
  if (Number.isNaN(today.getTime())) return 0;
  const year = today.getFullYear();
  const month = today.getMonth();
  let date = today.getDate() - (days.has(dayKey(today.getTime())) ? 0 : 1);
  let streak = 0;
  while (days.has(dayKey(new Date(year, month, date).getTime()))) {
    streak += 1;
    date -= 1;
  }
  return streak;
}

// ----- the verdict tally and the calendar of active days ----------------------------------------

/** Weeks start on Monday; getDay() is 0 for Sunday, so a date's offset in its week is (getDay() + 6) % 7. */
export const WEEK_START = 1;

const JUDGED = new Set(["mastered", "shaky", "weak"]);

const statusOf = (value) => (typeof value === "string" ? value : isRecord(value) ? value.status : undefined);

/**
 * How many topics stand where: `judged` is mastered, shaky and weak together, `untested` covers
 * topics never met and those only "inferred", and `total` is every topic passed in.
 */
export function masteryCounts(topics, verdicts) {
  const byTopic = isRecord(verdicts) ? verdicts : {};
  const counts = { mastered: 0, shaky: 0, weak: 0, untested: 0, total: 0, judged: 0 };
  for (const topic of list(topics)) {
    const id = isRecord(topic) ? topic.id : topic;
    const status = typeof id === "string" ? statusOf(byTopic[id]) : undefined;
    counts.total += 1;
    if (JUDGED.has(status)) counts[status] += 1;
    else counts.untested += 1;
  }
  counts.judged = counts.mastered + counts.shaky + counts.weak;
  return counts;
}

/**
 * The last `limit` days ending on the day of `now`, as Monday-first weeks of seven cells for a
 * calendar of squares: a cell is null outside the window, otherwise { key, on, today }. `labels`
 * marks each week where a new month starts, `monthly` counts the active days a month in the order
 * first seen, and `span` is the window's first and last day. Dates are stepped by calendar day in
 * local time, never by milliseconds, so a change to or from summer time cannot shift a square.
 */
export function activityCalendar(activity, now, limit = ACTIVITY_DAYS) {
  const days = activityOf(isRecord(activity) ? activity.days : activity).days;
  if (days.length === 0 || !isTime(now)) return { weeks: [], labels: [], monthly: [], total: 0, span: { from: "", to: "" } };
  const width = Number.isInteger(limit) && limit > 0 ? limit : ACTIVITY_DAYS;
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (width - 1));
  const aligned = new Date(start.getFullYear(), start.getMonth(), start.getDate() - ((start.getDay() + 6) % 7));
  const startKey = dayKey(start.getTime());
  const todayKey = dayKey(today.getTime());
  const onSet = new Set(days);
  const cells = [];
  const cursor = new Date(aligned.getFullYear(), aligned.getMonth(), aligned.getDate());
  let key = dayKey(cursor.getTime());
  while (key <= todayKey) {
    cells.push(key >= startKey ? { key, on: onSet.has(key), today: key === todayKey } : null);
    cursor.setDate(cursor.getDate() + 1);
    key = dayKey(cursor.getTime());
  }
  const weeks = [];
  for (let at = 0; at < cells.length; at += 7) {
    const week = cells.slice(at, at + 7);
    while (week.length < 7) week.push(null);
    weeks.push(week);
  }
  const labels = [];
  let previous = -1;
  cells.forEach((cell, at) => {
    if (!cell) return;
    const month = Number(cell.key.slice(5, 7)) - 1;
    if (month !== previous) {
      labels.push({ week: Math.floor(at / 7), month });
      previous = month;
    }
  });
  const monthly = [];
  const seen = new Map();
  let total = 0;
  for (const cell of cells) {
    if (!cell || !cell.on) continue;
    total += 1;
    const month = Number(cell.key.slice(5, 7)) - 1;
    const at = seen.get(month);
    if (at === undefined) {
      seen.set(month, monthly.length);
      monthly.push({ month, count: 1 });
    } else {
      monthly[at].count += 1;
    }
  }
  return { weeks, labels, monthly, total, span: { from: startKey, to: todayKey } };
}

// ----- the seven-day plan ----------------------------------------------------------------------

/** The index of today's day in the plan, from the day of `startedAt`; negative before, PLAN_RETEST_DAY on the retest day. */
export function planDayIndex(plan, now) {
  const first = new Date(isTime(plan?.startedAt) ? plan.startedAt : NaN);
  const today = new Date(isTime(now) ? now : NaN);
  if (Number.isNaN(first.getTime()) || Number.isNaN(today.getTime())) return null;
  const from = Date.UTC(first.getFullYear(), first.getMonth(), first.getDate());
  const at = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((at - from) / DAY);
}

/**
 * The topics in the given order spread over PLAN_DAYS days from the day of `startedAt`, at most
 * PLAN_PER_DAY a day and PLAN_LIMIT in all; the seventh day is the retest. `done` marks topics
 * checked off. `left` says how many topics did not fit.
 */
export function buildPlan(topics, startedAt, done, now) {
  const every = list(topics).filter((topic) => isRecord(topic) && typeof topic.id === "string");
  const chosen = every.slice(0, PLAN_LIMIT);
  // Balanced: the first `rest` days get one topic more than the others.
  const base = Math.floor(chosen.length / PLAN_DAYS);
  const rest = chosen.length % PLAN_DAYS;
  const first = new Date(isTime(startedAt) ? startedAt : NaN);
  const day = (offset) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + offset).getTime();
  const days = [];
  for (let at = 0, index = 0; at < chosen.length; index += 1) {
    const count = base + (index < rest ? 1 : 0);
    days.push({ index, date: day(index), topics: chosen.slice(at, at + count).map((topic) => ({ ...topic, done: isTime(done?.[topic.id]) })) });
    at += count;
  }
  return { startedAt, days, retestDate: day(PLAN_RETEST_DAY - 1), left: every.length - chosen.length, today: planDayIndex({ startedAt }, now) };
}

/** The plan with one topic checked or unchecked; a fresh object, the original untouched. */
export function togglePlanDone(plan, topicId, now) {
  const done = { ...(isRecord(plan?.done) ? plan.done : {}) };
  if (isTime(done[topicId])) delete done[topicId];
  else done[topicId] = now;
  const out = { startedAt: plan?.startedAt, done };
  // One plan slot: a grade plan names its grade, an exam plan keeps its `exam` mark;
  // a plan carries only the keys it really has, so JSON keeps it that way too.
  if (Number.isInteger(plan?.grade)) out.grade = plan.grade;
  if (plan?.exam === true) out.exam = true;
  return out;
}

/**
 * True when the one plan slot holds a plan of the other kind than the page is about to start:
 * the grade plan of /plan/ and the exam plan of /zavrsni/ share the slot, so starting the one
 * would erase the other without a trace. The pages ask (window.confirm) before they overwrite.
 */
export function planOfOtherKind(stored, forExam) {
  if (!isRecord(stored)) return false;
  return forExam ? stored.exam !== true && Number.isInteger(stored.grade) : stored.exam === true;
}

// ----- an imported copy of the local data ----------------------------------------------------------

const byId = (value) => (isRecord(value) ? value : {});

/** Both sides' records by key; where both have one, `pick` decides. */
function mergeRecords(left, right, pick) {
  const out = { ...byId(left) };
  for (const [id, record] of Object.entries(byId(right))) {
    out[id] = isRecord(out[id]) && isRecord(record) ? pick(out[id], record) : isRecord(record) ? record : out[id];
  }
  return out;
}

const progressOf = (entry) => (entry.graduatedAt ? 2 : entry.streak > 0 ? 1 : 0);

/** Two count maps (id -> number) united, the larger count standing. */
function mergeCounts(mine, theirs) {
  const out = { ...byId(mine) };
  for (const [id, count] of Object.entries(byId(theirs))) out[id] = Math.max(out[id] ?? 0, count);
  return out;
}

/** The notebook entry that got further: graduated, then a longer streak, then the newer one. */
function furtherEntry(mine, theirs) {
  if (progressOf(theirs) !== progressOf(mine)) return progressOf(theirs) > progressOf(mine) ? theirs : mine;
  if (theirs.streak !== mine.streak) return theirs.streak > mine.streak ? theirs : mine;
  return theirs.addedAt > mine.addedAt ? theirs : mine;
}

function mergeNotebook(mine, theirs) {
  const out = [...list(mine)];
  const at = new Map(out.map((entry, index) => [entry.questionId, index]));
  for (const entry of list(theirs)) {
    const mineAt = at.get(entry.questionId);
    if (mineAt === undefined) {
      at.set(entry.questionId, out.length);
      out.push(entry);
    } else {
      out[mineAt] = furtherEntry(out[mineAt], entry);
    }
  }
  return out;
}

const newer = (field) => (mine, theirs) => (isTime(theirs?.[field]) && (!isTime(mine?.[field]) || theirs[field] > mine[field]) ? theirs : mine);

/**
 * An imported copy merged into the local one: the newer mastery verdict wins, the further-practised
 * notebook entry wins, rotation history keeps the larger count, active days unite, the newer plan
 * wins and preferences take the imported values. Both sides are left as they were.
 */
export function mergeBackup(local, incoming) {
  const mine = byId(local);
  const theirs = byId(incoming);
  return {
    mastery: mergeRecords(mine.mastery, theirs.mastery, (x, y) => (y.at > x.at ? y : x)),
    notebook: mergeNotebook(mine.notebook, theirs.notebook),
    history: mergeCounts(mine.history, theirs.history),
    activity: activityOf([...activityOf(byId(mine.activity).days).days, ...activityOf(byId(theirs.activity).days).days]),
    plan: newer("startedAt")(mine.plan, theirs.plan) ?? null,
    prefs: { ...byId(mine.prefs), ...byId(theirs.prefs) },
  };
}