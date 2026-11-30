// site/js/review-sheet.js - the model behind the teacher review sheet (plan 2026-11-28, task 1):
//
//   sheetOf(index, gradeData, grade) -> { grade, topics }
//
// The topics of one grade, in the order of index.topics, each carrying what the printed
// sheet needs: name, unit and area from the index; summary, mastery and curriculum from the
// grade bundle's topic record; prerequisites from the index edges (hard first, then soft,
// in edge order); and the questions of the grade bundle, grouped by the topic their id
// ends in and sorted by the number after "-q". A grade with no topics (9, say) gives
// topics: []. Nothing here touches the DOM or the network, and no argument is mutated.

import { topicOfQuestion } from "./data.js";

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const textOrEmpty = (value) => (typeof value === "string" ? value : "");
const copyList = (value) => (Array.isArray(value) ? value.slice() : []);

/** The index topics in file order, each with its id as a string; anything else is skipped. */
function indexTopicsInOrder(index) {
  const source = isRecord(index) ? index.topics : null;
  const out = [];
  if (Array.isArray(source)) {
    for (const entry of source) {
      if (isRecord(entry) && entry.id !== undefined && entry.id !== null) out.push({ ...entry, id: String(entry.id) });
    }
  } else if (isRecord(source)) {
    for (const [id, entry] of Object.entries(source)) {
      if (isRecord(entry)) out.push({ ...entry, id });
    }
  }
  return out;
}

/** index.edges ([topic, requires, strength]) grouped by dependent topic, in edge order. */
function edgesByTopic(edges) {
  const grouped = new Map();
  for (const edge of Array.isArray(edges) ? edges : []) {
    if (!Array.isArray(edge) || edge[0] === undefined || edge[0] === null) continue;
    const dependent = String(edge[0]);
    const list = grouped.get(dependent);
    if (list) list.push(edge);
    else grouped.set(dependent, [edge]);
  }
  return grouped;
}

/** The prerequisites of one topic: hard edges first, then the rest, in index edge order. */
function prereqsOf(topicId, edges, topicsById) {
  const hard = [];
  const soft = [];
  for (const edge of edges.get(topicId) ?? []) {
    const id = String(edge[1]);
    const target = topicsById.get(id);
    if (!target) continue; // an edge whose prerequisite has no index topic is left out
    const prereq = { id, name: textOrEmpty(target.name), grade: target.grade, strength: edge[2] };
    if (prereq.strength === "hard") hard.push(prereq);
    else soft.push(prereq);
  }
  return hard.concat(soft);
}

/** One question of the bundle, carrying the id the bundle stores it under. */
function questionOf(id, record) {
  const question = isRecord(record) ? record : {};
  return {
    id: String(id),
    level: question.level,
    type: question.type,
    prompt: textOrEmpty(question.prompt),
    choices: copyList(question.choices),
    answer: question.answer,
    explanation: textOrEmpty(question.explanation),
    figure: isRecord(question.figure) ? question.figure : null,
  };
}

/** The grade bundle's questions, grouped by the topic their id ends in, in file order. */
function questionsByTopic(gradeData) {
  const grouped = new Map();
  const questions = isRecord(gradeData) && isRecord(gradeData.questions) ? gradeData.questions : {};
  for (const [id, record] of Object.entries(questions)) {
    const question = questionOf(id, record);
    const topic = topicOfQuestion(id);
    const list = grouped.get(topic);
    if (list) list.push(question);
    else grouped.set(topic, [question]);
  }
  return grouped;
}

const QUESTION_NUMBER = /-q(\d+)$/;
const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** The number after "-q" at the end of a question id, or null when there is none. */
function questionNumber(id) {
  const match = QUESTION_NUMBER.exec(id);
  return match ? Number(match[1]) : null;
}

/** `-q2` before `-q10`; ids without the suffix keep a lexical order after the numbered ones. */
function compareQuestions(a, b) {
  const left = questionNumber(a.id);
  const right = questionNumber(b.id);
  if (left === null && right === null) return byText(a.id, b.id);
  if (left === null) return 1;
  if (right === null) return -1;
  if (left !== right) return left - right;
  return byText(a.id, b.id);
}

/**
 * The review sheet of one grade: `{ grade, topics }`, the topics in the order of
 * `index.topics`. Each topic carries the name, unit and area of the index; the summary,
 * mastery and curriculum of its record in the grade bundle; its prerequisites (hard edges
 * first); and its questions, sorted by the number after "-q". A grade without topics,
 * 9 say, gives `topics: []`. The arguments are only read, never changed.
 */
export function sheetOf(index, gradeData, grade) {
  const topics = indexTopicsInOrder(index);
  const topicsById = new Map(topics.map((topic) => [topic.id, topic]));
  const edges = edgesByTopic(isRecord(index) ? index.edges : null);
  const details = isRecord(gradeData) && isRecord(gradeData.topics) ? gradeData.topics : {};
  const questions = questionsByTopic(gradeData);

  const sheet = [];
  for (const topic of topics) {
    if (topic.grade !== grade) continue;
    const detail = isRecord(details[topic.id]) ? details[topic.id] : {};
    sheet.push({
      id: topic.id,
      name: textOrEmpty(topic.name),
      unit: textOrEmpty(topic.unit),
      area: textOrEmpty(topic.area),
      summary: textOrEmpty(detail.summary),
      mastery: copyList(detail.mastery),
      curriculum: copyList(detail.curriculum),
      prereqs: prereqsOf(topic.id, edges, topicsById),
      questions: (questions.get(topic.id) ?? []).sort(compareQuestions),
    });
  }
  return { grade, topics: sheet };
}
