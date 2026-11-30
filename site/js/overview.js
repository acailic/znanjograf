// site/js/overview.js - the model behind the grade overview page (site/razred/):
//
//   overviewOf(index, gradeData, grade) -> { grade, units, counts }
//
// The topics of one grade grouped by unit, in the order of index.units and then in the order
// of index.topics; a unit the index does not list follows the listed ones. Each topic carries
// what the overview shows: id, name and area from the index, the summary from the grade
// bundle's topic record and the number of questions the bundle holds for it. A grade with no
// topics gives units: [] and zero counts. Nothing here touches the DOM or the network, and
// no argument is mutated.

import { topicOfQuestion } from "./data.js";

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const textOrEmpty = (value) => (typeof value === "string" ? value : "");

export function overviewOf(index, gradeData, grade) {
  const topics = (Array.isArray(index?.topics) ? index.topics : []).filter((topic) => isRecord(topic) && topic.grade === grade);
  const records = isRecord(gradeData?.topics) ? gradeData.topics : {};
  const questions = isRecord(gradeData?.questions) ? gradeData.questions : {};
  const perTopic = new Map();
  for (const id of Object.keys(questions)) {
    const topic = topicOfQuestion(id);
    perTopic.set(topic, (perTopic.get(topic) || 0) + 1);
  }
  const listed = Array.isArray(index?.units?.[String(grade)]) ? index.units[String(grade)] : [];
  const groups = new Map();
  for (const unit of listed) groups.set(String(unit), []);
  for (const topic of topics) {
    const unit = textOrEmpty(topic.unit);
    if (!groups.has(unit)) groups.set(unit, []);
    const record = isRecord(records[topic.id]) ? records[topic.id] : {};
    groups.get(unit).push({
      id: String(topic.id),
      name: textOrEmpty(topic.name) || String(topic.id),
      area: typeof topic.area === "string" ? topic.area : "",
      summary: textOrEmpty(record.summary),
      questions: perTopic.get(topic.id) || 0,
    });
  }
  const edges = (Array.isArray(index?.edges) ? index.edges : []).filter((edge) => Array.isArray(edge) && topics.some((topic) => topic.id === edge[0]));
  return {
    grade,
    units: [...groups].filter(([, list]) => list.length > 0).map(([name, list]) => ({ name, topics: list })),
    counts: { topics: topics.length, questions: Object.keys(questions).length, edges: edges.length },
  };
}
