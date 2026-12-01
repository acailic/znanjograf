// site/js/hero.js - which slice of the graph the landing page draws, as pure logic.
//
// spineOf(index) finds the longest chain of hard prerequisites: a root, then what that
// unlocks, and so on to the topic the rest of the chain leads to. heroGraph() takes that
// spine, adds neighbouring topics for texture without letting any grade overflow the map's
// row limit, and lays the whole slice out with the same layout() the map page uses.
//
// Deterministic by construction: every tie falls back to learning order, so the same index
// draws the same picture in both scripts.

import { buildIndex } from "./engine/graph.js";
import { layout } from "./layout.js";

const DEFAULT_LIMIT = 28;
const MAX_PER_GRADE = 7; // one below the layout's MAX_ROWS, so no "+N" node can appear

/**
 * The hard-prerequisite chain inside an already chosen slice, root first, ending at `focusId`.
 * Edges are the bundle's [topic, requires, strength]; a node without a hard prerequisite ends
 * the chain, which is what makes a topic its own root.
 */
export function hardChainOf(ids, edges, focusId) {
  const chosen = new Set(Array.isArray(ids) ? ids : []);
  const chain = [];
  const seen = new Set();
  let id = focusId;
  while (id !== undefined && chosen.has(id) && !seen.has(id)) {
    seen.add(id);
    chain.push(id);
    let step;
    for (const edge of Array.isArray(edges) ? edges : []) {
      if (!Array.isArray(edge) || edge[0] !== id || edge[2] !== "hard") continue;
      if (!chosen.has(edge[1]) || seen.has(edge[1])) continue;
      if (step === undefined) step = edge[1];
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
 * The longest hard-prerequisite chain of the graph, root first.
 * Returns { graph, ids }; `ids` is empty when the index has no topics.
 */
export function spineOf(index) {
  const graph = graphOf(index);
  const order = graph.topicIds;
  const place = new Map(order.map((id, at) => [id, at]));
  const depth = new Map();
  for (const id of order) {
    let best = -1;
    for (const edge of graph.prereqsOf(id)) {
      if (edge.strength !== "hard") continue;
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
    for (const edge of graph.prereqsOf(id)) {
      if (edge.strength !== "hard" || seen.has(edge.id)) continue;
      if (step === undefined || (depth.get(edge.id) ?? 0) > (depth.get(step) ?? 0)) step = edge.id;
    }
    id = step;
  }
  return { graph, ids: ids.reverse() };
}

/**
 * The landing-page slice: the spine plus neighbours, at most `limit` topics and at most
 * MAX_PER_GRADE per grade, laid out. `focus` is the end of the spine.
 */
export function heroGraph(index, options = {}) {
  const limit = Number.isInteger(options.limit) && options.limit > 0 ? options.limit : DEFAULT_LIMIT;
  const { graph, ids: spine } = spineOf(index);
  if (spine.length === 0) {
    const empty = layout({ nodes: [], edges: [], focus: undefined });
    return { ids: [], spine: [], focus: undefined, nodes: [], edges: [], board: empty };
  }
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
  for (const id of spine) add(id);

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

  const byId = new Map((Array.isArray(index?.topics) ? index.topics : []).map((topic) => [topic.id, topic]));
  const nodes = chosen.map((id) => {
    const topic = byId.get(id) ?? {};
    return { id, grade: graph.gradeOf.get(id), name: topic.name ?? id, unit: topic.unit ?? "" };
  });
  const edges = (Array.isArray(index?.edges) ? index.edges : []).filter(
    (edge) => Array.isArray(edge) && taken.has(edge[0]) && taken.has(edge[1]),
  );
  const focus = [...spine].reverse().find((id) => taken.has(id));
  return { ids: chosen, spine, focus, nodes, edges, board: layout({ nodes, edges, focus }) };
}