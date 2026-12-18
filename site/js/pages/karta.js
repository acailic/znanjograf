// site/js/pages/karta.js - the whole atlas on one plate: every topic and every edge, with a
// camera that zooms and pans, labels that appear as the camera comes close, and the topic
// panel the map page shares. The model (plateOf) and the SVG (plateSvg) come from the
// landing hero; the camera helpers are the ones the map explorer uses, so gestures behave
// the same. A click or a tap selects the topic on the plate; nothing navigates away.

import { esc, formatHash, go, hrefTo, initCommon, parseHash, renderError, renderLoading, replaceHash, stat, t } from "../common.js";
import { currentScript, loadIndex, resolveAlias } from "../data.js";
import { buildIndex } from "../engine/graph.js";
import { centerCamera, clampCamera, fitCamera, neighbourInDirection, panCamera, zoomAt } from "../explore.js";
import { plateOf } from "../hero.js";
import { labelLevel, visibleLabels } from "../plate-labels.js";
import { legendPlateMarkup, plateSelection, plateSvg } from "../ui/hero.js";
import { verdictsOf } from "../ui/mastery.js";
import { prefersStill } from "../ui/motion.js";
import { sectionTabsMarkup, syncSectionTabs } from "../ui/section-tabs.js";
import { detailMarkup, edgeStates, fillDetail, topicPlace } from "../ui/topic-detail.js";
import { readyIds } from "../unlock.js";

const AREA_KEYS = { numbers: "area.numbers", geometry: "area.geometry", data: "area.data" };
const KIND_KEYS = { concept: "dash.kind.concept", procedure: "dash.kind.procedure", reasoning: "dash.kind.reasoning", problem: "dash.kind.problem" };
const DOT = " \u00b7 "; // a spaced middle dot, written as an escape to keep this file ASCII
const NAME_CAMERA = 320; // the camera width at which the short names read; a deep link opens this close
const TAP_SLOP = 3; // screen pixels a pointer may travel and still count as a tap

let main = null;
let index = null;
let graph = null;
let script = "lat";
let plate = null;
let canvas = null;
let card = null;
let panel = null;
let svg = null;
let selection = null;
let camera = null;
let ticket = 0; // guards the panel's async fill against a newer selection
let fromPlate = false; // a tap on the plate must not move the focus into the panel
let edgeReasons = {};
let passedEdges = null;
let mastery = {};
let ready = new Set();
const byId = new Map();
let grades = [];
const columnWidth = () => plate.width / Math.max(grades.length, 1);

const bounds = () => ({ width: plate.width, height: plate.height });
const reasonOf = (topic, requires) => typeof edgeReasons[`${topic}>${requires}`] === "string" ? edgeReasons[`${topic}>${requires}`] : "";
const hashOf = (id) => formatHash({ topic: id });

async function boot() {
  const context = initCommon();
  if (!context) return;
  main = document.getElementById("zg-main") || document.body;
  script = context.script || currentScript();
  renderLoading(main);
  try {
    index = await loadIndex(script);
    graph = buildIndex(index.topics, index.edges, index.aliases);
    edgeReasons = index.edgeReasons && typeof index.edgeReasons === "object" ? index.edgeReasons : {};
    passedEdges = Array.isArray(index.passedEdges) ? new Set(index.passedEdges) : null;
    mastery = verdictsOf();
    ready = readyIds(graph, mastery);
  } catch (error) {
    renderError(main, error);
    return;
  }
  plate = plateOf(index);
  for (const node of plate.nodes) byId.set(node.id, node);
  grades = [...new Set(plate.nodes.map((node) => node.grade))].sort((a, b) => a - b);
  main.innerHTML = `<div class="zg-wrap zg-wrap--wide">
  <section class="zg-hero">
    <p class="zg-eyebrow">${esc(t("home.hero.eyebrow"))}</p>
    <h1 class="zg-title" data-zg-focus>${esc(t("karta.title"))}</h1>
    <p class="zg-lead">${esc(t("karta.lead"))}</p>
  </section>
  ${sectionTabsMarkup("karta", parseHash(location.hash))}
  <section aria-labelledby="zg-karta-title">
    <h2 class="zg-visually-hidden" id="zg-karta-title">${esc(t("karta.title"))}</h2>
    <div class="zg-graph-tools">
      <button type="button" class="zg-btn zg-btn-quiet" data-zg-zoom="in" aria-label="${esc(t("map.explore.zoom.in"))}">+</button>
      <button type="button" class="zg-btn zg-btn-quiet" data-zg-zoom="out" aria-label="${esc(t("map.explore.zoom.out"))}">-</button>
      <button type="button" class="zg-btn zg-btn-quiet" data-zg-zoom="fit">${esc(t("map.explore.fit"))}</button>
    </div>
    <div class="zg-karta-layout">
      <div class="zg-karta-main">
        <div class="zg-plate zg-graph-plate">
          <p class="zg-plate-cap"><span>${esc(t("home.hero.plateCaption"))}</span><span>${esc(t("home.hero.plateCounts", { topics: plate.nodes.length, edges: plate.edges.length }))}</span></p>
          <div class="zg-karta-canvas" data-zg-canvas role="region" aria-label="${esc(t("karta.label"))}" tabindex="0">
            <div class="zg-karta-axis" data-zg-axis aria-hidden="true">${grades.map((grade) => `<span hidden>${grade}</span>`).join("")}</div>
          </div>
          <div class="zg-graph-card" data-zg-card hidden></div>
        </div>
        <div class="zg-plate-legend" data-zg-legend></div>
      </div>
      <section class="zg-map-detail" data-zg-detail aria-labelledby="zg-detail-title"></section>
    </div>
    <details class="zg-karta-list">
      <summary>${esc(t("home.hero.list"))}</summary>
      <ul class="zg-hero-list">${plate.ids.map((id) => {
        const node = byId.get(id);
        return `<li><a href="${esc(hashOf(id))}">${esc(t("karta.list.item", { name: node?.name ?? id, grade: t("common.grade.n", { n: node?.grade }), n: node?.ordinal }))}</a></li>`;
      }).join("")}</ul>
    </details>
  </section>
</div>`;
  mount();
}

