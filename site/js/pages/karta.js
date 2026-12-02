// site/js/pages/karta.js - the whole atlas on one plate: every topic and every edge, with a
// camera that zooms and pans. The model (plateOf) and the SVG (plateSvg) come from the landing
// hero; the camera helpers are the ones the map explorer uses, so gestures behave the same.

import { esc, hrefTo, initCommon, renderError, renderLoading, t } from "../common.js";
import { currentScript, loadIndex } from "../data.js";
import { clampCamera, fitCamera, panCamera, zoomAt } from "../explore.js";
import { plateOf } from "../hero.js";
import { labelLevel, visibleLabels } from "../plate-labels.js";
import { legendPlateMarkup, plateSvg } from "../ui/hero.js";

let main = null;
let plate = null;
let canvas = null;
let card = null;
let svg = null;
let camera = null;
const byId = new Map();
let grades = [];
const columnWidth = () => plate.width / Math.max(grades.length, 1);

const bounds = () => ({ width: plate.width, height: plate.height });

async function boot() {
  const context = initCommon();
  if (!context) return;
  main = document.getElementById("zg-main") || document.body;
  renderLoading(main);
  let index;
  try {
    index = await loadIndex(context.script || currentScript());
  } catch (error) {
    renderError(main, error);
    return;
  }
  plate = plateOf(index);
  for (const node of plate.nodes) byId.set(node.id, node);
  grades = [...new Set(plate.nodes.map((node) => node.grade))].sort((a, b) => a - b);
  main.innerHTML = `<div class="zg-wrap">
  <section class="zg-hero">
    <p class="zg-eyebrow">${esc(t("home.hero.eyebrow"))}</p>
    <h1 class="zg-title" data-zg-focus>${esc(t("karta.title"))}</h1>
    <p class="zg-lead">${esc(t("karta.lead"))}</p>
  </section>
  <section aria-labelledby="zg-karta-title">
    <h2 class="zg-visually-hidden" id="zg-karta-title">${esc(t("karta.title"))}</h2>
    <div class="zg-graph-tools">
      <button type="button" class="zg-btn zg-btn-quiet" data-zg-zoom="in" aria-label="${esc(t("map.explore.zoom.in"))}">+</button>
      <button type="button" class="zg-btn zg-btn-quiet" data-zg-zoom="out" aria-label="${esc(t("map.explore.zoom.out"))}">-</button>
      <button type="button" class="zg-btn zg-btn-quiet" data-zg-zoom="fit">${esc(t("map.explore.fit"))}</button>
    </div>
    <div class="zg-plate zg-graph-plate">
      <p class="zg-plate-cap"><span>${esc(t("home.hero.plateCaption"))}</span><span>${esc(t("home.hero.plateCounts", { topics: plate.nodes.length, edges: plate.edges.length }))}</span></p>
      <div class="zg-karta-canvas" data-zg-canvas role="region" aria-label="${esc(t("karta.label"))}" tabindex="0">
        <div class="zg-karta-axis" data-zg-axis aria-hidden="true">${grades.map((grade) => `<span hidden>${grade}</span>`).join("")}</div>
      </div>
      <div class="zg-graph-card" data-zg-card hidden></div>
    </div>
    <div class="zg-plate-legend" data-zg-legend></div>
    <details class="zg-karta-list">
      <summary>${esc(t("home.hero.list"))}</summary>
      <ul class="zg-hero-list">${plate.ids.map((id) => `<li><a href="${esc(hrefTo("mapa/", { topic: id }))}">${esc(t("home.hero.item", { name: byId.get(id)?.name ?? id, grade: t("common.grade.n", { n: byId.get(id)?.grade }) }))}</a></li>`).join("")}</ul>
    </details>
  </section>
</div>`;
  mount();
}

