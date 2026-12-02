// site/js/pages/dashboard.js - /graf/: one working surface over the whole graph. The filters
// live in the fragment (razred, oblast, jedinica, vrsta, grane), the canvas draws the matching
// topics or falls back to a list above sixty, and the rails read the index through insight.js.
// One request opens the page; no grade bundle is fetched.

import { esc, go, hrefTo, initCommon, parseHash, renderError, t } from "../common.js";
import { currentScript, loadIndex } from "../data.js";
import { masteryCounts } from "../learn.js";
import { KEYS } from "../storage.js";
import { legendMarkup, verdictsOf } from "../ui/mastery.js";
import { layout } from "../layout.js";
import { toSvg } from "../graph-view.js";
import { heroGraph } from "../hero.js";
import { badge, metric } from "../ui/badge.js";
import { reveal } from "../ui/motion.js";
import { sectionTabsMarkup, syncSectionTabs } from "../ui/section-tabs.js";
import {
  areaMatrix, coverageOf, edgesAmong, exitsOf, filterTopics, keyTopics, kindMix, longestLeaps, rootsOf, shapeOf,
} from "../insight.js";

const CAP = 60;
const KINDS = ["concept", "procedure", "reasoning", "problem"];
const KIND_KEYS = { concept: "dash.kind.concept", procedure: "dash.kind.procedure", reasoning: "dash.kind.reasoning", problem: "dash.kind.problem" };
const kindLabel = (kind) => (KIND_KEYS[kind] ? t(KIND_KEYS[kind]) : String(kind ?? ""));

let index = null;
let selected = null;
let byId = new Map();

const sr = (value) => String(value).replace(".", ",");
const gradeLabel = (grade) => (Number.isInteger(grade) ? t("common.grade.n", { n: grade }) : "");

function gradesOf(data) {
  const grades = Array.isArray(data?.grades) ? data.grades.filter((grade) => Number.isInteger(grade)) : [];
  return [...new Set(grades)].sort((a, b) => a - b);
}

function unitsOf(data, grade) {
  const units = new Set();
  for (const topic of Array.isArray(data?.topics) ? data.topics : []) {
    if (Number.isInteger(grade) && topic?.grade !== grade) continue;
    if (typeof topic?.unit === "string" && topic.unit) units.add(topic.unit);
  }
  return [...units].sort((a, b) => a.localeCompare(b, "sr"));
}

function selectField(name, label, options) {
  const id = `zg-dash-${name}`;
  return `<div class="zg-field">
    <label for="${id}">${esc(label)}</label>
    <select class="zg-select" id="${id}" name="${name}">
      <option value="">${esc(t("dash.any"))}</option>
      ${options.map(([value, text]) => `<option value="${esc(value)}">${esc(text)}</option>`).join("")}
    </select>
  </div>`;
}

function filtersOf(params) {
  return {
    grade: Number.isInteger(params.grade) ? params.grade : null,
    area: typeof params.area === "string" ? params.area : "",
    unit: typeof params.unit === "string" ? params.unit : "",
    kind: typeof params.kind === "string" ? params.kind : "",
    hard: params.soft === false,
    anyStrength: params.soft !== false,
  };
}

