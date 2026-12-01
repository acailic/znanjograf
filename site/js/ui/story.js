// site/js/ui/story.js - one real diagnosis walked down the spine and back up: five beats over a
// chain of stations. On a wide screen the beat follows the scroll through a pinned stage; on a
// narrow screen and for a reader who asked for less motion the same beats are reached with the
// buttons, and the stage stops pinning. The step control is always present, so scrolling is
// never the only way through.

import { esc, t } from "../common.js";
import { prefersStill } from "./motion.js";

const BEATS = 5;

/** The section: heading, pinned stage, the written chain and the step control. */
export function storyMarkup() {
  return `<section class="zg-band zg-band--warm zg-story" data-zg-story aria-labelledby="zg-story-title">
  <div class="zg-wrap">
    <h2 class="zg-subtitle" id="zg-story-title">${esc(t("home.story.title"))}</h2>
    <p class="zg-lead">${esc(t("home.story.lead"))}</p>
    <p><span class="zg-pill zg-pill--neutral">${esc(t("home.story.example"))}</span></p>
    <div class="zg-story-stage" data-zg-story-stage>
      <div class="zg-story-pin">
        <ol class="zg-story-chain" data-zg-story-chain aria-label="${esc(t("home.story.chain"))}"></ol>
        <p class="zg-story-caption" data-zg-story-caption aria-live="polite"></p>
      </div>
    </div>
    <div class="zg-story-controls">
      <button type="button" class="zg-btn zg-btn-secondary" data-zg-story-prev>${esc(t("home.story.prev"))}</button>
      <span class="zg-story-dots" data-zg-story-dots role="group" aria-label="${esc(t("home.story.steps"))}"></span>
      <button type="button" class="zg-btn zg-btn-secondary" data-zg-story-next>${esc(t("home.story.next"))}</button>
    </div>
  </div>
</section>`;
}

/** Wires the beats into the section for the given slice; a slice with fewer than two topics draws nothing. */
export function mountStory(section, slice) {
  if (!section || !slice || slice.spine.length < 2) return null;
  const chain = section.querySelector("[data-zg-story-chain]");
  const caption = section.querySelector("[data-zg-story-caption]");
  const stage = section.querySelector("[data-zg-story-stage]");
  const dots = section.querySelector("[data-zg-story-dots]");
  const prev = section.querySelector("[data-zg-story-prev]");
  const next = section.querySelector("[data-zg-story-next]");
  if (!chain || !caption || !stage || !dots || !prev || !next) return null;

  const byId = new Map(slice.nodes.map((node) => [node.id, node]));
  const spine = slice.spine.map((id) => byId.get(id) ?? { id, name: id, grade: null });
  const root = spine[0];
  const end = spine[spine.length - 1];
  const grade = (topic) => (Number.isInteger(topic.grade) ? t("common.grade.n", { n: topic.grade }) : "");

  chain.innerHTML = spine.map((topic) => {
    return `<li class="zg-story-step"><span class="zg-story-name">${esc(topic.name)}</span><span class="zg-pill zg-pill--neutral">${esc(grade(topic))}</span></li>`;
  }).join("");

  const captions = [
    t("home.story.step.1", { name: end.name, grade: grade(end) }),
    t("home.story.step.2", { name: end.name }),
    t("home.story.step.3", { count: spine.length }),
    t("home.story.step.4", { name: root.name, grade: grade(root) }),
    t("home.story.step.5", { count: spine.length }),
  ];

  dots.innerHTML = Array.from({ length: BEATS }, (_, at) => {
    return `<button type="button" class="zg-story-dot" data-zg-story-dot="${at}" aria-label="${esc(t("home.story.dot", { n: at + 1 }))}"></button>`;
  }).join("");

  let beat = -1;
  const setBeat = (value) => {
    const clamped = Math.min(Math.max(Math.trunc(value) || 0, 0), BEATS - 1);
    if (clamped === beat) return;
    beat = clamped;
    section.dataset.beat = String(beat);
    caption.textContent = captions[beat];
    const items = [...chain.children];
    for (const [at, item] of items.entries()) {
      const isEnd = at === items.length - 1;
      const isRoot = at === 0;
      item.classList.toggle("is-path", beat >= 2);
      item.classList.toggle("is-miss", beat === 1 && isEnd);
      item.classList.toggle("is-now", (beat <= 1 && isEnd) || (beat === 3 && isRoot) || (beat >= 4 && isEnd));
    }
    prev.disabled = beat === 0;
    next.disabled = beat === BEATS - 1;
    for (const dot of dots.children) {
      const at = Number(dot.dataset.zgStoryDot);
      dot.setAttribute("aria-current", at === beat ? "true" : "false");
    }
  };
  prev.addEventListener("click", () => setBeat(beat - 1));
  next.addEventListener("click", () => setBeat(beat + 1));
  dots.addEventListener("click", (event) => {
    const dot = event.target.closest?.("[data-zg-story-dot]");
    if (dot) setBeat(Number(dot.dataset.zgStoryDot));
  });

  const still = prefersStill();
  section.classList.toggle("zg-story-flat", still);
  const measure = () => {
    if (section.classList.contains("zg-story-flat")) return;
    const rect = stage.getBoundingClientRect();
    const span = rect.height - window.innerHeight;
    if (span <= 0) return;
    const progress = Math.min(Math.max(-rect.top / span, 0), 0.999);
    setBeat(Math.floor(progress * BEATS));
  };
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      measure();
    });
  };
  if (!still) {
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
  }
  setBeat(0);
  return { setBeat };
}