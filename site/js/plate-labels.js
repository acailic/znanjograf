// site/js/plate-labels.js - what a dot on the atlas says at which zoom, and which labels are
// dropped so the plate stays readable. Pure functions: the page only applies their answer.

/** Screen scale, plate units to pixels, at which the numbers appear and the names join them. */
export const NUMBER_SCALE = 1.8;
export const NAME_SCALE = 2.8;

/** The least screen distance between two labels of one grade column, by level. */
const GAP_PX = { nums: 14, names: 30 };

/** How much a label is written: nothing at the whole plate, the number, then the short name too. */
export function labelLevel(scale) {
  if (!(scale >= NUMBER_SCALE)) return "none";
  return scale >= NAME_SCALE ? "names" : "nums";
}

/** A name cut at a word boundary, with an ellipsis, when it does not fit the plate label. */
export function shortName(name, limit = 22) {
  const text = String(name ?? "").trim();
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  const space = cut.lastIndexOf(" ");
  return `${(space > limit / 2 ? cut.slice(0, space) : cut).trimEnd()}\u2026`;
}

/**
 * The ids that earn a label at this camera: per grade column, top to bottom, a label is kept
 * only when it clears the minimum gap from every label already kept; the reader's chain goes
 * first, whatever the gap. Nodes far outside the view are not considered at all.
 */
export function visibleLabels(nodes, { level, scale, camera, priority = new Set() } = {}) {
  if (level !== "nums" && level !== "names") return new Set();
  const gap = GAP_PX[level] / scale;
  const columns = new Map();
  for (const node of nodes) {
    if (node.x < camera.x - 40 || node.x > camera.x + camera.w + 40) continue;
    if (node.y < camera.y - 20 || node.y > camera.y + camera.h + 20) continue;
    if (!columns.has(node.grade)) columns.set(node.grade, []);
    columns.get(node.grade).push(node);
  }
  const kept = new Set();
  for (const column of columns.values()) {
    column.sort((a, b) => a.y - b.y || (a.ordinal ?? 0) - (b.ordinal ?? 0));
    const keptY = [];
    for (const node of column) {
      if (!priority.has(node.id)) continue;
      kept.add(node.id);
      keptY.push(node.y);
    }
    for (const node of column) {
      if (kept.has(node.id)) continue;
      if (!keptY.every((y) => Math.abs(y - node.y) >= gap)) continue;
      kept.add(node.id);
      keptY.push(node.y);
    }
  }
  return kept;
}