function markup() {
  const areas = Array.isArray(index.areas) ? index.areas.filter((area) => typeof area === "string") : [];
  const units = unitsOf(index, null);
  return `<div class="zg-wrap">
  <h1 class="zg-title" data-zg-focus>${esc(t("dash.title"))}</h1>
  <p class="zg-lead">${esc(t("dash.lead"))}</p>
  ${sectionTabsMarkup("dashboard", parseHash(location.hash))}
  <form class="zg-dash-filters" data-zg-filters aria-label="${esc(t("dash.filters"))}">
    ${selectField("grade", t("dash.grade"), gradesOf(index).map((grade) => [String(grade), gradeLabel(grade)]))}
    ${selectField("area", t("dash.area"), areas.map((area) => [area, t(`area.${area}`)]))}
    ${selectField("unit", t("dash.unit"), units.map((unit) => [unit, unit]))}
    ${selectField("kind", t("dash.kind"), KINDS.map((kind) => [kind, kindLabel(kind)]))}
    <div class="zg-field">
      <label for="zg-dash-strength">${esc(t("dash.strength"))}</label>
      <select class="zg-select" id="zg-dash-strength" name="strength">
        <option value="">${esc(t("dash.any"))}</option>
        <option value="cvrste">${esc(t("dash.strength.hard"))}</option>
        <option value="sve">${esc(t("dash.strength.soft"))}</option>
      </select>
    </div>
    <p class="zg-actions"><button type="button" class="zg-btn zg-btn-quiet" data-zg-clear>${esc(t("dash.clear"))}</button></p>
  </form>
  <div class="zg-dash-grid">
    <section class="zg-dash-main" data-zg-reveal aria-labelledby="zg-dash-canvas-title">
      <h2 class="zg-subtitle" id="zg-dash-canvas-title">${esc(t("dash.canvas.title"))}</h2>
      <p class="zg-hint">${esc(t("dash.canvas.hint"))}</p>
      <p class="zg-hint" data-zg-canvas-note role="status"></p>
      <div class="zg-plate zg-graph-plate">
        <p class="zg-plate-cap"><span>${esc(t("dash.canvas.caption"))}</span></p>
        <div class="zg-graph-box zg-dash-canvas" data-zg-canvas role="region" aria-label="${esc(t("dash.canvas.title"))}" tabindex="0"></div>
      </div>
      ${legendMarkup()}
      <div data-zg-detail></div>
    </section>
    <aside class="zg-dash-rail" aria-label="${esc(t("dash.title"))}">
      <section data-zg-reveal>
        <h2 class="zg-subtitle">${esc(t("dash.key.title"))}</h2>
        <p class="zg-hint">${esc(t("dash.key.text"))}</p>
        <ol class="zg-dash-ranked" data-zg-key></ol>
      </section>
      <section data-zg-reveal>
        <h2 class="zg-subtitle">${esc(t("dash.leap.title"))}</h2>
        <p class="zg-hint">${esc(t("dash.leap.text"))}</p>
        <ol class="zg-dash-ranked" data-zg-leaps></ol>
      </section>
      <section data-zg-reveal>
        <h2 class="zg-subtitle">${esc(t("dash.roots.title"))}</h2>
        <p class="zg-hint" data-zg-roots></p>
      </section>
      <section data-zg-reveal>
        <h2 class="zg-subtitle">${esc(t("dash.exits.title"))}</h2>
        <div class="zg-dash-links" data-zg-exits></div>
      </section>
      <section data-zg-reveal>
        <h2 class="zg-subtitle">${esc(t("dash.mastery.title"))}</h2>
        <p data-zg-mastery></p>
      </section>
    </aside>
  </div>
  <section data-zg-reveal aria-labelledby="zg-dash-matrix-title">
    <h2 class="zg-subtitle" id="zg-dash-matrix-title">${esc(t("dash.matrix.title"))}</h2>
    <div class="zg-dash-table-wrap" data-zg-matrix></div>
  </section>
  <section data-zg-reveal aria-labelledby="zg-dash-kinds-title">
    <h2 class="zg-subtitle" id="zg-dash-kinds-title">${esc(t("dash.kind.title"))}</h2>
    <div class="zg-dash-table-wrap" data-zg-kinds></div>
  </section>
  <section data-zg-reveal aria-labelledby="zg-dash-shape-title">
    <h2 class="zg-subtitle" id="zg-dash-shape-title">${esc(t("dash.shape.title"))}</h2>
    <div class="zg-metrics" data-zg-shape></div>
  </section>
  <section data-zg-reveal aria-labelledby="zg-dash-coverage-title">
    <h2 class="zg-subtitle" id="zg-dash-coverage-title">${esc(t("dash.coverage.title"))}</h2>
    <p class="zg-hint">${esc(t("dash.coverage.text"))}</p>
    <div class="zg-dash-table-wrap" data-zg-coverage></div>
  </section>
</div>`;
}
/** Every drawn topic becomes its own button for the keyboard; the title carries its name. */
function selectable(box) {
  for (const node of box.querySelectorAll(".zg-node")) {
    node.setAttribute("tabindex", "0");
    node.setAttribute("role", "button");
    const label = node.querySelector("title")?.textContent;
    if (label) node.setAttribute("aria-label", label);
  }
}

