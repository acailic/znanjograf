// site/js/ui/section-tabs.js - the map, the plate and the dashboard are three views of one
// section, so each of them carries the same three-segment bar under its title. A click is a
// real navigation to another address; the segment that is open says so with aria-current.
// The bar carries the parameters that mean the same thing on all three views (the topic, the
// grade, the area, the unit, the kind); the script follows by itself through hrefTo.

import { esc, hrefTo, parseHash, t } from "../common.js";

const VIEWS = [
  ["map", "mapa/", "nav.map"],
  ["karta", "karta/", "nav.karta"],
  ["dashboard", "graf/", "nav.dashboard"],
];
// Not carried: grane means "hard edges only" on the map but filters the drawing on the
// dashboard; q, sve, dubina, rezultat and demo belong to one page each.
const CARRIED = ["topic", "grade", "area", "unit", "kind"];

/** The parameters the other views understand, in the order formatHash writes them. */
export function carriedParams(params = {}) {
  const kept = {};
  for (const name of CARRIED) {
    if (typeof params === "object" && params !== null && params[name] !== undefined) kept[name] = params[name];
  }
  return kept;
}

/** The bar itself: three links, the open view marked for sight and for screen readers. */
export function sectionTabsMarkup(active, params = {}) {
  const carried = carriedParams(params);
  const links = VIEWS.map(([id, path, key]) => {
    const on = id === active;
    return `<a class="zg-views-opt${on ? " zg-views-opt--on" : ""}" href="${esc(hrefTo(path, carried))}" data-zg-view="${id}"${on ? ' aria-current="page"' : ""}>${esc(t(key))}</a>`;
  });
  return `<nav class="zg-views" data-zg-views aria-label="${esc(t("nav.views"))}">${links.join("")}</nav>`;
}

/**
 * Rewrites the links of a bar already in the page after the fragment changed in place
 * (replaceHash fires no hashchange). Attribute by attribute, so the focus that may sit on a
 * segment stays there.
 */
export function syncSectionTabs(root, active) {
  if (!root || typeof root.querySelectorAll !== "function") return;
  const carried = carriedParams(parseHash(typeof location !== "undefined" ? location.hash : ""));
  for (const link of root.querySelectorAll("[data-zg-view]")) {
    const id = link.dataset?.zgView;
    const view = VIEWS.find(([name]) => name === id);
    if (!view) continue;
    link.setAttribute("href", hrefTo(view[1], carried));
    const on = id === active;
    link.classList.toggle("zg-views-opt--on", on);
    if (on) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}