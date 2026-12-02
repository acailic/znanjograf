// site/js/hero.js - which slice of the graph the landing page draws, as pure logic.
//
// spineOf(index) finds the longest chain of prerequisites: a root, then what that unlocks,
// and so on to the topic the rest of the chain leads to. Both strengths count, because most
// of this graph is soft; where two steps are equally deep, the hard one wins. heroGraph()
// takes that spine, adds neighbouring topics for texture without letting any grade overflow
// the map's row limit, and lays the whole slice out with the same layout() the map page uses.
// plateOf() is the landing plate instead of the slice: every topic of the index as an
// unlabelled dot in its grade column, so the whole atlas is one calm picture.
//
// Deterministic by construction: every tie falls back to learning order and every jitter to
// the topic id, so the same index draws the same picture in both scripts.

import { buildIndex } from "./engine/graph.js";
import { layout } from "./layout.js";

const DEFAULT_LIMIT = 28;
const MAX_PER_GRADE = 7; // one below the layout's MAX_ROWS, so no "+N" node can appear

/**
 * The prerequisite chain inside an already chosen slice, root first, ending at `focusId`.
 * Edges are the bundle's [topic, requires, strength]; both strengths are followed, and a
 * node without a prerequisite ends the chain, which is what makes a topic its own root.
 */
export function chainOf(ids, edges, focusId) {
  const chosen = new Set(Array.isArray(ids) ? ids : []);
  const list = Array.isArray(edges) ? edges : [];
  const chain = [];
  const seen = new Set();
  let id = focusId;
  while (id !== undefined && chosen.has(id) && !seen.has(id)) {
    seen.add(id);
    chain.push(id);
    let step;
    let stepHard = false;
    for (const edge of list) {
      if (!Array.isArray(edge) || edge[0] !== id) continue;
      if (!chosen.has(edge[1]) || seen.has(edge[1])) continue;
      const hard = edge[2] === "hard";
      if (step === undefined || (hard && !stepHard)) {
        step = edge[1];
        stepHard = hard;
      }
    }
    id = step;
  }
  return chain.reverse();
}

/** The graph behind an index bundle, or an empty one when there is no index yet. */
function graphOf(index) {
  const topics = Array.isArray(index?.topics) ? index.topics : [];
  const edges = Array.isArray(index?.edges) ? index.edges : [];
  return buildIndex(topics, edges);
}

/**
 * The longest prerequisite chain of the graph, root first; on an equal depth the hard step wins.
 * Returns { graph, ids }; `ids` is empty when the index has no topics.
 */
export function spineOf(index) {
  const graph = graphOf(index);
  const order = graph.topicIds;
  const depth = new Map();
  for (const id of order) {
    let best = -1;
    for (const edge of graph.prereqsOf(id)) {
      best = Math.max(best, depth.get(edge.id) ?? 0);
    }
    depth.set(id, best + 1);
  }
  if (order.length === 0) return { graph, ids: [] };
  let end = order[0];
  for (const id of order) {
    if (depth.get(id) > depth.get(end)) end = id;
  }
  const ids = [];
  const seen = new Set();
  let id = end;
  while (id !== undefined && !seen.has(id)) {
    seen.add(id);
    ids.push(id);
    let step;
    let stepHard = false;
    for (const edge of graph.prereqsOf(id)) {
      if (seen.has(edge.id)) continue;
      const hard = edge.strength === "hard";
      const deeper = (depth.get(edge.id) ?? 0) > (depth.get(step) ?? 0);
      if (step === undefined || deeper || (depth.get(edge.id) ?? 0) === (depth.get(step) ?? 0) && hard && !stepHard) {
        step = edge.id;
        stepHard = hard;
      }
    }
    id = step;
  }
  return { graph, ids: ids.reverse() };
}

/**
 * The landing-page slice: the spine plus neighbours, at most `limit` topics and at most
 * MAX_PER_GRADE per grade, laid out. `focus` is the deepest drawn spine topic.
 * With `options.window`, only that many consecutive spine topics are drawn, centred on the
 * spine, so the picture stays a few columns wide; their neighbours sit one hop away and never
 * extend the chain. Omit it to draw the whole spine, which is what the story needs.
 */
