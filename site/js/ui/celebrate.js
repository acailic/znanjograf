// site/js/ui/celebrate.js - the warm banner that counts what a diagnosis opened: a pill with
// the number of newly ready topics, a chip per topic leading to its place on the map, and one
// quiet link to try the first of them. Pure markup; mountUnlock is the only DOM step and the
// count animates only for a reader who allows motion (countUp is still-safe).

import { esc, hrefTo, t } from "../common.js";
import { countUp } from "./motion.js";

/** The banner for `ids` (newly ready topics) looked up in the data index; "" when none. */
export function unlockMarkup({ ids, index }) {
  const list = Array.isArray(ids) ? ids : [];
  if (list.length === 0) return "";
  const byId = new Map((index?.topics ?? []).map((topic) => [topic.id, topic]));
  const chips = list.map((id) => `<li><a class="zg-topiclink" href="${esc(hrefTo("mapa/", { topic: id }))}">${esc(byId.get(id)?.name ?? id)}</a></li>`).join("");
  const count = t("result.unlock.count", { n: list.length });
  return `<div class="zg-note zg-note-ok zg-unlock" role="status">
  <p class="zg-unlock-head"><strong>${esc(t("result.unlock.title"))}</strong><span class="zg-pill zg-pill--ok" data-zg-count aria-label="${esc(count)}">${list.length}</span></p>
  <p class="zg-unlock-lead">${esc(t("result.unlock.lead"))}</p>
  <ul class="zg-linklist">${chips}</ul>
  <p class="zg-unlock-try"><a class="zg-btn zg-btn-quiet" href="${esc(hrefTo("dijagnostika/", { topic: list[0] }))}">${esc(t("result.unlock.try"))}</a></p>
</div>`;
}

/** Draws the banner into `container` and counts the pill up to the number of opened topics. */
export function mountUnlock(container, { ids, index }) {
  if (!container) return;
  const markup = unlockMarkup({ ids, index });
  container.innerHTML = markup;
  if (markup) countUp(container.querySelector("[data-zg-count]"), ids.length);
}
