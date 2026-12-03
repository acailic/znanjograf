// site/js/ui/hero.js - the landing plate: every topic as a dot in its grade column, the card
// that follows the pointer or the keyboard, and the list that stands in for the drawing.
// Geometry comes from plateOf() in hero.js; this module is the only part that touches the DOM.

import { esc, hrefTo, t } from "../common.js";
import { chainOf } from "../hero.js";
import { neighbourInDirection } from "../explore.js";
import { shortName } from "../plate-labels.js";

const NS = "http://www.w3.org/2000/svg";
const PREVIEW_MS = 150; // hover intent before the path card fills with a preview

/** The figure, the card and the written list; filled by mountHero once the index is known. */
export function heroMarkup() {
  return `<figure class="zg-hero-figure">
  <div class="zg-hero-canvas" data-zg-hero-canvas><div class="zg-hero-card" data-zg-hero-card hidden></div></div>
  <figcaption class="zg-hero-caption">
    <details class="zg-hero-details">
      <summary>${esc(t("home.hero.list"))}</summary>
      <ul class="zg-hero-list" data-zg-hero-list></ul>
    </details>
  </figcaption>
</figure>`;
}

/** The box the chosen path is written into; the page places it beside or under the plate. */
export function heroChainBoxMarkup() {
  return `<section class="zg-hero-chain" data-zg-hero-chain hidden aria-labelledby="zg-hero-chain-title"></section>`;
}

/**
 * The written path from a root to the chosen topic, in learning order: every step a link to
 * its place on the map, the chosen one marked, and one button that opens it there. With
 * `preview`, the same path as plain names: no links and no button, so a hover preview has
 * nothing to chase with the pointer.
 */
export function heroChainMarkup(plate, id, { preview = false } = {}) {
  const byId = new Map(plate.nodes.map((node) => [node.id, node]));
  if (!byId.has(id)) return "";
  const items = chainOf(plate.ids, plate.edges, id).map((step) => {
    const node = byId.get(step);
    const on = step === id;
    const label = preview
      ? `<span class="zg-hero-chain-name">${esc(node?.name ?? step)}</span>`
      : `<a href="${esc(hrefTo("mapa/", { topic: step }))}">${esc(node?.name ?? step)}</a>`;
    return `<li class="zg-hero-chain-item${on ? " zg-hero-chain-item--on" : ""}"><span class="zg-pill zg-pill--neutral">${esc(t("common.grade.n", { n: node?.grade }))}</span> ${label}${on ? ` <span class="zg-visually-hidden">${esc(t("home.hero.chain.current"))}</span>` : ""}</li>`;
  }).join("");
  const action = preview ? "" : `
  <p class="zg-actions"><a class="zg-btn zg-btn-primary" href="${esc(hrefTo("mapa/", { topic: id }))}">${esc(t("home.hero.chain.open"))}</a></p>`;
  return `<h3 class="zg-label" id="zg-hero-chain-title">${esc(t("home.hero.chain.title"))}</h3>
  <ol class="zg-hero-chain-list">${items}</ol>${action}`;
}

/** The plate drawing as one SVG; shared by the landing hero and the standalone atlas page. */
export function plateSvg(plate, label = t("home.hero.label")) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "zg-hero-graph zg-plate-graph");
  svg.setAttribute("viewBox", `0 0 ${plate.width} ${plate.height}`);
  svg.setAttribute("role", "region");
  svg.setAttribute("aria-label", label);
  svg.setAttribute("tabindex", "0");
  const at = new Map(plate.nodes.map((node) => [node.id, node]));
  for (const [from, to, strength] of plate.edges) {
    const a = at.get(from);
    const b = at.get(to);
    if (!a || !b) continue;
    const line = document.createElementNS(NS, "line");
    line.setAttribute("class", `zg-hero-edge zg-hero-edge--${strength === "soft" ? "soft" : "hard"}`);
    line.setAttribute("pathLength", "1");
    line.setAttribute("x1", String(a.x));
    line.setAttribute("y1", String(a.y));
    line.setAttribute("x2", String(b.x));
    line.setAttribute("y2", String(b.y));
    line.dataset.from = from;
    line.dataset.to = to;
    svg.append(line);
  }
  for (const node of plate.nodes) {
    const group = document.createElementNS(NS, "g");
    group.setAttribute("class", "zg-plate-node");
    group.dataset.id = node.id;
    group.dataset.grade = String(node.grade);
    group.setAttribute("transform", `translate(${node.x} ${node.y})`);
    // A transparent ring makes the dot easier to hit; the stylesheet grows it as the camera
    // zooms in, so a tap stays possible without the rings of neighbours overlapping.
    const hit = document.createElementNS(NS, "circle");
    hit.setAttribute("class", "zg-plate-hit");
    hit.setAttribute("r", "8.5");
    const dot = document.createElementNS(NS, "circle");
    dot.setAttribute("class", "zg-plate-dot");
    dot.setAttribute("r", "5.5");
    const tag = document.createElementNS(NS, "g");
    tag.setAttribute("class", "zg-plate-tag");
    const num = document.createElementNS(NS, "text");
    num.setAttribute("class", "zg-plate-num");
    num.setAttribute("x", "9");
    num.setAttribute("y", "4");
    num.textContent = `${node.grade}\u00b7${node.ordinal ?? ""}`;
    const name = document.createElementNS(NS, "text");
    name.setAttribute("class", "zg-plate-name");
    name.setAttribute("x", "9");
    name.setAttribute("y", "17");
    name.textContent = shortName(node.name);
    tag.append(num, name);
    const title = document.createElementNS(NS, "title");
    title.textContent = node.name;
    group.append(hit, dot, tag, title);
    svg.append(group);
  }
  return svg;
}