export function heroGraph(index, options = {}) {
  const limit = Number.isInteger(options.limit) && options.limit > 0 ? options.limit : DEFAULT_LIMIT;
  const { graph, ids: spine } = spineOf(index);
  if (spine.length === 0) {
    const empty = layout({ nodes: [], edges: [], focus: undefined });
    return { ids: [], spine: [], focus: undefined, nodes: [], edges: [], board: empty };
  }
  const windowSize = Number.isInteger(options.window) && options.window >= 2 ? Math.min(options.window, spine.length) : spine.length;
  const start = Math.floor((spine.length - windowSize) / 2);
  const seed = windowSize < spine.length ? spine.slice(start, start + windowSize) : spine;
  const chosen = [];
  const taken = new Set();
  const perGrade = new Map();
  const add = (id) => {
    if (taken.has(id) || chosen.length >= limit) return false;
    const grade = graph.gradeOf.get(id);
    if ((perGrade.get(grade) ?? 0) >= MAX_PER_GRADE) return false;
    taken.add(id);
    chosen.push(id);
    perGrade.set(grade, (perGrade.get(grade) ?? 0) + 1);
    return true;
  };
  for (const id of seed) add(id);

  if (seed !== spine) {
    // One hop only; prerequisites of the window root and dependents of its tail would add columns.
    const outside = new Set([
      ...graph.prereqsOf(seed[0]).map((edge) => edge.id),
      ...graph.dependentsOf(seed.at(-1)).map((edge) => edge.id),
    ]);
    for (const id of seed) {
      if (chosen.length >= limit) break;
      for (const edge of [...graph.prereqsOf(id), ...graph.dependentsOf(id)]) {
        if (chosen.length >= limit) break;
        if (outside.has(edge.id) || taken.has(edge.id)) continue;
        add(edge.id);
      }
    }
  } else {
    let frontier = spine.slice();
    while (frontier.length > 0 && chosen.length < limit) {
      const next = [];
      for (const id of frontier) {
        for (const edge of [...graph.prereqsOf(id), ...graph.dependentsOf(id)]) {
          if (taken.has(edge.id)) continue;
          if (add(edge.id)) next.push(edge.id);
        }
      }
      frontier = next;
    }
  }

  const byId = new Map((Array.isArray(index?.topics) ? index.topics : []).map((topic) => [topic.id, topic]));
  const nodes = chosen.map((id) => {
    const topic = byId.get(id) ?? {};
    return { id, grade: graph.gradeOf.get(id), name: topic.name ?? id, unit: topic.unit ?? "" };
  });
  const edges = (Array.isArray(index?.edges) ? index.edges : []).filter(
    (edge) => Array.isArray(edge) && taken.has(edge[0]) && taken.has(edge[1]),
  );
  const focus = [...seed].reverse().find((id) => taken.has(id));
  return { ids: chosen, spine, focus, nodes, edges, board: layout({ nodes, edges, focus }) };
}

const PLATE_WIDTH = 1000;
const PLATE_HEIGHT = 620;
const PLATE_PAD = 46;

/** FNV-1a over the topic id: a stable pseudo-random seed for the plate, equal in both scripts. */
function hashId(id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * The landing plate: every topic of the index in an unlabelled dot map, one column per grade,
 * with deterministic jitter inside the column. No labels - the hover card and the written list
 * carry the names - so the full graph stays one calm picture. `focus` is the deepest spine
 * topic, the entry point for the keyboard walk. Coordinates are rounded so two runs, and both
 * scripts, compare equal.
 */
export function plateOf(index) {
  const topics = Array.isArray(index?.topics) ? index.topics : [];
  const grades = Array.isArray(index?.grades)
    ? index.grades.filter((grade) => Number.isInteger(grade)).sort((a, b) => a - b)
    : [...new Set(topics.map((topic) => topic.grade))].sort((a, b) => a - b);
  const colW = PLATE_WIDTH / Math.max(grades.length, 1);
  const nodes = [];
  for (const [column, grade] of grades.entries()) {
    const list = topics.filter((topic) => topic.grade === grade);
    list.forEach((topic, i) => {
      const h = hashId(topic.id);
      const x = column * colW + colW / 2 + (((h % 100) - 50) / 100) * colW * 0.52;
      const y = PLATE_PAD
        + ((i + 0.5) * (PLATE_HEIGHT - 2 * PLATE_PAD)) / Math.max(list.length, 1)
        + (((((h >> 7) % 100) - 50) / 100) * 14);
      nodes.push({ id: topic.id, grade, ordinal: i + 1, name: topic.name ?? topic.id, unit: topic.unit ?? "", area: topic.area ?? "", kind: topic.kind ?? "", x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 });
    });
  }
  const known = new Set(topics.map((topic) => topic.id));
  const edges = (Array.isArray(index?.edges) ? index.edges : [])
    .filter((edge) => Array.isArray(edge) && known.has(edge[0]) && known.has(edge[1]));
  const { ids: spineIds } = spineOf(index);
  return {
    ids: topics.map((topic) => topic.id),
    nodes,
    edges,
    focus: spineIds.length > 0 ? spineIds[spineIds.length - 1] : undefined,
    width: PLATE_WIDTH,
    height: PLATE_HEIGHT,
  };
}