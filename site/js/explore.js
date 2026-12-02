// site/js/explore.js - the explore view as pure functions: the expansion around a topic, the
// prerequisite chain to its root, a directional neighbour pick, and the map camera arithmetic.

const CAP = 60;

/** Neighbours of `id` in walk order: prerequisites first, then dependents. */
function edgesOf(graph, id, soft) {
  const out = [];
  for (const edges of [graph.prereqsOf(id), graph.dependentsOf(id)]) {
    for (const edge of edges || []) {
      if (!edge || !edge.id) continue;
      if (!soft && edge.strength !== "hard") continue;
      out.push(edge.id);
    }
  }
  return out;
}

/** Topics within `depth` steps of `rootId`, level by level, capped at CAP including the root. */
export function expand(graph, rootId, depth, options = {}) {
  if (!graph.learningOrder([rootId]).includes(rootId)) return { ids: [], truncated: 0 };
  const soft = options.soft === true;
  const span = depth === Infinity ? Infinity : Number(depth) || 0;
  const seen = new Set([rootId]);
  const kept = [rootId];
  let frontier = [rootId];
  let level = 0;
  let truncated = false;
  while (frontier.length > 0 && level < span) {
    level += 1;
    const found = [];
    for (const id of frontier) {
      for (const neighbour of edgesOf(graph, id, soft)) {
        if (seen.has(neighbour)) continue;
        seen.add(neighbour);
        found.push(neighbour);
      }
    }
    if (found.length === 0) break;
    if (!truncated) {
      if (kept.length + found.length > CAP) {
        kept.push(...graph.learningOrder(found).slice(0, CAP - kept.length));
        truncated = true;
      } else {
        kept.push(...graph.learningOrder(found));
      }
    }
    frontier = found;
  }
  return { ids: graph.learningOrder(kept), truncated: truncated ? seen.size - kept.length : 0 };
}

/** True when asking for more levels than one adds no topic to the direct neighbourhood. */
export function depthAddsNothing(graph, rootId, depth, options = {}) {
  if (!(depth > 1)) return false;
  const direct = new Set(expand(graph, rootId, 1, options).ids);
  return expand(graph, rootId, depth, options).ids.every((id) => direct.has(id));
}

/** Distinct ancestors of `id` through hard prerequisites, memoised per chain call. */
function hardDepth(graph, id, memo) {
  const cached = memo.get(id);
  if (cached !== undefined) return cached;
  const seen = new Set();
  const stack = [id];
  while (stack.length > 0) {
    for (const edge of graph.prereqsOf(stack.pop()) || []) {
      if (!edge || edge.strength !== "hard" || seen.has(edge.id)) continue;
      seen.add(edge.id);
      stack.push(edge.id);
    }
  }
  memo.set(id, seen.size);
  return seen.size;
}

/** The hard prerequisite chain from a root down to `focusId`, inclusive. */
export function chainToRoot(graph, focusId) {
  if (!graph.learningOrder([focusId]).includes(focusId)) return [];
  const memo = new Map();
  const chain = [];
  const seen = new Set();
  let id = focusId;
  while (!seen.has(id)) {
    seen.add(id);
    chain.push(id);
    const upstream = (graph.prereqsOf(id) || []).filter(
      (edge) => edge && edge.id && edge.strength === "hard" && !seen.has(edge.id),
    );
    if (upstream.length === 0) break;
    let best = upstream[0].id;
    for (let i = 1; i < upstream.length; i += 1) {
      const candidate = upstream[i].id;
      const delta = hardDepth(graph, candidate, memo) - hardDepth(graph, best, memo);
      if (delta > 0 || (delta === 0 && graph.learningOrder([best, candidate])[0] === candidate)) {
        best = candidate;
      }
    }
    id = best;
  }
  return chain.reverse();
}

/** The node ahead of `id` in (dx, dy) with the smallest weighted distance, or null. */
export function neighbourInDirection(nodes, id, dx, dy) {
  const origin = nodes.find((node) => node.id === id);
  if (!origin) return null;
  const x0 = origin.x + origin.w / 2;
  const y0 = origin.y + origin.h / 2;
  let best = null;
  let bestScore = Infinity;
  for (const node of nodes) {
    if (node.id === id) continue;
    const px = node.x + node.w / 2 - x0;
    const py = node.y + node.h / 2 - y0;
    if (dx !== 0 && !(dx * px > 0)) continue;
    if (dy !== 0 && !(dy * py > 0)) continue;
    const score = dx !== 0 ? Math.abs(px) + 2 * Math.abs(py) : Math.abs(py) + 2 * Math.abs(px);
    if (score < bestScore) {
      bestScore = score;
      best = node.id;
    }
  }
  return best;
}

/** The whole drawing area as a camera. */
export function fitCamera(width, height) {
  return { x: 0, y: 0, w: width, h: height };
}

/** `camera` with the bounds aspect restored and the window kept inside the allowed range. */
export function clampCamera(camera, bounds) {
  const w = Math.min(Math.max(camera.w, bounds.width / 4), bounds.width);
  const h = w * bounds.height / bounds.width;
  return {
    x: Math.min(Math.max(camera.x, -40), bounds.width - w + 40),
    y: Math.min(Math.max(camera.y, -40), bounds.height - h + 40),
    w,
    h,
  };
}

/** A zoom by `factor` that keeps `anchor` under the pointer; factor > 1 zooms in. */
export function zoomAt(camera, factor, anchor, bounds) {
  const w = Math.min(Math.max(camera.w / factor, bounds.width / 4), bounds.width);
  const scale = w / camera.w;
  return clampCamera({
    x: anchor.x - (anchor.x - camera.x) * scale,
    y: anchor.y - (anchor.y - camera.y) * scale,
    w,
    h: w * bounds.height / bounds.width,
  }, bounds);
}

/** A drag of (dxScreen, dyScreen) pixels of the map on a clientWidth-wide canvas. */
export function panCamera(camera, dxScreen, dyScreen, clientWidth, bounds) {
  const scale = camera.w / clientWidth;
  return clampCamera({
    x: camera.x - dxScreen * scale,
    y: camera.y - dyScreen * scale,
    w: camera.w,
    h: camera.h,
  }, bounds);
}

/** `camera` moved so `point` sits in its middle. */
export function centerCamera(camera, point, bounds) {
  return clampCamera({
    x: point.x - camera.w / 2,
    y: point.y - camera.h / 2,
    w: camera.w,
    h: camera.h,
  }, bounds);
}