/** The plate legend: the grade hues and the two edge strengths; shared by the landing hero and the atlas. */
export function legendPlateMarkup(grades) {
  return `<span class="zg-plate-legend-grades" aria-hidden="true">${grades.map((grade) => `<span class="zg-plate-legend-swatch" style="background:var(--zg-g${grade})"></span>`).join("")}</span>
      <span>${esc(t("home.hero.legend.grades"))}</span>
      <span class="zg-plate-legend-line" aria-hidden="true"></span><span>${esc(t("strength.hard"))}</span>
      <span class="zg-plate-legend-line zg-plate-legend-line--soft" aria-hidden="true"></span><span>${esc(t("strength.soft"))}</span>`;
}

/**
 * The classes that mark the chosen dot and its chain of prerequisites. Shared by the landing
 * hero and the atlas so a selection lights up the same picture on both pages; `show` returns
 * the chosen node, or null when the id is not on the plate.
 */
export function plateSelection(svg, plate) {
  const byId = new Map(plate.nodes.map((node) => [node.id, node]));
  let active = null;
  let chain = new Set();
  const clear = () => {
    if (active === null) return;
    active = null;
    chain = new Set();
    svg.classList.remove("zg-hero-graph--active");
    for (const dot of svg.querySelectorAll(".zg-plate-node")) {
      dot.classList.remove("zg-plate-node--active", "zg-plate-node--chain");
    }
    for (const edge of svg.querySelectorAll(".zg-hero-edge")) {
      edge.classList.remove("zg-hero-edge--chain");
    }
  };
  const show = (id) => {
    const node = byId.get(id);
    if (!node) return null;
    if (active !== id) {
      clear();
      active = id;
      svg.classList.add("zg-hero-graph--active");
      chain = new Set(chainOf(plate.ids, plate.edges, id));
      for (const dot of svg.querySelectorAll(".zg-plate-node")) {
        dot.classList.toggle("zg-plate-node--active", dot.dataset.id === id);
        dot.classList.toggle("zg-plate-node--chain", chain.has(dot.dataset.id));
      }
      for (const edge of svg.querySelectorAll(".zg-hero-edge")) {
        edge.classList.toggle("zg-hero-edge--chain", chain.has(edge.dataset.from) && chain.has(edge.dataset.to));
      }
    }
    return node;
  };
  return { show, clear, active: () => active, chain: () => chain };
}

/**
 * Draws the plate into the page. Hover or the arrow keys walk the dots and preview the whole
 * path from the root in the card beside the plate; a click or Enter pins the same path with
 * links, and choosing the same dot again, or Escape, closes it. The small card carries the
 * name, grade and unit, and the details list repeats every topic for readers without a pointer.
 */
