// Pure helpers for the public catalogue and the computed home quick-start.
import { searchKey } from "./common.js";
import { buildIndex } from "./engine/graph.js";

export function filterTopics(topics, query = "") {
  const list = Array.isArray(topics) ? topics : [];
  const key = searchKey(query);
  if (!key) return [...list];
  return list.filter((topic) => searchKey(`${topic?.name ?? ""} ${topic?.unit ?? ""}`).includes(key));
}

export function groupCatalog(index, { query = "", grade = null } = {}) {
  const topics = filterTopics(index?.topics, query).filter((topic) => grade === null || topic.grade === grade);
  const grades = new Map();
  for (const topic of topics) {
    if (!grades.has(topic.grade)) grades.set(topic.grade, new Map());
    const units = grades.get(topic.grade);
    if (!units.has(topic.unit)) units.set(topic.unit, []);
    units.get(topic.unit).push(topic);
  }
  return [...grades].map(([number, units]) => ({
    grade: number,
    topicCount: (index?.topics ?? []).filter((topic) => topic.grade === number).length,
    questionCount: Number(index?.questionsByGrade?.[number] ?? index?.questionsByGrade?.[String(number)] ?? 0),
    units: [...units].map(([name, items]) => ({ name, topics: items })),
  }));
}

export function resolveCatalogTopic(index, id) {
  const byId = new Map((index?.topics ?? []).map((topic) => [topic.id, topic]));
  let current = id;
  const seen = new Set();
  while (!byId.has(current) && !seen.has(current)) {
    seen.add(current);
    const target = index?.aliases?.[current];
    current = Array.isArray(target) ? target[0] : target;
    if (typeof current !== "string") return null;
  }
  return byId.get(current) ?? null;
}

export function demoTopic(index) {
  const topics = Array.isArray(index?.topics) ? index.topics : [];
  if (!topics.length) return null;
  const highest = Math.max(...topics.map((topic) => Number.isInteger(topic.grade) ? topic.grade : 0));
  const candidates = topics.filter((topic) => topic.grade === highest);
  const graph = buildIndex(topics, Array.isArray(index?.edges) ? index.edges : [], index?.aliases ?? {});
  let best = null;
  let count = -1;
  for (const topic of candidates) {
    const ancestors = graph.hardAncestorsOf(topic.id).size;
    if (ancestors > count) {
      best = topic;
      count = ancestors;
    }
  }
  return best;
}

export function rootRedirect(index, params = {}) {
  if (params.topic) {
    const topic = resolveCatalogTopic(index, params.topic);
    return topic ? { path: "mapa/", params: { topic: topic.id, ...(params.script ? { script: params.script } : {}) } } : null;
  }
  if (Number.isInteger(params.grade) && (index?.grades ?? []).includes(params.grade)) {
    return { path: "razred/", params: { grade: params.grade, ...(params.script ? { script: params.script } : {}) } };
  }
  return null;
}
