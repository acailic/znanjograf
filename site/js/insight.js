// site/js/insight.js - what the dashboard reads off the index, as pure functions.
//
// Everything here works from podaci/index.<script>.json alone: the topics, the edges, the units
// and the question counts. The dashboard asks which topics carry the most of the graph, where
// the graph leaps across grades, where it starts, where each grade hands over, and how the
// topics and questions spread over grades, areas and kinds. Nothing touches the DOM or the
// network, and no argument is mutated.

import { buildIndex } from "./engine/graph.js";
import { spineOf } from "./hero.js";

const KINDS = ["concept", "procedure", "reasoning", "problem"];

// One graph per index object; the dashboard calls most of these functions in a row.
const built = new WeakMap();

function of(index) {
  const record = built.get(index);
  if (record) return record;
  const topics = Array.isArray(index?.topics) ? index.topics : [];
  const edges = Array.isArray(index?.edges) ? index.edges : [];
  const graph = buildIndex(topics, edges);
  const byId = new Map();
  for (const topic of topics) if (topic && typeof topic.id === "string" && !byId.has(topic.id)) byId.set(topic.id, topic);
  const value = { graph, byId, topics, edges };
  if (index && typeof index === "object") built.set(index, value);
  return value;
}

const nameOf = (byId, id) => (byId.get(id)?.name ?? String(id));
const gradeOf = (byId, id) => (Number.isInteger(byId.get(id)?.grade) ? byId.get(id).grade : null);
const limitOf = (options, fallback) => (Number.isInteger(options?.limit) && options.limit > 0 ? options.limit : fallback);

/**
 * The topics that carry the most other topics: how many depend on each one, directly or
 * through further prerequisites, counted over every edge (soft edges carry too).
 */
