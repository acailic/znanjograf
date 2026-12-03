// site/js/pages/home.js - the landing page: the promise over a real slice of the graph, the way
// down to a root and back, what the graph is, the grades, what this browser has learned, and how
// large the graph is. Every number comes from the data index.

import { esc, hrefTo, initCommon, parseHash, t } from "../common.js";
import { currentScript, loadIndex } from "../data.js";
import { buildIndex } from "../engine/graph.js";
import { activeEntries, dueEntries, masteryCounts, planDayIndex, streakOf } from "../learn.js";
import { KEYS, loadActivity, loadMastery, loadNotebook, loadPlan, loadSession } from "../storage.js";
import { readyToTry } from "../unlock.js";
import { calendarMarkup } from "../ui/activity.js";
import { barMarkup, verdictsOf } from "../ui/mastery.js";
import { demoTopic, rootRedirect } from "../catalog.js";
import { heroGraph, plateOf } from "../hero.js";
import { heroChainBoxMarkup, heroMarkup, legendPlateMarkup, mountHero } from "../ui/hero.js";
import { storyMarkup, mountStory } from "../ui/story.js";
import { badge, metric } from "../ui/badge.js";
import { countUp, reveal } from "../ui/motion.js";

const BLIND_SHOWN = 6; // weak topics listed on the home page; the rest are counted

// The path card lives in the left column beside the plate when there is room, under the
// plate otherwise; 60rem mirrors the .zg-hero-grid breakpoint in zg.css.
const desktop = window.matchMedia("(min-width: 60rem)");

let index = null; // the data index, once read
let graph = null; // what buildIndex makes of it, for the topics ready to try
const byId = new Map(); // topic id -> record of the data index, for the names of weak topics

/** The grades the data covers, lowest first. */
function gradesOf(index) {
  const grades = Array.isArray(index?.grades) ? index.grades.filter((grade) => Number.isInteger(grade)) : [];
  return grades.length > 0 ? [...grades].sort((a, b) => a - b) : [];
}

/** The number of questions, wherever the index keeps its counts; null when it keeps none. */
function countQuestions(index) {
  const walk = (node) => {
    if (!node || typeof node !== "object") return null;
    if (typeof node.questions === "number") return node.questions;
    for (const child of Object.values(node)) {
      const found = walk(child);
      if (found !== null) return found;
    }
    return null;
  };
  return walk(index?.counts);
}

/** One of the three small diagrams of the explainer: two topics and the line between them. */
function shapeMini(kind) {
  const soft = kind === "soft" ? " zg-shape-line--soft" : "";
  const root = kind === "root";
  return `<svg class="zg-shape-mini" viewBox="0 0 120 48" aria-hidden="true" focusable="false">
    <rect x="4" y="12" width="40" height="24" rx="6"/>
    ${root
      ? '<path class="zg-shape-line" d="M48 24h52"/><path class="zg-shape-head" d="M100 18l10 6-10 6z"/>'
      : `<line class="zg-shape-line${soft}" x1="44" y1="24" x2="76" y2="24"/><rect x="76" y="12" width="40" height="24" rx="6"/>`}
  </svg>`;
}