function noteOf(root, text) {
  const note = root.querySelector("[data-zg-canvas-note]");
  if (note) note.textContent = text;
}

function draw(root, params) {
  const box = root.querySelector("[data-zg-canvas]");
  if (!box) return;
  const filters = filtersOf(params);
  const filtered = filterTopics(index, filters);
  const verdicts = verdictsOf();
  const isDefault = filters.grade === null && !filters.area && !filters.unit && !filters.kind && !filters.hard;
  noteOf(root, "");
  if (isDefault) {
    const slice = heroGraph(index, { limit: 40 });
    box.innerHTML = toSvg(slice.board, verdicts);
    selectable(box);
    return;
  }
  if (filtered.length === 0) {
    box.innerHTML = `<p class="zg-hint">${esc(t("dash.canvas.empty"))}</p>`;
    return;
  }
  if (filtered.length > CAP) {
    noteOf(root, t("dash.canvas.list", { n: filtered.length }));
    box.innerHTML = `<ul class="zg-dash-list">${filtered.map((topic) => `<li><a href="${esc(hrefTo("mapa/", { topic: topic.id }))}">${esc(topic.name)}</a> <span class="zg-hint">${esc(gradeLabel(topic.grade))}</span></li>`).join("")}</ul>`;
    return;
  }
  const nodes = filtered.map((topic) => ({ id: topic.id, grade: topic.grade, name: topic.name }));
  const edges = edgesAmong(index, filtered, { hard: filters.hard });
  box.innerHTML = toSvg(layout({ nodes, edges, focus: selected ?? undefined }), verdicts);
  selectable(box);
}

function linkTo(id) {
  const topic = byId.get(id);
  return `<a href="${esc(hrefTo("mapa/", { topic: id }))}">${esc(topic?.name ?? id)}</a>`;
}

function renderDetail(root) {
  const box = root.querySelector("[data-zg-detail]");
  const topic = selected === null ? null : byId.get(selected);
  if (!box) return;
  if (!topic) {
    box.innerHTML = "";
    return;
  }
  const edges = Array.isArray(index.edges) ? index.edges : [];
  const reasons = index.edgeReasons && typeof index.edgeReasons === "object" ? index.edgeReasons : {};
  const line = (edge, otherId) => {
    const strength = edge[2] === "soft" ? badge(t("strength.soft")) : badge(t("strength.hard"), { tone: "accent" });
    const reason = reasons[`${edge[0]}>${edge[1]}`];
    return `<li>${strength} ${linkTo(otherId)}${reason ? ` <span class="zg-hint">${esc(reason)}</span>` : ""}</li>`;
  };
  const prereqs = edges.filter((edge) => Array.isArray(edge) && edge[0] === topic.id).map((edge) => line(edge, edge[1]));
  const dependents = edges.filter((edge) => Array.isArray(edge) && edge[1] === topic.id).map((edge) => line(edge, edge[0]));
  const none = `<p class="zg-hint">${esc(t("dash.detail.none"))}</p>`;
  const kind = KIND_KEYS[topic.kind] ? badge(kindLabel(topic.kind)) : "";
  box.innerHTML = `<article class="zg-card zg-dash-detail-card">
    <h3 class="zg-subtitle">${esc(topic.name)}</h3>
    <p class="zg-dash-meta">${badge(gradeLabel(topic.grade), { tone: "accent" })} ${badge(topic.unit)} ${kind}</p>
    <h4 class="zg-label">${esc(t("dash.detail.prereqs"))}</h4>
    ${prereqs.length > 0 ? `<ul class="zg-dash-links">${prereqs.join("")}</ul>` : none}
    <h4 class="zg-label">${esc(t("dash.detail.dependents"))}</h4>
    ${dependents.length > 0 ? `<ul class="zg-dash-links">${dependents.join("")}</ul>` : none}
    <p><a class="zg-btn zg-btn-secondary" href="${esc(hrefTo("mapa/", { topic: topic.id }))}">${esc(t("dash.detail.open"))}</a></p>
  </article>`;
}

