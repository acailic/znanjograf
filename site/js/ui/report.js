// site/js/ui/report.js - the link from a question to the GitHub issue form for a bad task:
// the href pre-fills the template and the title, the link markup carries the Serbian label.
import { esc, t } from "../common.js";

const TEMPLATE = "pogresan-zadatak.yml";

/** The project's form for a new issue; every link to an issue starts here. */
export const ISSUES_NEW = "https://github.com/acailic/znanjograf/issues/new";

export function reportHref(id) {
  return `${ISSUES_NEW}?template=${TEMPLATE}&title=${encodeURIComponent(`[zadatak] ${id}`)}`;
}

export function reportLink(id) {
  if (typeof id !== "string" || id.length === 0) return "";
  return `<a class="zg-report" href="${esc(reportHref(id))}" target="_blank" rel="noopener noreferrer" aria-label="${esc(t("question.report.label", { id }))}">${esc(t("question.report"))}</a>`;
}