// site/js/ui/hero.js - the landing plate: every topic as a dot in its grade column, the card
// that follows the pointer or the keyboard, and the list that stands in for the drawing.
// Geometry comes from plateOf() in hero.js; this module is the only part that touches the DOM.

import { esc, hrefTo, t } from "../common.js";
import { chainOf } from "../hero.js";
import { neighbourInDirection } from "../explore.js";

const NS = "http://www.w3.org/2000/svg";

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
    const dot = document.createElementNS(NS, "circle");
    dot.setAttribute("class", "zg-plate-node");
    dot.dataset.id = node.id;
    dot.dataset.grade = String(node.grade);
    dot.setAttribute("cx", String(node.x));
    dot.setAttribute("cy", String(node.y));
    dot.setAttribute("r", "5.5");
    const title = document.createElementNS(NS, "title");
    title.textContent = node.name;
    dot.append(title);
    svg.append(dot);
  }
  return svg;
}

/**
 * Draws the plate into the page. `open(id)` receives the topic a click or Enter chooses; the
 * caller decides where that goes. Hover or the arrow keys walk the dots; the card carries the
 * name, grade and unit, and the details list repeats every topic for readers without a pointer.
 */
export function mountHero(figure, plate, open) {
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

  let active = null;
  const clear = () => {
    if (active === null) return;
    active = null;
    card.hidden = true;
    svg.classList.remove("zg-hero-graph--active");
    for (const dot of svg.querySelectorAll(".zg-plate-node")) {
      dot.classList.remove("zg-plate-node--active", "zg-plate-node--chain");
    }
    for (const edge of svg.querySelectorAll(".zg-hero-edge")) {
      edge.classList.remove("zg-hero-edge--chain");
    }
  };
  const show = (id, reveal = false) => {
    const node = byId.get(id);
    if (!node) return;
    if (active !== id) {
      clear();
      active = id;
      svg.classList.add("zg-hero-graph--active");
      const chain = new Set(chainOf(plate.ids, plate.edges, id));
      for (const dot of svg.querySelectorAll(".zg-plate-node")) {
        dot.classList.toggle("zg-plate-node--active", dot.dataset.id === id);
        dot.classList.toggle("zg-plate-node--chain", chain.has(dot.dataset.id));
      }
      for (const edge of svg.querySelectorAll(".zg-hero-edge")) {
        edge.classList.toggle("zg-hero-edge--chain", chain.has(edge.dataset.from) && chain.has(edge.dataset.to));
      }
    }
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
  };
  const nodeAt = (target) => target?.closest?.(".zg-plate-node")?.dataset?.id ?? null;

  svg.addEventListener("pointerover", (event) => {
    const id = nodeAt(event.target);
    if (id) show(id);
  });
  svg.addEventListener("pointerleave", clear);
  svg.addEventListener("click", (event) => {
    const id = nodeAt(event.target);
    if (id) open(id);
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
    } else if (event.key === "Enter" || event.key === " ") {
      if (active) {
        event.preventDefault();
        open(active);
      }
    } else if (event.key === "Escape") {
      clear();
    }
  });
  svg.addEventListener("focus", () => {
    if (active === null && plate.focus) show(plate.focus, true);
  });
  svg.addEventListener("blur", clear);
  return { clear };
}