function fillRails(root) {
  root.querySelector("[data-zg-key]").innerHTML = keyTopics(index, { limit: 8 }).map((entry) => {
    return `<li><a href="${esc(hrefTo("mapa/", { topic: entry.id }))}">${esc(entry.name)}</a> <span class="zg-pill zg-pill--accent">${esc(t("dash.key.count", { n: entry.count }))}</span></li>`;
  }).join("");

  root.querySelector("[data-zg-leaps]").innerHTML = longestLeaps(index, { limit: 8 }).map((leap) => {
    const line = t("dash.leap.line", {
      topic: leap.topic.name,
      grade: gradeLabel(leap.topic.grade),
      requires: leap.requires.name,
      rgrade: gradeLabel(leap.requires.grade),
    });
    return `<li><a href="${esc(hrefTo("mapa/", { topic: leap.topic.id }))}">${esc(line)}</a> ${badge(leap.strength === "hard" ? t("strength.hard") : t("strength.soft"))}</li>`;
  }).join("");

  const roots = rootsOf(index);
  root.querySelector("[data-zg-roots]").innerHTML = `${esc(t("dash.roots.summary", { n: roots.length }))}
    <span class="zg-dash-links">${roots.slice(0, 8).map((entry) => linkTo(entry.id)).join(", ")}</span>`;

  root.querySelector("[data-zg-exits]").innerHTML = exitsOf(index).map((entry) => {
    const names = entry.topics.slice(0, 4).map((topic) => linkTo(topic.id)).join(", ");
    return `<p><strong>${esc(t("dash.exits.line", { grade: entry.grade }))}</strong> ${names || `<span class="zg-hint">${esc(t("dash.detail.none"))}</span>`}</p>`;
  }).join("");

  const verdicts = verdictsOf();
  const mastery = root.querySelector("[data-zg-mastery]");
  if (Object.keys(verdicts).length === 0) {
    mastery.className = "zg-hint";
    mastery.textContent = t("dash.mastery.none");
  } else {
    const counts = masteryCounts(Array.isArray(index.topics) ? index.topics : [], verdicts);
    mastery.className = "";
    mastery.textContent = t("dash.mastery.line", { mastered: counts.mastered, shaky: counts.shaky, weak: counts.weak, untested: counts.untested });
  }
}
function table(head, rows) {
  return `<table class="zg-dash-table"><thead><tr>${head.map((cell) => `<th scope="col">${esc(cell)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>`;
}

function fillTables(root) {
  const matrix = areaMatrix(index);
  const counts = Object.values(matrix.counts).flatMap((row) => Object.values(row));
  const max = Math.max(1, ...counts);
  const matrixRows = matrix.grades.map((grade) => {
    const cells = matrix.areas.map((area) => {
      const n = matrix.counts[grade][area];
      return `<td class="zg-heat" style="--zg-heat:${(n / max).toFixed(3)}">${n}</td>`;
    }).join("");
    return `<tr><th scope="row">${esc(gradeLabel(grade))}</th>${cells}</tr>`;
  }).join("");
  root.querySelector("[data-zg-matrix]").innerHTML = table([t("dash.table.grade"), ...matrix.areas.map((area) => t(`area.${area}`))], matrixRows);

  const mix = kindMix(index);
  const kindRows = mix.grades.map((grade) => {
    const cells = mix.kinds.map((kind) => `<td>${mix.counts[grade][kind]}</td>`).join("");
    return `<tr><th scope="row">${esc(gradeLabel(grade))}</th>${cells}</tr>`;
  }).join("");
  root.querySelector("[data-zg-kinds]").innerHTML = table([t("dash.table.grade"), ...mix.kinds.map((kind) => kindLabel(kind))], kindRows);

  const shape = shapeOf(index);
  const widestLabel = Number.isInteger(shape.widest.grade) ? `${t("dash.shape.widest")} (${gradeLabel(shape.widest.grade)})` : t("dash.shape.widest");
  root.querySelector("[data-zg-shape]").innerHTML = [
    metric(shape.depth, t("dash.shape.depth")),
    metric(`${shape.hard} / ${shape.edges}`, t("dash.shape.hard")),
    metric(shape.widest.count, widestLabel),
    metric(shape.units, t("dash.shape.units")),
    metric(sr(shape.mean), t("dash.shape.mean")),
  ].join("");

  const rows = coverageOf(index).map((row) => {
    return `<tr><th scope="row">${esc(gradeLabel(row.grade))}</th><td>${row.topics}</td><td>${row.questions}</td><td>${esc(sr(row.perTopic))}</td></tr>`;
  }).join("");
  root.querySelector("[data-zg-coverage]").innerHTML = table(
    [t("dash.table.grade"), t("dash.table.topics"), t("dash.table.questions"), t("dash.table.perTopic")],
    rows,
  );
}

function syncForm(root, params) {
  const form = root.querySelector("[data-zg-filters]");
  if (!form) return;
  const filters = filtersOf(params);
  const units = unitsOf(index, filters.grade);
  const unitSelect = form.elements.namedItem("unit");
  if (unitSelect) {
    unitSelect.innerHTML = `<option value="">${esc(t("dash.any"))}</option>${units.map((unit) => `<option value="${esc(unit)}">${esc(unit)}</option>`).join("")}`;
  }
  const set = (name, value) => {
    const field = form.elements.namedItem(name);
    if (field) field.value = value;
  };
  set("grade", filters.grade === null ? "" : String(filters.grade));
  set("area", filters.area);
  set("unit", units.includes(filters.unit) ? filters.unit : "");
  set("kind", filters.kind);
  set("strength", filters.hard ? "cvrste" : params.soft === true ? "sve" : "");
}

function readForm(form) {
  const value = (name) => form.elements.namedItem(name)?.value ?? "";
  const params = {};
  if (value("grade")) params.grade = Number(value("grade"));
  if (value("area")) params.area = value("area");
  if (value("unit")) params.unit = value("unit");
  if (value("kind")) params.kind = value("kind");
  if (value("strength") === "cvrste") params.soft = false;
  if (value("strength") === "sve") params.soft = true;
  return params;
}

function render(root, params) {
  // A topic carried in from the map or the plate becomes the focus of the drawing.
  const wanted = typeof params.topic === "string" ? params.topic : null;
  if (wanted && byId.has(wanted)) selected = wanted;
  if (selected !== null && !byId.has(selected)) selected = null;
  syncForm(root, params);
  draw(root, params);
  renderDetail(root);
  fillRails(root);
  fillTables(root);
  syncSectionTabs(root, "dashboard");
}

async function main() {
  const context = initCommon();
  if (!context) return;
  const root = document.getElementById("zg-main") || document.body;
  let loaded;
  try {
    loaded = await loadIndex(context.script || currentScript());
  } catch (error) {
    renderError(root, error);
    return;
  }
  index = loaded;
  byId = new Map((Array.isArray(index.topics) ? index.topics : []).map((topic) => [topic.id, topic]));
  root.innerHTML = markup();
  const form = root.querySelector("[data-zg-filters]");
  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("change", () => go(readForm(form)));
  root.querySelector("[data-zg-clear]").addEventListener("click", () => go({}));
  const box = root.querySelector("[data-zg-canvas]");
  const pick = (target) => target?.closest?.(".zg-node")?.dataset?.id ?? null;
  box.addEventListener("click", (event) => {
    const id = pick(event.target);
    if (id) {
      selected = id;
      renderDetail(root);
    }
  });
  box.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const id = pick(event.target);
    if (id) {
      event.preventDefault();
      selected = id;
      renderDetail(root);
    }
  });
  window.addEventListener("hashchange", () => render(root, parseHash(location.hash)));
  window.addEventListener("storage", (event) => {
    if (event.key === null || event.key === KEYS.mastery) render(root, parseHash(location.hash));
  });
  render(root, parseHash(location.hash));
  reveal(root);
}

main();