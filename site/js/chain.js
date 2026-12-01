// site/js/chain.js - the repair path as stations for the chain view: a hole is a weak topic,
// a shaky one is marked shaky, and a change of grade opens a new band. Pure, no DOM, no imports.
//
// A station is { id, name, grade, status, root, hole, shaky, band }. The topics come from the
// index ({ id, name, grade }), the roots from the summary ({ id }), and the order from the
// summary path ({ id, status }); anything missing or foreign is tolerated, not repaired.

const list = (value) => (Array.isArray(value) ? value : []);
const text = (value) => (typeof value === "string" && value !== "" ? value : null);
const gradeOf = (value) => (Number.isInteger(value) ? value : null);

/**
 * The repair path as stations, in the order the summary walks it.
 * A station without a string id is skipped, and a repeated id keeps its first place.
 * The grade band flips whenever a station's grade differs from the last graded station;
 * the first graded station opens the first band too.
 */
export function chainModel(summary, index) {
  const topics = new Map();
  for (const topic of list(index?.topics)) {
    const id = text(topic?.id);
    if (id === null || topics.has(id)) continue;
    topics.set(id, topic);
  }

  const roots = new Set();
  for (const root of list(summary?.roots)) {
    const id = text(root?.id);
    if (id !== null) roots.add(id);
  }

  const stations = [];
  const seen = new Set();
  let lastGrade = null;
  for (const step of list(summary?.path)) {
    const id = text(step?.id);
    if (id === null || seen.has(id)) continue;
    seen.add(id);

    const topic = topics.get(id);
    const name = text(topic?.name) ?? id;
    const grade = gradeOf(topic?.grade);
    const status = text(step?.status) ?? "";
    const band = grade !== null && grade !== lastGrade;
    if (grade !== null) lastGrade = grade;

    stations.push({
      id,
      name,
      grade,
      status,
      root: roots.has(id),
      hole: status === "weak",
      shaky: status === "shaky",
      band,
    });
  }
  return { stations };
}