function markup() {
  // The three steps are marked up in strings.js (keys ending in Html), so they go in unescaped.
  const step = (key) => `<li><p>${t(key)}</p></li>`;
  return `<section class="zg-hero" aria-labelledby="zg-home-title">
  <div class="zg-wrap zg-hero-grid">
    <div class="zg-hero-copy">
      <p class="zg-eyebrow">${badge(t("home.hero.eyebrow"), { tone: "accent" })}</p>
      <h1 class="zg-display" id="zg-home-title" data-zg-focus>${t("home.titleHtml")}</h1>
      <p class="zg-lead">${esc(t("home.lead"))}</p>
      <div class="zg-actions">
        <a class="zg-btn zg-btn-primary" href="${esc(hrefTo("dijagnostika/"))}">${esc(t("home.hero.start"))}</a>
        <a class="zg-btn zg-btn-secondary" href="${esc(hrefTo("mapa/"))}">${esc(t("home.hero.map"))}</a>
      </div>
      <div class="zg-hero-stats" data-zg-hero-stats></div>
      <div class="zg-personal" data-zg-personal hidden></div>
    </div>
    <div class="zg-hero-side">
      <div class="zg-plate">
        <p class="zg-plate-cap"><span>${esc(t("home.hero.plateCaption"))}</span><span data-zg-plate-counts></span></p>
        <div data-zg-hero-figure>${heroMarkup()}</div>
        <div class="zg-plate-legend" data-zg-plate-legend></div>
        <p class="zg-plate-more"><a class="zg-btn zg-btn-secondary" href="${esc(hrefTo("karta/"))}">${esc(t("home.hero.open"))}</a></p>
      </div>
    </div>
    ${heroChainBoxMarkup()}
  </div>
</section>
<section class="zg-band zg-band--warm" data-zg-reveal aria-labelledby="zg-home-grades">
  <div class="zg-wrap">
    <h2 class="zg-subtitle" id="zg-home-grades">${esc(t("home.grades.title"))}</h2>
    <p>${esc(t("home.grades.text"))}</p>
    <div class="zg-atlas-cards" data-zg-atlas></div>
    <div class="zg-demo" data-zg-demo></div>
  </div>
</section>
<section class="zg-band" data-zg-reveal aria-labelledby="zg-home-steps">
  <div class="zg-wrap">
    <h2 class="zg-subtitle" id="zg-home-steps">${esc(t("home.steps.title"))}</h2>
    <ol class="zg-steps">${step("home.steps.pickHtml")}${step("home.steps.answerHtml")}${step("home.steps.seeHtml")}</ol>
    <section class="zg-section" aria-labelledby="zg-home-shape">
      <h3 class="zg-subtitle" id="zg-home-shape">${esc(t("home.shape.title"))}</h3>
      <p class="zg-lead">${esc(t("home.shape.lead"))}</p>
      <div class="zg-shape-grid">
        <article class="zg-card">${shapeMini("hard")}<h4>${esc(t("home.shape.hard.title"))}</h4><p>${esc(t("home.shape.hard.text"))}</p></article>
        <article class="zg-card">${shapeMini("soft")}<h4>${esc(t("home.shape.soft.title"))}</h4><p>${esc(t("home.shape.soft.text"))}</p></article>
        <article class="zg-card">${shapeMini("root")}<h4>${esc(t("home.shape.root.title"))}</h4><p>${esc(t("home.shape.root.text"))}</p></article>
      </div>
      <p class="zg-actions"><a class="zg-btn zg-btn-secondary" href="${esc(hrefTo("graf/"))}">${esc(t("home.shape.link"))}</a></p>
    </section>
  </div>
</section>
${storyMarkup()}
<section class="zg-band" data-zg-reveal aria-labelledby="zg-home-learn">
  <div class="zg-wrap">
    <h2 class="zg-subtitle" id="zg-home-learn">${esc(t("home.learn.title"))}</h2>
    <div data-zg-learn></div>
  </div>
</section>
<section class="zg-band zg-band--dark" data-zg-reveal aria-labelledby="zg-home-stats">
  <div class="zg-wrap">
    <h2 class="zg-subtitle" id="zg-home-stats">${esc(t("home.stats.title"))}</h2>
    <div class="zg-metrics" data-zg-stats></div>
  </div>
</section>
<section class="zg-band" data-zg-reveal aria-labelledby="zg-home-limits">
  <div class="zg-wrap zg-narrow">
    <h2 class="zg-subtitle" id="zg-home-limits">${esc(t("home.limits.title"))}</h2>
    <p>${esc(t("home.limits.text"))}</p>
    <p><a href="${esc(hrefTo("o-projektu/"))}">${esc(t("home.limits.link"))}</a></p>
  </div>
</section>`;
}

