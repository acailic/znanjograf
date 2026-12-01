// site/js/plan.js - the model behind the seven-day plan (site/plan/):
//
//   weakTopics(mastery, topics, grade) -> [{ id, name, grade, status }]
//
// The topics of the grade and of every grade before it whose last verdict is weak or shaky,
// in the order of index.topics (the page then puts them in learning order). A topic the index
// does not know is left out: it has no name and no place on the map. Nothing here touches
// the DOM, the network or storage, and no argument is mutated.

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

export function weakTopics(mastery, topics, grade) {
  const verdicts = isRecord(mastery) ? mastery : {};
  const limit = Number.isInteger(grade) ? grade : Infinity;
  const out = [];
  for (const topic of Array.isArray(topics) ? topics : []) {
    const record = verdicts[topic?.id];
    if (!isRecord(record) || (record.status !== "weak" && record.status !== "shaky")) continue;
    if (!Number.isInteger(topic.grade) || topic.grade > limit) continue;
    out.push({ id: String(topic.id), name: String(topic.name ?? topic.id), grade: topic.grade, status: record.status });
  }
  return out;
}