function mount() {
  canvas = main.querySelector("[data-zg-canvas]");
  card = main.querySelector("[data-zg-card]");
  svg = plateSvg(plate, t("karta.label"));
  canvas.append(svg);
  camera = fitCamera(plate.width, plate.height);
  const legend = main.querySelector("[data-zg-legend]");
  if (legend) legend.innerHTML = legendPlateMarkup(grades);
  const axis = [...main.querySelectorAll("[data-zg-axis] span")];
  const apply = () => {
    svg.setAttribute("viewBox", `${camera.x.toFixed(1)} ${camera.y.toFixed(1)} ${camera.w.toFixed(1)} ${camera.h.toFixed(1)}`);
    const matrix = svg.getScreenCTM?.();
    if (!matrix) return;
    // One custom property feeds both the label scale and the hit ring in the stylesheet.
    svg.style.setProperty("--zg-k", String(Math.round(matrix.a * 1000) / 1000));
    const scale = plate.width / camera.w;
    const level = labelLevel(scale);
    svg.classList.toggle("zg-plate-graph--nums", level !== "none");
    svg.classList.toggle("zg-plate-graph--names", level === "names");
    if (level !== "none") {
      const shown = visibleLabels(plate.nodes, { level, scale, camera });
      for (const node of svg.querySelectorAll(".zg-plate-node")) {
        node.classList.toggle("zg-plate-node--nolabel", !shown.has(node.dataset.id));
      }
    }
    const rect = canvas.getBoundingClientRect();
    axis.forEach((span, column) => {
      const left = matrix.a * (column * columnWidth() + columnWidth() / 2) + matrix.e - rect.left;
      span.hidden = left < -24 || left > rect.width + 24;
      if (!span.hidden) span.style.left = `${left.toFixed(1)}px`;
    });
  };
  window.addEventListener("resize", apply);
  apply();
  const center = () => ({ x: camera.x + camera.w / 2, y: camera.y + camera.h / 2 });
  const anchorAt = (event) => {
    const matrix = svg.getScreenCTM?.();
    if (!matrix) return center();
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return { x: point.x, y: point.y };
  };
  const zoomBy = (factor, anchor) => {
    camera = zoomAt(camera, factor, anchor, bounds());
    apply();
  };
  const fit = () => {
    camera = fitCamera(plate.width, plate.height);
    apply();
  };

  for (const button of main.querySelectorAll("[data-zg-zoom]")) {
    button.addEventListener("click", () => {
      const kind = button.dataset.zgZoom;
      if (kind === "fit") fit();
      else zoomBy(kind === "in" ? 1.25 : 0.8, center());
    });
  }

  const hideCard = () => {
    card.hidden = true;
  };
  const showCard = (id, x, y) => {
    const node = byId.get(id);
    if (!node) return;
    card.innerHTML = `<span class="zg-graph-card-name">${esc(node.name)}</span><span class="zg-hint">${esc(t("home.hero.card", { grade: t("common.grade.n", { n: node.grade }), unit: node.unit }))}</span>`;
    card.hidden = false;
    const pad = 12;
    card.style.left = `${Math.min(x + pad, window.innerWidth - card.offsetWidth - pad)}px`;
    card.style.top = `${Math.min(y + pad, window.innerHeight - card.offsetHeight - pad)}px`;
  };
  svg.addEventListener("pointerover", (event) => {
    const node = event.target.closest?.(".zg-plate-node");
    if (!node) return;
    if (event.relatedTarget && node.contains(event.relatedTarget)) return;
    showCard(node.dataset.id, event.clientX, event.clientY);
  });
  svg.addEventListener("pointerout", (event) => {
    const node = event.target.closest?.(".zg-plate-node");
    if (!node) return;
    if (event.relatedTarget && node.contains(event.relatedTarget)) return;
    hideCard();
  });
  svg.addEventListener("click", (event) => {
    const node = event.target.closest?.(".zg-plate-node");
    if (node && byId.has(node.dataset.id)) location.href = hrefTo("mapa/", { topic: node.dataset.id });
  });

  svg.addEventListener("wheel", (event) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    zoomBy(event.deltaY < 0 ? 1.2 : 1 / 1.2, anchorAt(event));
  }, { passive: false });

  const pointers = new Map();
  let start = null;
  svg.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    svg.setPointerCapture(event.pointerId);
    if (pointers.size === 1) {
      start = { x: event.clientX, y: event.clientY };
      canvas.classList.add("zg-karta-canvas--dragging");
    }
  });
  svg.addEventListener("pointermove", (event) => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const before = Math.hypot(a.x - b.x, a.y - b.y);
      const past = new Map(pointers);
      past.set(event.pointerId, previous);
      const [c, d] = [...past.values()];
      const was = Math.hypot(c.x - d.x, c.y - d.y);
      if (was > 0 && before > 0) zoomBy(before / was, anchorAt(event));
      return;
    }
    camera = panCamera(camera, event.clientX - previous.x, event.clientY - previous.y, svg.getBoundingClientRect().width || plate.width, bounds());
    apply();
  });
  const finish = (event) => {
    pointers.delete(event.pointerId);
    if (pointers.size === 0) {
      canvas.classList.remove("zg-karta-canvas--dragging");
      start = null;
    }
  };
  svg.addEventListener("pointerup", finish);
  svg.addEventListener("pointercancel", finish);

  canvas.addEventListener("keydown", (event) => {
    const pan = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (pan) {
      event.preventDefault();
      const step = camera.w / 10;
      camera = clampCamera({ x: camera.x + pan[0] * step, y: camera.y + pan[1] * step, w: camera.w, h: camera.h }, bounds());
      apply();
    } else if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      zoomBy(1.25, center());
    } else if (event.key === "-") {
      event.preventDefault();
      zoomBy(0.8, center());
    } else if (event.key === "0" || event.key === "Home") {
      event.preventDefault();
      fit();
    } else if (event.key === "Escape") {
      hideCard();
    }
  });
}

boot();