/** Moves the path card between the left column and the foot of the hero as the width changes. */
function placeChain(box, root) {
  const grid = root.querySelector(".zg-hero-grid");
  const copy = root.querySelector(".zg-hero-copy");
  if (!box || !grid) return;
  const target = desktop.matches && copy ? copy : grid;
  if (box.parentElement !== target) target.append(box);
}

function fill(root, index) {
  const mastery = verdictsOf();
  root.querySelector("[data-zg-atlas]").innerHTML = gradesOf(index).map((grade) => {
    const topics = (index.topics || []).filter((topic) => topic.grade === grade);
    const units = [...new Set(topics.map((topic) => topic.unit))];
    const counts = masteryCounts(topics, mastery);
    const done = counts.total > 0 && counts.mastered === counts.total ? badge(t("home.grades.done"), { tone: "ok" }) : "";
    return `<article class="zg-atlas-card">
      <a class="zg-atlas-card-main" href="${esc(hrefTo("razred/", { grade }))}" aria-label="${esc(t("home.grades.link", { n: grade }))}">
        <span class="zg-atlas-card-head">
          <span class="zg-atlas-card-grade" style="color:var(--zg-g${grade}-ink)">${grade}</span>
          <span class="zg-atlas-card-meta">${esc(t("home.grades.card", { topics: topics.length, units: units.length }))}</span>
        </span>
        <ul class="zg-atlas-card-units">${units.map((unit) => `<li>${esc(unit)}</li>`).join("")}</ul>
        ${barMarkup(counts)}
        <span class="zg-atlas-card-foot"><span>${esc(t("home.grades.progress", { done: counts.mastered, total: counts.total }))}</span>${done}</span>
      </a>
    </article>`;
  }).join("");

  const demo = demoTopic(index);
  const demoBox = root.querySelector("[data-zg-demo]");
  if (demoBox && demo) demoBox.innerHTML = `<h3 class="zg-label">${esc(t("home.demo.title"))}</h3><a class="zg-btn zg-btn-secondary" href="${esc(hrefTo("dijagnostika/", { topic: demo.id, demo: true }))}">${esc(t("home.demo.link", { name: demo.name }))}</a>`;

  const questions = countQuestions(index);
  const stats = [
    ["home.stats.topics", Array.isArray(index?.topics) ? index.topics.length : 0],
    ["home.stats.edges", Array.isArray(index?.edges) ? index.edges.length : 0],
    questions === null ? null : ["home.stats.questions", questions],
    ["home.stats.grades", gradesOf(index).length],
  ].filter(Boolean);
  const statsBox = root.querySelector("[data-zg-stats]");
  statsBox.innerHTML = stats.map(([key, value]) => metric(value, t(key))).join("");
  for (const value of statsBox.querySelectorAll(".zg-metric-value")) countUp(value, Number(value.textContent));

  const heroStats = root.querySelector("[data-zg-hero-stats]");
  if (heroStats) {
    const metrics = stats.slice(0, 3);
    heroStats.innerHTML = metrics.map(([key, value]) => metric(value, t(key))).join("");
    for (const value of heroStats.querySelectorAll(".zg-metric-value")) countUp(value, Number(value.textContent));
  }
  const plateCounts = root.querySelector("[data-zg-plate-counts]");
  if (plateCounts) {
    plateCounts.textContent = t("home.hero.plateCounts", {
      topics: Array.isArray(index?.topics) ? index.topics.length : 0,
      edges: Array.isArray(index?.edges) ? index.edges.length : 0,
    });
  }
  const legend = root.querySelector("[data-zg-plate-legend]");
  if (legend) legend.innerHTML = legendPlateMarkup(gradesOf(index));

  const slice = heroGraph(index, { limit: 26 }); // the whole spine, for the story
  const figure = root.querySelector("[data-zg-hero-figure]");
  const chainBox = root.querySelector("[data-zg-hero-chain]");
  placeChain(chainBox, root);
  if (figure) mountHero(figure, plateOf(index), chainBox);
  const story = root.querySelector("[data-zg-story]");
  if (story) {
    if (slice.spine.length < 2) story.remove();
    else mountStory(story, slice);
  }
}