export function mountHero(figure, plate, chainBox) {
  const canvas = figure.querySelector("[data-zg-hero-canvas]");
  const card = figure.querySelector("[data-zg-hero-card]");
  const list = figure.querySelector("[data-zg-hero-list]");
  if (!canvas || !card || !list || !plate || plate.nodes.length === 0) return null;

  canvas.insertBefore(plateSvg(plate), canvas.firstChild);
  const svg = canvas.querySelector("svg");
  const nodes = plate.nodes;
  const byId = new Map(nodes.map((node) => [node.id, node]));

  list.innerHTML = plate.ids.map((id) => {
    const node = byId.get(id);
    return `<li><a href="${esc(hrefTo("mapa/", { topic: id }))}">${esc(t("home.hero.item", { name: node?.name ?? id, grade: t("common.grade.n", { n: node?.grade }) }))}</a></li>`;
  }).join("");

  const selection = plateSelection(svg, plate);
  let active = null;
  let pinned = null;
  let previewTimer = null;
  let previewId = null;
  const clear = () => {
    clearTimeout(previewTimer);
    previewTimer = null;
    if (active === null) return;
    active = null;
    card.hidden = true;
    selection.clear();
    if (pinned === null && chainBox) {
      previewId = null;
      chainBox.hidden = true;
      chainBox.innerHTML = "";
    }
  };
  const unpin = () => {
    pinned = null;
    previewId = null;
    clear();
  };
  const pick = (id) => {
    const node = selection.show(id);
    if (!node) return;
    pinned = id;
    active = id;
    card.hidden = true;
    if (chainBox) {
      chainBox.innerHTML = heroChainMarkup(plate, id);
      chainBox.hidden = false;
      chainBox.scrollIntoView({ block: "nearest" });
    }
  };
  // The preview waits for intent, so a sweep across the plate does not churn the card.
  const preview = (id) => {
    if (!chainBox || pinned !== null) return;
    if (id === previewId && !chainBox.hidden) return; // the same dot keeps the list scroll
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => {
      previewTimer = null;
      if (pinned !== null || active !== id) return;
      previewId = id;
      chainBox.innerHTML = heroChainMarkup(plate, id, { preview: true });
      chainBox.hidden = false;
    }, PREVIEW_MS);
  };
  const show = (id, reveal = false) => {
    const node = selection.show(id);
    if (!node) return;
    active = id;
    card.innerHTML = `<strong>${esc(node.name)}</strong>
      <span class="zg-hero-card-meta">${esc(t("home.hero.card", { grade: t("common.grade.n", { n: node.grade }), unit: node.unit }))}</span>`;
    card.hidden = false;
    card.style.left = `${(node.x / plate.width) * 100}%`;
    // The card normally sits above the node; a node too close to the top gets it below,
    // so a narrow figure that clips its overflow never cuts the card off.
    const above = (node.y / plate.height) * canvas.clientHeight;
    if (above < card.offsetHeight + 10) {
      card.style.top = `${(node.y / plate.height) * 100}%`;
      card.style.transform = "translate(-50%, 0.6rem)";
    } else {
      card.style.top = `${(node.y / plate.height) * 100}%`;
      card.style.transform = "";
    }
    if (reveal) svg.querySelector(".zg-plate-node--active")?.scrollIntoView({ block: "nearest", inline: "nearest" });
    preview(id);
  };
  const nodeAt = (target) => target?.closest?.(".zg-plate-node")?.dataset?.id ?? null;

  svg.addEventListener("pointerover", (event) => {
    const id = nodeAt(event.target);
    if (id) show(id);
  });
  svg.addEventListener("pointerleave", () => {
    if (pinned === null) clear();
  });
  svg.addEventListener("click", (event) => {
    const id = nodeAt(event.target);
    if (!id) return;
    if (pinned === id) unpin();
    else pick(id);
  });
  // Chrome fires no focus events for SVG circles, so the keyboard walk lives here.
  svg.addEventListener("keydown", (event) => {
    const geometry = nodes.map((node) => ({ id: node.id, x: node.x, y: node.y, w: 0, h: 0 }));
    const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (event.key in moves) {
      event.preventDefault();
      const start = active ?? plate.focus ?? plate.ids[0];
      const [dx, dy] = moves[event.key];
      const next = neighbourInDirection(geometry, start, dx, dy) ?? start;
      show(next, true);
      if (pinned !== null) pick(next);
    } else if (event.key === "Enter" || event.key === " ") {
      if (active) {
        event.preventDefault();
        if (pinned === active) unpin();
        else pick(active);
      }
    } else if (event.key === "Escape") {
      unpin();
    }
  });
  svg.addEventListener("focus", () => {
    if (active === null && plate.focus) show(plate.focus, true);
  });
  svg.addEventListener("blur", () => {
    if (pinned === null) clear();
  });
  return { clear: unpin };
}