// site/js/ui/mastery.js - what the stored verdicts say about topics, drawn as chips and dots:
// the legend of the five statuses, the per-grade progress row and the dot before a topic name.

import { esc, hrefTo, t } from "../common.js";
import { masteryCounts } from "../learn.js";
import { loadMastery } from "../storage.js";

const STATUS_KEYS = { mastered: "status.mastered", shaky: "status.shaky", weak: "status.weak", inferred: "status.inferred", untested: "status.untested" };
const PROGRESS_KEYS = { mastered: "map.progress.mastered", shaky: "map.progress.shaky", weak: "map.progress.weak", untested: "map.progress.untested" };

/** The stored verdicts as the graph takes them: topic id -> status. */
export function verdictsOf() {
  const out = {};
  for (const [id, record] of Object.entries(loadMastery())) {
    if (record && STATUS_KEYS[record.status]) out[id] = record.status;
  }
  return out;
}

export function legendMarkup() {
  const chips = Object.entries(STATUS_KEYS).map(([status, key]) => `<span class="zg-legend-item"><span class="zg-swatch zg-swatch--${status}" aria-hidden="true"></span>${esc(t(key))}</span>`);
  return `<div class="zg-legend" role="group" aria-label="${esc(t("map.legend.title"))}">
  <span class="zg-label">${esc(t("map.legend.title"))}</span>${chips.join("")}
  <span class="zg-hint">${esc(t("map.legend.hint"))}</span>
</div>`;
}

/** The verdicts over the topics of one grade as chips; inferred counts as untested. */
export function progressMarkup(topics, mastery, grade) {
  const counts = { mastered: 0, shaky: 0, weak: 0, untested: 0 };
  for (const topic of topics) {
    const status = mastery[topic.id];
    if (status === "mastered" || status === "shaky" || status === "weak") counts[status] += 1;
    else counts.untested += 1;
  }
  const chips = Object.keys(PROGRESS_KEYS).map((status) => `<span class="zg-legend-item"><span class="zg-swatch zg-swatch--${status}" aria-hidden="true"></span>${esc(t(PROGRESS_KEYS[status], { n: counts[status] }))}</span>`);
  const judged = counts.mastered + counts.shaky + counts.weak;
  return `<div class="zg-legend zg-legend-progress" role="group" aria-label="${esc(t("map.progress.title"))}">
  <span class="zg-label">${esc(t("map.progress.title"))}</span>${chips.join("")}
  ${judged === 0 ? `<a class="zg-hint" href="${esc(hrefTo("dijagnostika/", { grade }))}">${esc(t("map.progress.hint"))}</a>` : ""}
</div>`;
}

/** The mastery counts as one stacked bar with a segment per status; "" when there are no topics. */
export function barMarkup(counts) {
  if (!counts || counts.total === 0) return "";
  const share = (n) => `${Math.round((n / counts.total) * 1000) / 10}%`;
  const segment = (status) => counts[status] === 0 ? "" : `<span class="zg-unit-bar-seg zg-unit-bar-seg--${status}" style="width:${share(counts[status])}"></span>`;
  return `<div class="zg-unit-bar" aria-hidden="true">${segment("mastered")}${segment("shaky")}${segment("weak")}${segment("untested")}</div>`;
}

/** The verdicts over a unit's topics as one bar with a chip per status; "" for a unit without topics. */
export function unitBarMarkup(topics, mastery) {
  const counts = masteryCounts(topics, mastery);
  if (counts.total === 0) return "";
  const chips = Object.keys(PROGRESS_KEYS).map((status) => `<span class="zg-legend-item"><span class="zg-swatch zg-swatch--${status}" aria-hidden="true"></span>${esc(t(PROGRESS_KEYS[status], { n: counts[status] }))}</span>`).join("");
  return `<div class="zg-unit-progress">
  ${barMarkup(counts)}
  <p class="zg-unit-counts">${chips}</p>
</div>`;
}

/** The status dot before a topic name, with its status for assistive technology; "" without a verdict. */
export function dotMarkup(topic, mastery) {
  const status = mastery[topic?.id];
  if (!status || !STATUS_KEYS[status]) return "";
  return `<span class="zg-dot zg-dot--${status}" aria-hidden="true"></span><span class="zg-visually-hidden">(${esc(t(STATUS_KEYS[status]))})</span> `;
}