/** What this browser has learned so far: the notebook, the verdicts, the streak and the weak topics, no data needed. */
function fillLearn(root) {
  const box = root.querySelector("[data-zg-learn]");
  if (!box) return;
  const entries = loadNotebook();
  const now = Date.now();
  const activity = loadActivity();
  const due = dueEntries(entries, now).length;
  const active = activeEntries(entries).length;
  const mastery = loadMastery();
  const mastered = Object.values(mastery).filter((record) => record?.status === "mastered").length;
  const streak = streakOf(activity, now);
  const calendar = calendarMarkup(activity, now);
  const blind = Object.entries(mastery)
    .filter(([id, record]) => (record?.status === "weak" || record?.status === "shaky") && byId.has(id))
    .map(([id, record]) => ({ id, status: record.status, ...byId.get(id) }));
  if (active === 0 && mastered === 0 && streak === 0 && blind.length === 0) {
    box.innerHTML = `<p class="zg-hint">${esc(t("home.learn.none"))}</p>
    <p><a class="zg-btn zg-btn-secondary" href="${esc(hrefTo("dijagnostika/"))}">${esc(t("diag.start"))}</a></p>
    ${calendar}`;
    return;
  }
  const chip = (key, n, extra = "") => `<li class="zg-learn-item${extra}">${esc(t(key, { n }))}</li>`;
  const shown = blind.slice(0, BLIND_SHOWN);
  const planGrade = blind.reduce((top, topic) => Math.max(top, topic.grade ?? 0), 0) || gradesOf(index).at(-1);
  box.innerHTML = `<ul class="zg-learn-row">
    ${chip("home.learn.due", due, due > 0 ? " zg-learn-item--due" : "")}
    ${chip("home.learn.active", active)}
    ${chip("home.learn.mastered", mastered)}
    ${chip("home.learn.streak", streak)}
  </ul>
  ${blind.length > 0 ? `<section class="zg-blind" aria-labelledby="zg-blind-title">
    <h3 class="zg-label" id="zg-blind-title">${esc(t("home.learn.blind.title"))}</h3>
    <ul class="zg-blind-list">${shown.map((topic) => `<li><span class="zg-dot zg-dot--${topic.status}" aria-hidden="true"></span><a href="${esc(hrefTo("mapa/", { topic: topic.id }))}">${esc(topic.name)}</a><a class="zg-btn zg-btn-quiet" href="${esc(hrefTo("dijagnostika/", { topic: topic.id }))}">${esc(t("home.learn.blind.again"))}</a></li>`).join("")}</ul>
    ${blind.length > shown.length ? `<p class="zg-hint">${esc(t("home.learn.blind.more", { n: blind.length - shown.length }))}</p>` : ""}
  </section>` : ""}
  <div class="zg-actions">
    <a class="zg-btn zg-btn-primary" href="${esc(hrefTo("greske/"))}">${esc(t("home.learn.link"))}</a>
    ${blind.length > 0 && planGrade ? `<a class="zg-btn zg-btn-secondary" href="${esc(hrefTo("plan/", { grade: planGrade }))}">${esc(t("home.learn.plan"))}</a>` : ""}
  </div>
  ${calendar}`;
}

