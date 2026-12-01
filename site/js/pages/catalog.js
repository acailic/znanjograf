import { esc, hrefTo, initCommon, parseHash, replaceHash, t } from "../common.js";
import { loadIndex } from "../data.js";
import { loadMastery } from "../storage.js";
import { dotMarkup } from "../ui/mastery.js";
import { groupCatalog } from "../catalog.js";

function render(root, index, query, grade) {
  const groups = groupCatalog(index, { query, grade });
  const mastery = Object.fromEntries(Object.entries(loadMastery()).map(([id, record]) => [id, record?.status]));
  const gradeOptions = (index.grades ?? []).map((n) => `<option value="${n}"${n === grade ? " selected" : ""}>${esc(t("common.grade.n", { n }))}</option>`).join("");
  const content = groups.map((group) => `<section class="zg-catalog-grade" aria-labelledby="zg-catalog-grade-${group.grade}">
    <h2 id="zg-catalog-grade-${group.grade}">${esc(t("common.grade.n", { n: group.grade }))}</h2>
    <p class="zg-hint">${esc(t("catalog.grade.counts", { topics: group.topicCount, questions: group.questionCount }))}</p>
    ${group.units.map((unit) => `<section class="zg-catalog-unit" aria-labelledby="zg-catalog-unit-${group.grade}-${unit.topics[0]?.id}"><h3 id="zg-catalog-unit-${group.grade}-${unit.topics[0]?.id}">${esc(unit.name)}</h3><ul>${unit.topics.map((topic) => `<li><span>${dotMarkup(topic, mastery)}<a href="${esc(hrefTo("mapa/", { topic: topic.id }))}">${esc(topic.name)}</a></span><span class="zg-catalog-links"><a href="${esc(hrefTo("dijagnostika/", { topic: topic.id }))}">${esc(t("catalog.diagnose"))}</a><a href="${esc(hrefTo("razred/", { grade: group.grade }))}">${esc(t("catalog.grade"))}</a></span></li>`).join("")}</ul></section>`).join("")}
  </section>`).join("");
  root.innerHTML = `<div class="zg-wrap"><header class="zg-hero"><h1 class="zg-title" data-zg-focus>${esc(t("catalog.title"))}</h1><p class="zg-lead">${esc(t("catalog.lead"))}</p></header>
  <section class="zg-section" aria-label="${esc(t("catalog.filters"))}"><div class="zg-catalog-filters"><div class="zg-field"><label for="zg-catalog-search">${esc(t("catalog.search.label"))}</label><input class="zg-input" id="zg-catalog-search" type="search" value="${esc(query)}" placeholder="${esc(t("catalog.search.placeholder"))}"></div><div class="zg-field"><label for="zg-catalog-grade">${esc(t("catalog.grade.label"))}</label><select class="zg-select" id="zg-catalog-grade"><option value="">${esc(t("catalog.grade.any"))}</option>${gradeOptions}</select></div></div>
  <p class="zg-hint" role="status" aria-live="polite">${esc(t("catalog.found", { n: groups.reduce((n, group) => n + group.topicCount, 0) }))}</p>${content || `<p class="zg-note">${esc(t("catalog.empty"))}</p>`}</section></div>`;
  const search = root.querySelector("#zg-catalog-search");
  const gradeSelect = root.querySelector("#zg-catalog-grade");
  search.addEventListener("input", () => {
    query = search.value;
    replaceHash({ ...(grade === null ? {} : { grade }), ...(query ? { query } : {}) });
    render(root, index, query, grade);
    const next = root.querySelector("#zg-catalog-search");
    next.focus(); next.setSelectionRange(query.length, query.length);
  });
  gradeSelect.addEventListener("change", () => {
    grade = gradeSelect.value ? Number(gradeSelect.value) : null;
    replaceHash({ ...(grade === null ? {} : { grade }), ...(query ? { query } : {}) });
    render(root, index, query, grade);
    root.querySelector("#zg-catalog-grade")?.focus();
  });
}

async function main() {
  const context = initCommon();
  if (!context) return;
  const root = document.getElementById("zg-main") || document.body;
  try {
    const index = await loadIndex(context.script);
    const hash = parseHash(location.hash);
    const grade = (index.grades ?? []).includes(hash.grade) ? hash.grade : null;
    render(root, index, hash.query ?? "", grade);
  } catch {
    root.innerHTML = `<div class="zg-wrap"><h1 class="zg-title" data-zg-focus>${esc(t("common.error.title"))}</h1><p role="alert">${esc(t("common.error.data"))}</p></div>`;
  }
}
main();
