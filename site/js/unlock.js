// site/js/unlock.js - what mastering a topic opens: readiness over the graph index, pure.
// A topic is ready when every hard prerequisite is mastered; soft edges stay hints and
// never block. An inferred or weak prerequisite does not satisfy a hard edge. Accepts
// either the plain id -> status map (verdictsOf) or the stored records {status, at}.

const JUDGED = new Set(["mastered", "shaky", "weak"]);

const statusOf = (value) => (typeof value === "string" ? value : value && typeof value === "object" ? value.status : undefined);
const record = (mastery) => (mastery && typeof mastery === "object" ? mastery : {});

/** The ids whose every hard prerequisite is mastered, as a Set in learning order; roots are ready. */
export function readyIds(graph, mastery) {
  const byId = record(mastery);
  const ready = new Set();
  for (const id of graph.topicIds) {
    if (graph.prereqsOf(id).every((edge) => edge.strength !== "hard" || statusOf(byId[edge.id]) === "mastered")) ready.add(id);
  }
  return ready;
}

/** What the new verdicts opened: ready now, not ready before, and not itself judged this run. */
export function newlyUnlocked(graph, before, after) {
  const was = readyIds(graph, before);
  const byId = record(after);
  return [...readyIds(graph, after)].filter((id) => !was.has(id) && !JUDGED.has(statusOf(byId[id])));
}

/** The hard prerequisites of `id` that are not mastered yet, in file order: [{id, strength}]. */
export function lockedPrereqs(graph, mastery, id) {
  const byId = record(mastery);
  return graph.prereqsOf(id).filter((edge) => edge.strength === "hard" && statusOf(byId[edge.id]) !== "mastered");
}

/** Ready topics nobody has judged yet (untested or inferred), in learning order. */
export function readyToTry(graph, mastery) {
  const ready = readyIds(graph, mastery);
  const byId = record(mastery);
  return graph.topicIds.filter((id) => ready.has(id) && !JUDGED.has(statusOf(byId[id])));
}
