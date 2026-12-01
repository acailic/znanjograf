// site/js/ui/activity.js - the days a pupil studied drawn as a calendar of squares: the summary,
// the grid inside a scroller with month labels and a legend, and the per-month counts folded below.

import { esc, t } from "../common.js";
import { activityCalendar } from "../learn.js";

const MONTH_KEYS = ["home.cal.month.1", "home.cal.month.2", "home.cal.month.3", "home.cal.month.4", "home.cal.month.5", "home.cal.month.6", "home.cal.month.7", "home.cal.month.8", "home.cal.month.9", "home.cal.month.10", "home.cal.month.11", "home.cal.month.12"];
const DOW_KEYS = ["home.cal.dow.1", "home.cal.dow.2", "home.cal.dow.3", "home.cal.dow.4", "home.cal.dow.5", "home.cal.dow.6", "home.cal.dow.7"];

/** The days a pupil studied as a calendar of squares; an empty record gets a hint instead. */
export function calendarMarkup(activity, now) {
  const calendar = activityCalendar(activity, now);
  if (calendar.total === 0) return `<p class="zg-hint">${esc(t("home.cal.empty"))}</p>`;
  const weeks = calendar.weeks;
  const starts = new Map(calendar.labels.map((label) => [label.week, label.month]));
  const months = weeks.map((_, index) => {
    const month = starts.get(index);
    return month === undefined
      ? `<span class="zg-cal-month"></span>`
      : `<span class="zg-cal-month" style="grid-column:${index + 1}">${esc(t(MONTH_KEYS[month]))}</span>`;
  }).join("");
  const cells = weeks.flat().map((cell) => {
    if (!cell) return `<span class="zg-cal-day zg-cal-day--pad"></span>`;
    const on = cell.on ? " zg-cal-day--on" : "";
    const today = cell.today ? " zg-cal-day--today" : "";
    return `<span class="zg-cal-day${on}${today}" title="${esc(cell.key)}"></span>`;
  }).join("");
  const rows = calendar.monthly.map((entry) => `<tr><th scope="row">${esc(t(MONTH_KEYS[entry.month]))}</th><td>${entry.count}</td></tr>`).join("");
  return `<div class="zg-cal">
  <p class="zg-hint">${esc(t("home.cal.summary", { total: calendar.total }))}</p>
  <div class="zg-cal-scroll" tabindex="0" role="group" aria-label="${esc(t("home.cal.title"))}">
    <div class="zg-cal-inner">
      <div class="zg-cal-dows" aria-hidden="true">${DOW_KEYS.map((key) => `<span class="zg-cal-dow">${esc(t(key))}</span>`).join("")}</div>
      <div class="zg-cal-body">
        <div class="zg-cal-months" aria-hidden="true">${months}</div>
        <div class="zg-cal-grid" aria-hidden="true">${cells}</div>
      </div>
    </div>
  </div>
  <p class="zg-cal-legend"><span class="zg-cal-day" aria-hidden="true"></span> ${esc(t("home.cal.legend.off"))} <span class="zg-cal-day zg-cal-day--on" aria-hidden="true"></span> ${esc(t("home.cal.legend.on"))}</p>
  <details class="zg-cal-details"><summary>${esc(t("home.cal.details"))}</summary><table><thead><tr><th scope="col">${esc(t("home.cal.col.month"))}</th><th scope="col">${esc(t("home.cal.col.count"))}</th></tr></thead><tbody>${rows}</tbody></table></details>
</div>`;
}