/** What this browser already started: an unfinished check, due reviews, the streak, the plan day. */
function fillPersonal(root) {
  const box = root.querySelector("[data-zg-personal]");
  if (!box) return;
  const now = Date.now();
  const session = loadSession();
  const due = dueEntries(loadNotebook(), now).length;
  const streak = streakOf(loadActivity(), now);
  const plan = loadPlan();
  const day = plan ? planDayIndex(plan, now) : null;
  const resume = session !== null && session.finished !== true;
  const tryNext = graph ? readyToTry(graph, verdictsOf()) : [];
  if (!resume && due === 0 && !plan && tryNext.length === 0) {
    box.hidden = true;
    box.innerHTML = "";
    return;
  }
  const chips = [];
  if (due > 0) chips.push(`<li class="zg-pill zg-pill--warn">${esc(t("home.learn.due", { n: due }))}</li>`);
  if (streak > 0) chips.push(`<li class="zg-pill zg-pill--ok">${esc(t("home.learn.streak", { n: streak }))}</li>`);
  if (tryNext.length > 0) chips.push(`<li class="zg-pill zg-pill--accent"><a href="${esc(hrefTo("dijagnostika/", { topic: tryNext[0] }))}">${esc(t("home.personal.ready", { n: tryNext.length }))}</a></li>`);
  if (plan) {
    const at = Number.isInteger(day) ? Math.min(Math.max(day + 1, 1), 7) : 1;
    chips.push(`<li class="zg-pill zg-pill--neutral"><a href="${esc(hrefTo("plan/", { grade: plan.grade }))}">${esc(t("plan.day", { n: at }))}</a></li>`);
  }
  const action = resume
    ? `<a class="zg-btn zg-btn-primary" href="${esc(hrefTo("dijagnostika/"))}">${esc(t("diag.result.resume"))}</a>`
    : due > 0
      ? `<a class="zg-btn zg-btn-primary" href="${esc(hrefTo("greske/"))}">${esc(t("home.learn.link"))}</a>`
      : plan
        ? `<a class="zg-btn zg-btn-primary" href="${esc(hrefTo("plan/", { grade: plan.grade }))}">${esc(t("home.personal.plan"))}</a>`
        : `<a class="zg-btn zg-btn-primary" href="${esc(hrefTo("dijagnostika/", { topic: tryNext[0] }))}">${esc(t("result.unlock.try"))}</a>`;
  box.innerHTML = `<h2 class="zg-visually-hidden">${esc(t("home.personal.title"))}</h2>
    ${chips.length > 0 ? `<ul class="zg-personal-chips">${chips.join("")}</ul>` : ""}
    ${action}`;
  box.hidden = false;
}

/** What the data-driven sections say when the index could not be read. */
function failed(root) {
  root.querySelector("[data-zg-stats]").innerHTML = "";
  root.querySelector("[data-zg-grades]").innerHTML = `<li class="zg-note zg-note-bad" role="alert">${esc(t("common.error.data"))}</li>`;
}

async function main() {
  const context = initCommon();
  if (!context) return;
  const root = document.getElementById("zg-main") || document.body;
  let loaded;
  try {
    loaded = await loadIndex(context.script || currentScript());
  } catch (error) {
    root.innerHTML = markup();
    failed(root);
    console.error(error);
    return;
  }
  const redirect = rootRedirect(loaded, parseHash(location.hash));
  if (redirect) { location.replace(hrefTo(redirect.path, redirect.params)); return; }
  index = loaded;
  graph = buildIndex(index.topics, index.edges, index.aliases);
  root.innerHTML = markup();
  for (const topic of index?.topics ?? []) byId.set(topic.id, topic);
  fillLearn(root);
  fillPersonal(root);
  desktop.addEventListener("change", () => placeChain(root.querySelector("[data-zg-hero-chain]"), root));
  window.addEventListener("zg:cleared", () => { fillLearn(root); fillPersonal(root); });
  window.addEventListener("storage", (event) => {
    const changed = (keys) => event.key === null || keys.includes(event.key);
    if (changed([KEYS.notebook, KEYS.mastery, KEYS.activity, KEYS.plan])) fillLearn(root);
    if (changed([KEYS.session, KEYS.notebook, KEYS.activity, KEYS.plan, KEYS.mastery])) fillPersonal(root);
    if (index && changed([KEYS.mastery])) fill(root, index);
  });
  try {
    fill(root, index);
  } catch (error) {
    console.error(error);
    failed(root);
  }
  reveal(root);
}

main();