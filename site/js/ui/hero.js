// site/js/ui/hero.js - the landing hero: the graph slice drawn as SVG, the card that follows the
// pointer or the keyboard, and the list that stands in for the drawing. Geometry comes from
// hero.js; this module is the only part that touches the DOM.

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

function svgOf(slice) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "zg-hero-graph");
  svg.setAttribute("viewBox", `0 0 ${slice.board.width} ${slice.board.height}`);
  svg.setAttribute("width", String(slice.board.width));
  svg.setAttribute("height", String(slice.board.height));
  svg.setAttribute("role", "region");
  svg.setAttribute("aria-label", t("home.hero.label"));
  svg.setAttribute("tabindex", "0");
  const spine = new Set(slice.spine);
  slice.board.edges.forEach((edge, at) => {
    const line = document.createElementNS(NS, "polyline");
    const strength = edge.strength === "soft" ? "soft" : "hard";
    line.setAttribute("class", `zg-hero-edge zg-hero-edge--${strength}`);
    line.setAttribute("points", edge.points.map((point) => point.map((px) => Number(px.toFixed(2))).join(",")).join(" "));
    line.setAttribute("pathLength", "1");
    line.dataset.from = edge.from;
    line.dataset.to = edge.to;
    line.style.setProperty("--i", String(at));
    svg.append(line);
  });
  for (const node of slice.board.nodes) {
    const group = document.createElementNS(NS, "g");
    group.setAttribute("class", `zg-hero-node${spine.has(node.id) ? " zg-hero-node--spine" : ""}`);
    group.dataset.id = node.id;
    group.style.setProperty("--i", String(slice.ids.indexOf(node.id)));
    const title = document.createElementNS(NS, "title");
    title.textContent = node.label;
    const rect = document.createElementNS(NS, "rect");
    rect.setAttribute("x", String(node.x));
    rect.setAttribute("y", String(node.y));
    rect.setAttribute("width", String(node.w));
    rect.setAttribute("height", String(node.h));
    rect.setAttribute("rx", "8");
    const text = document.createElementNS(NS, "text");
    text.setAttribute("x", String(node.x + node.w / 2));
    text.setAttribute("y", String(node.y + node.h / 2 + 5));
    text.setAttribute("text-anchor", "middle");
    text.textContent = node.text;
    group.append(title, rect, text);
    svg.append(group);
  }
  return svg;
}

/**
 * Draws the slice into the page. `open(id)` receives the topic a click or Enter chooses; the
 * caller decides where that goes.
 */
export function mountHero(figure, slice, open) {
  const canvas = figure.querySelector("[data-zg-hero-canvas]");
  const card = figure.querySelector("[data-zg-hero-card]");
  const list = figure.querySelector("[data-zg-hero-list]");
  if (!canvas || !card || !list || !slice || slice.ids.length === 0) return null;

  canvas.insertBefore(svgOf(slice), canvas.firstChild);
  const svg = canvas.querySelector("svg");
  const nodes = slice.board.nodes;
  const byId = new Map(nodes.map((node) => [node.id, node]));

  list.innerHTML = slice.ids.map((id) => {
    const node = byId.get(id);
    const name = node?.label ?? id;
    return `<li><a href="${esc(hrefTo("mapa/", { topic: id }))}">${esc(t("home.hero.item", { name, grade: t("common.grade.n", { n: node?.band }) }))}</a></li>`;
  }).join("");

  let active = null;
  const clear = () => {
    if (active === null) return;
    active = null;
    card.hidden = true;
    svg.classList.remove("zg-hero-graph--active");
    for (const node of svg.querySelectorAll(".zg-hero-node")) {
      node.classList.remove("zg-hero-node--active", "zg-hero-node--chain");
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
      const chain = new Set(chainOf(slice.ids, slice.edges, id));
      for (const element of svg.querySelectorAll(".zg-hero-node")) {
        element.classList.toggle("zg-hero-node--active", element.dataset.id === id);
        element.classList.toggle("zg-hero-node--chain", chain.has(element.dataset.id));
      }
      for (const edge of svg.querySelectorAll(".zg-hero-edge")) {
        edge.classList.toggle("zg-hero-edge--chain", chain.has(edge.dataset.from) && chain.has(edge.dataset.to));
      }
    }
    card.innerHTML = `<strong>${esc(node.label)}</strong>
      <span class="zg-hero-card-meta">${esc(t("common.grade.n", { n: node.band }))}</span>`;
    card.hidden = false;
    card.style.left = `${((node.x + node.w / 2) / slice.board.width) * 100}%`;
    // The card normally sits above the node; a node too close to the top gets it below,
    // so a narrow figure that clips its overflow never cuts the card off.
    const above = ((node.y + node.h / 2) / slice.board.height) * canvas.clientHeight;
    if (above < card.offsetHeight + 10) {
      card.style.top = `${((node.y + node.h) / slice.board.height) * 100}%`;
      card.style.transform = "translate(-50%, 0.6rem)";
    } else {
      card.style.top = `${((node.y + node.h / 2) / slice.board.height) * 100}%`;
      card.style.transform = "";
    }
    if (reveal) svg.querySelector(`.zg-hero-node--active`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  const nodeAt = (target) => target?.closest?.(".zg-hero-node")?.dataset?.id ?? null;

  svg.addEventListener("pointerover", (event) => {
    const id = nodeAt(event.target);
    if (id) show(id);
  });
  svg.addEventListener("pointerleave", clear);
  svg.addEventListener("click", (event) => {
    const id = nodeAt(event.target);
    if (id) open(id);
  });
  // Chrome fires no focus events for SVG groups, so the keyboard walk lives here.
  svg.addEventListener("keydown", (event) => {
    const geometry = nodes.map((node) => ({ id: node.id, x: node.x, y: node.y, w: node.w, h: node.h }));
    const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (event.key in moves) {
      event.preventDefault();
      const start = active ?? slice.focus ?? slice.ids[0];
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
    if (active === null && slice.focus) show(slice.focus, true);
  });
  svg.addEventListener("blur", clear);
  return { clear };
}