export function keyTopics(index, options = {}) {
  const { graph, byId } = of(index);
  const count = new Map();
  for (const id of graph.topicIds) {
    const seen = new Set();
    const queue = [id];
    while (queue.length > 0) {
      for (const edge of graph.dependentsOf(queue.pop())) {
        if (seen.has(edge.id)) continue;
        seen.add(edge.id);
        queue.push(edge.id);
      }
    }
    count.set(id, seen.size);
  }
  return graph.topicIds
    .map((id) => ({ id, name: nameOf(byId, id), grade: gradeOf(byId, id), unit: byId.get(id)?.unit ?? "", count: count.get(id) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limitOf(options, 10));
}

/** Cross-grade prerequisites, the widest grade gap first; the tie keeps learning order. */
export function longestLeaps(index, options = {}) {
  const { graph, byId } = of(index);
  const leaps = [];
  for (const id of graph.topicIds) {
    const grade = gradeOf(byId, id);
    if (!Number.isInteger(grade)) continue;
    for (const edge of graph.prereqsOf(id)) {
      const requires = gradeOf(byId, edge.id);
      if (!Number.isInteger(requires) || grade <= requires) continue;
      leaps.push({
        topic: { id, name: nameOf(byId, id), grade },
        requires: { id: edge.id, name: nameOf(byId, edge.id), grade: requires },
        strength: edge.strength === "soft" ? "soft" : "hard",
        gap: grade - requires,
      });
    }
  }
  leaps.sort((a, b) => b.gap - a.gap);
  return leaps.slice(0, limitOf(options, 10));
}

/** Topics nothing precedes, in learning order. */
export function rootsOf(index) {
  const { graph, byId } = of(index);
  return graph.topicIds
    .filter((id) => graph.prereqsOf(id).length === 0)
    .map((id) => ({ id, name: nameOf(byId, id), grade: gradeOf(byId, id), unit: byId.get(id)?.unit ?? "" }));
}

/** Per grade, the topics that nothing later in the same grade needs, in learning order. */
export function exitsOf(index) {
  const { graph, byId } = of(index);
  const grades = [...new Set((Array.isArray(index?.grades) ? index.grades : []).filter((grade) => Number.isInteger(grade)))].sort((a, b) => a - b);
  return grades.map((grade) => ({
    grade,
    topics: graph.gradeExits(grade).map((id) => ({ id, name: nameOf(byId, id) })),
  }));
}

/** Grade x area counts of topics, for the matrix. */
export function areaMatrix(index) {
  const { byId } = of(index);
  const grades = [...new Set((Array.isArray(index?.grades) ? index.grades : []).filter((grade) => Number.isInteger(grade)))].sort((a, b) => a - b);
  const areas = [...new Set((Array.isArray(index?.areas) ? index.areas : []).filter((area) => typeof area === "string"))];
  const counts = {};
  for (const grade of grades) counts[grade] = Object.fromEntries(areas.map((area) => [area, 0]));
  for (const topic of byId.values()) {
    const grade = topic?.grade;
    const area = topic?.area;
    if (!Number.isInteger(grade) || !(grade in counts)) continue;
    if (typeof area === "string" && area in counts[grade]) counts[grade][area] += 1;
  }
  return { grades, areas, counts };
}

/** Grade x kind counts of topics, for the stacked bars. */
export function kindMix(index) {
  const { byId } = of(index);
  const grades = [...new Set((Array.isArray(index?.grades) ? index.grades : []).filter((grade) => Number.isInteger(grade)))].sort((a, b) => a - b);
  const kinds = [...new Set([...KINDS, ...[...byId.values()].map((topic) => topic?.kind).filter((kind) => typeof kind === "string" && !KINDS.includes(kind))])];
  const counts = {};
  for (const grade of grades) counts[grade] = Object.fromEntries(kinds.map((kind) => [kind, 0]));
  for (const topic of byId.values()) {
    const grade = topic?.grade;
    const kind = topic?.kind;
    if (!Number.isInteger(grade) || !(grade in counts)) continue;
    if (typeof kind === "string" && kind in counts[grade]) counts[grade][kind] += 1;
  }
  return { grades, kinds, counts };
}

/** The shape of the whole graph: size, depth, the widest grade, the share of hard edges. */
export function shapeOf(index) {
  const { graph, byId } = of(index);
  const hard = (Array.isArray(index?.edges) ? index.edges : []).filter((edge) => Array.isArray(edge) && edge[2] === "hard").length;
  const total = Array.isArray(index?.edges) ? index.edges.length : 0;
  const perGrade = new Map();
  let prerequisites = 0;
  for (const id of graph.topicIds) {
    const grade = gradeOf(byId, id);
    if (Number.isInteger(grade)) perGrade.set(grade, (perGrade.get(grade) ?? 0) + 1);
    prerequisites += graph.prereqsOf(id).length;
  }
  let widest = { grade: null, count: 0 };
  for (const [grade, count] of perGrade) {
    if (count > widest.count) widest = { grade, count };
  }
  const units = new Set([...byId.values()].map((topic) => topic?.unit).filter((unit) => typeof unit === "string" && unit));
  const topics = graph.topicIds.length;
  return {
    topics,
    edges: total,
    hard,
    soft: total - hard,
    hardShare: total === 0 ? 0 : Math.round((hard / total) * 1000) / 1000,
    depth: spineOf(index).ids.length,
    widest,
    units: units.size,
    meanPrereqs: topics === 0 ? 0 : Math.round((prerequisites / topics) * 100) / 100,
  };
}

/** Questions against topics per grade, from the counts the build writes into the index. */
export function coverageOf(index) {
  const { byId } = of(index);
  const byGrade = index?.questionsByGrade && typeof index.questionsByGrade === "object" ? index.questionsByGrade : {};
  const grades = [...new Set((Array.isArray(index?.grades) ? index.grades : []).filter((grade) => Number.isInteger(grade)))].sort((a, b) => a - b);
  return grades.map((grade) => {
    const topics = [...byId.values()].filter((topic) => topic?.grade === grade).length;
    const questions = Number(byGrade[String(grade)] ?? byGrade[grade] ?? 0);
    return { grade, topics, questions, perTopic: topics === 0 ? 0 : Math.round((questions / topics) * 100) / 100 };
  });
}

/**
 * The topics a filter lets through. Every parameter is optional; `vrsta` and `grane` are the
 * kind of topic and the edge strength the fragment keeps.
 */
export function filterTopics(index, filters = {}) {
  const { byId } = of(index);
  const out = [];
  for (const topic of byId.values()) {
    if (Number.isInteger(filters.grade) && topic?.grade !== filters.grade) continue;
    if (typeof filters.area === "string" && filters.area && topic?.area !== filters.area) continue;
    if (typeof filters.unit === "string" && filters.unit && topic?.unit !== filters.unit) continue;
    if (typeof filters.kind === "string" && filters.kind && topic?.kind !== filters.kind) continue;
    out.push(topic);
  }
  return out;
}

/** The subset of edges whose both ends are in `topics`; `hard` keeps the solid ones only. */
export function edgesAmong(index, topics, options = {}) {
  const wanted = new Set((Array.isArray(topics) ? topics : []).map((topic) => topic?.id));
  return (Array.isArray(index?.edges) ? index.edges : []).filter((edge) => {
    if (!Array.isArray(edge) || !wanted.has(edge[0]) || !wanted.has(edge[1])) return false;
    return options.hard === true ? edge[2] === "hard" : true;
  });
}