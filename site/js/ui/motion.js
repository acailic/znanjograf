// site/js/ui/motion.js - the little motion the site allows: sections that fade in once, numbers
// that count up once, and nothing at all when the reader asks for less motion. The hidden state
// lives behind a no-preference media query in zg.css, so a reader who cannot run the observer is
// never left with invisible content.

/** True when the reader asked the system for less motion. */
export function prefersStill() {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** The eased integer between `from` and `to` at progress `t` in [0, 1]; ends exactly on `to`. */
export function steps(from, to, t) {
  const clamped = Number.isFinite(t) ? Math.min(Math.max(t, 0), 1) : 0;
  const eased = 1 - (1 - clamped) ** 3;
  return from + Math.round((to - from) * eased);
}

/** Counts `element` from zero to `to` over `duration` ms; a still reader gets the number at once. */
export function countUp(element, to, options = {}) {
  if (!element) return;
  const target = Number.isFinite(to) ? Math.round(to) : 0;
  const duration = Number.isFinite(options.duration) && options.duration > 0 ? options.duration : 900;
  if (prefersStill() || typeof requestAnimationFrame !== "function") {
    element.textContent = String(target);
    return;
  }
  const started = performance.now();
  const frame = (now) => {
    const t = duration === 0 ? 1 : (now - started) / duration;
    element.textContent = String(steps(0, target, t));
    if (t < 1) requestAnimationFrame(frame);
    else element.textContent = String(target);
  };
  requestAnimationFrame(frame);
}

/**
 * Marks each section under `root` with `zg-reveal` and shows it once it scrolls into view.
 * Without an observer, or for a still reader, everything is shown at once.
 */
export function reveal(root) {
  if (!root || typeof root.querySelectorAll !== "function") return;
  const sections = [...root.querySelectorAll("[data-zg-reveal]")];
  if (sections.length === 0) return;
  const show = (section) => section.classList.add("zg-reveal-in");
  if (prefersStill() || typeof IntersectionObserver !== "function") {
    for (const section of sections) show(section);
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      show(entry.target);
      observer.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.1 });
  for (const section of sections) {
    section.classList.add("zg-reveal");
    observer.observe(section);
  }
}