function mount() {
  canvas = main.querySelector("[data-zg-canvas]");
  card = main.querySelector("[data-zg-card]");
  panel = main.querySelector("[data-zg-detail]");
  svg = plateSvg(plate, t("karta.label"));
  canvas.append(svg);
  selection = plateSelection(svg, plate);
  camera = fitCamera(plate.width, plate.height);
  const legend = main.querySelector("[data-zg-legend]");
  if (legend) legend.innerHTML = legendPlateMarkup(grades);
  const axis = [...main.querySelectorAll("[data-zg-axis] span")];
  const priority = () => selection.active() === null ? undefined : new Set([selection.active(), ...selection.chain()]);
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
      const shown = visibleLabels(plate.nodes, { level, scale, camera, priority: priority() });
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

  const hideCard = () => {
    card.hidden = true;
  };
  const showCard = (id, x, y) => {
    const node = byId.get(id);
    if (!node) return;
    const place = topicPlace(node);
    const meta = [t("karta.card.order", { n: node.ordinal }), AREA_KEYS[node.area] ? t(AREA_KEYS[node.area]) : "", KIND_KEYS[node.kind] ? t(KIND_KEYS[node.kind]) : ""].filter(Boolean).join(DOT);
    const links = `${t("karta.card.prereqs", { n: graph.prereqsOf(id).length })}${DOT}${t("karta.card.dependents", { n: graph.dependentsOf(id).length })}`;
    card.innerHTML = `<span class="zg-graph-card-name">${esc(node.name)}</span><span class="zg-hint">${esc(place)}</span><span class="zg-hint">${esc(meta)}</span><span class="zg-hint">${esc(links)}</span>`;
    card.hidden = false;
    const pad = 12;
    card.style.left = `${Math.min(x + pad, window.innerWidth - card.offsetWidth - pad)}px`;
    card.style.top = `${Math.min(y + pad, window.innerHeight - card.offsetHeight - pad)}px`;
  };
  svg.addEventListener("pointerover", (event) => {
    if (event.pointerType && event.pointerType !== "mouse") return;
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

  for (const button of main.querySelectorAll("[data-zg-zoom]")) {
    button.addEventListener("click", () => {
      const kind = button.dataset.zgZoom;
      if (kind === "fit") fit();
      else zoomBy(kind === "in" ? 1.25 : 0.8, center());
    });
  }

  svg.addEventListener("wheel", (event) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    zoomBy(event.deltaY < 0 ? 1.2 : 1 / 1.2, anchorAt(event));
  }, { passive: false });

  // A pointer that travels more than a few pixels is a pan, not a tap; a second finger is a
  // pinch. Only a still single pointer picks the topic it went down on.
  const pointers = new Map();
  let start = null;
  svg.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    svg.setPointerCapture(event.pointerId);
    if (pointers.size === 1) {
      start = { x: event.clientX, y: event.clientY, moved: false, id: event.target.closest?.(".zg-plate-node")?.dataset.id ?? null };
      canvas.classList.add("zg-karta-canvas--dragging");
    } else if (start) {
      start.moved = true;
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
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > TAP_SLOP) start.moved = true;
    camera = panCamera(camera, event.clientX - previous.x, event.clientY - previous.y, svg.getBoundingClientRect().width || plate.width, bounds());
    apply();
  });
  const finish = (event) => {
    pointers.delete(event.pointerId);
    if (pointers.size === 0) {
      canvas.classList.remove("zg-karta-canvas--dragging");
      if (start && !start.moved && start.id) {
        fromPlate = true;
        go({ topic: start.id });
      }
      start = null;
    }
  };
  svg.addEventListener("pointerup", finish);
  svg.addEventListener("pointercancel", finish);

  const actionsMarkup = (topic) => `<a class="zg-btn zg-btn-primary" href="${esc(hrefTo(`tema/${topic.id}/`))}">${esc(t("karta.detail.open"))}</a>
    <a class="zg-btn zg-btn-quiet" href="${esc(hrefTo("dijagnostika/", { topic: topic.id }))}">${esc(t("map.detail.diagnose"))}</a>
    <a class="zg-btn zg-btn-quiet" href="${esc(hrefTo("mapa/", { topic: topic.id }))}">${esc(t("karta.detail.map"))}</a>`;
  const showEmpty = () => {
    ticket += 1; // a fill still in flight must not land in the empty panel
    panel.innerHTML = `<h2 class="zg-subtitle" id="zg-detail-title" data-zg-focus tabindex="-1">${esc(t("karta.detail.empty.title"))}</h2><p class="zg-hint">${esc(t("karta.detail.empty.text"))}</p>`;
  };
  const fillPanel = (topic) => {
    const my = ++ticket;
    panel.innerHTML = detailMarkup(topic, {
      orderHtml: `<p class="zg-hint">${esc(t("karta.order", { n: topic.ordinal }))}</p>`,
      actionsHtml: actionsMarkup(topic),
      topicHref: hashOf,
      byId,
      graphHtml: "",
      graph,
      reasonOf,
      ...edgeStates({ mastery, ready, graph, byId }),
      levelsSlot: true,
    });
    fillDetail(panel, topic, { script, graph, passedEdges, isCurrent: () => my === ticket });
  };
  const centerOn = (topic) => {
    const width = Math.min(NAME_CAMERA, camera.w);
    camera = { x: 0, y: 0, w: width, h: width * (plate.height / plate.width) };
    camera = centerCamera(camera, { x: topic.x, y: topic.y }, bounds());
  };
  const select = (id, { focus = false, center = false, scroll = false } = {}) => {
    const topic = byId.get(id);
    if (!topic) return;
    stat("topic-open", id);
    selection.show(id);
    fillPanel(topic);
    if (center) centerOn(topic);
    apply();
    if (focus) panel.querySelector("[data-zg-focus]")?.focus({ preventScroll: true });
    if (scroll && window.matchMedia("(max-width: 64rem)").matches) panel.scrollIntoView({ behavior: prefersStill() ? "auto" : "smooth", block: "start" });
    syncSectionTabs(main, "karta");
  };
  const clearSelection = () => {
    if (selection.active() === null) return;
    if (location.hash) replaceHash({});
    selection.clear();
    showEmpty();
    syncSectionTabs(main, "karta");
    apply();
  };
  const applyHash = ({ focus = false, center = false, scroll = false } = {}) => {
    const requested = parseHash(location.hash).topic;
    const id = requested ? resolveAlias(index, requested).find((candidate) => byId.has(candidate)) ?? null : null;
    if (id) select(id, { focus, center, scroll });
    else {
      selection.clear();
      showEmpty();
      apply();
    }
    // The fragment may name no topic (back button), so the bar must follow it here too.
    syncSectionTabs(main, "karta");
  };

  window.addEventListener("resize", apply);
  window.addEventListener("hashchange", () => {
    // A link was activated, so the reader expects to hear the panel; a tap on the plate
    // keeps the focus where it is and the arrows keep walking.
    const focus = !fromPlate && Boolean(document.activeElement?.closest?.("a"));
    fromPlate = false;
    applyHash({ focus, scroll: true });
  });
  apply();
  applyHash({ center: true });

  canvas.addEventListener("keydown", (event) => {
    const pan = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (pan) {
      event.preventDefault();
      if (selection.active() !== null) {
        const geometry = plate.nodes.map((node) => ({ id: node.id, x: node.x, y: node.y, w: 0, h: 0 }));
        const next = neighbourInDirection(geometry, selection.active(), pan[0], pan[1]) ?? selection.active();
        replaceHash({ topic: next });
        select(next);
        const walked = byId.get(next);
        const padX = camera.w * 0.1;
        const padY = camera.h * 0.1;
        if (walked && (walked.x < camera.x + padX || walked.x > camera.x + camera.w - padX || walked.y < camera.y + padY || walked.y > camera.y + camera.h - padY)) {
          camera = clampCamera({ x: walked.x - camera.w / 2, y: walked.y - camera.h / 2, w: camera.w, h: camera.h }, bounds());
          apply();
        }
        return;
      }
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
    } else if (event.key === "Enter" || event.key === " ") {
      if (selection.active() !== null) {
        event.preventDefault();
        location.href = hrefTo(`tema/${selection.active()}/`);
      }
    } else if (event.key === "Escape") {
      hideCard();
      clearSelection();
    }
  });
}

boot();