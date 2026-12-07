// tests/e2e/helpers.js - the scripted pupil's expectations and the small test
// toolbox around them.
//
// The expectations (question sequence, expected result, string tables of both
// scripts) come from engine.mjs, run as a real `node` subprocess of the SAME
// engine code the browser runs (tests/node/helpers.js + site/js/engine). The
// browser test then drives the real UI and holds it to that answer sheet: the
// page must ask exactly the question the engine in Node expects next, and every
// answer must get the verdict the pupil's knowledge predicts.
//
// Everything here reads the built site in _site/ - the very files `python3 -m
// zg serve` puts in front of the browser.

import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect } from "@playwright/test";

const here = dirname(fileURLToPath(import.meta.url));

// The seven keys of site/js/storage.js. The privacy scenarios fail loudly if
// this list ever drifts from what storage.js declares.
export const STORAGE_KEYS = Object.freeze({
  session: "zg.session.v1",
  history: "zg.history.v1",
  prefs: "zg.prefs.v1",
  mastery: "zg.mastery.v1",
  notebook: "zg.notebook.v1",
  activity: "zg.activity.v1",
  plan: "zg.plan.v1",
});

let cached = null;

/** The expected run of the scripted pupil, computed once per worker by engine.mjs. */
export function expectations() {
  if (!cached) {
    cached = JSON.parse(execFileSync(process.execPath, [join(here, "engine.mjs")], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }));
  }
  return cached;
}

/** The strings.js of the built tree (`lat` or `cyr`) the server is showing. */
export function siteStrings(script) {
  return expectations().strings[script];
}

/** `${name}` filled in, the same rule as fill() in site/js/common.js. */
export function t(strings, key, params) {
  const template = strings[key];
  if (typeof template !== "string") throw new Error(`no string ${key}`);
  if (!params) return template;
  return template.replace(/\$\{([a-z][A-Za-z0-9]*)\}/g, (name, param) => (param in params ? String(params[param]) : name));
}

/** The text an HTML string shows, tags dropped. */
export const plain = (html) => String(html).replace(/<[^>]+>/g, "");

// ----- storage, console, layout ---------------------------------------------------------

/** Everything localStorage holds, as { key: value }. */
export async function storageEntries(page) {
  return page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
}

/** The zg.* keys only - everything the site may ever write. */
export async function zgKeys(page) {
  return page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith("zg.")).sort());
}

/** Collects every console error and uncaught page error of the page. */
export function watchConsole(page) {
  const problems = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`[console.error] ${message.text()}`);
  });
  page.on("pageerror", (error) => problems.push(`[pageerror] ${error.message}`));
  return problems;
}

/** No page may be wider than its window: `label` names the screen in the failure. */
export async function assertNoHorizontalOverflow(page, label) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  // One pixel of grace for sub-pixel rounding of scrollWidth in some engines.
  expect(overflow, `${label}: the page overflows its window horizontally by ${overflow}px`).toBeLessThanOrEqual(1);
}

// ----- driving the diagnosis ------------------------------------------------------------

/**
 * The question the page has on screen, read through the real UI: every rendered
 * question carries its id in the report link. The engine in the browser and the
 * engine in Node must agree on which question comes next - anything else is a
 * desync and fails here, before a wrong answer gets recorded.
 */
async function questionOnScreen(page, wantedId) {
  const report = page.locator("[data-zg-question] a.zg-report");
  await expect(report, "the next question never reached the screen").toBeVisible();
  const href = await report.getAttribute("href");
  const onScreen = new URL(href).searchParams.get("title").replace(/^\[zadatak\]\s*/, "");
  expect(onScreen, "the page asks a different question than the engine in Node expects").toBe(wantedId);
}

/**
 * Answers every question of the expected run through the real controls - the
 * numeric ones typed and submitted, the choice ones clicked - and takes the
 * "Dalje" button after each verdict. `verdicts` are the exact feedback strings
 * of the script under test; every answer asserts its verdict. With `measure`,
 * every question screen is checked for horizontal overflow while it is up.
 */
export async function answerAsPupil(page, expected, verdicts, { measure = false } = {}) {
  for (const [at, event] of expected.log.entries()) {
    await questionOnScreen(page, event.questionId);
    if (measure) await assertNoHorizontalOverflow(page, `dijagnostika: pitanje ${at + 1}`);
    if (event.kind === "choice") {
      await page.locator(`[data-zg-question] [data-zg-choice="${event.choiceId}"]`).click();
    } else {
      const input = page.locator("[data-zg-question] input[name=answer]");
      await input.fill(event.value);
      await page.locator("[data-zg-question] form button[type=submit]").click();
    }
    await expect(page.locator("[data-zg-feedback] .zg-feedback-verdict"), `question ${event.questionId} should have been ${event.correct ? "right" : "wrong"}`).toHaveText(event.correct ? verdicts.correct : verdicts.wrong);
    await page.locator("[data-zg-feedback] [data-zg-next]").click();
  }
}

// ----- the shared result link -----------------------------------------------------------

/** The `#rezultat=…` address of the expected run, the way the site's own share builds it. */
export function sharedResultUrl(path, expected, { script } = {}) {
  return `${path}#rezultat=${encodeURIComponent(expected.shared)}${script ? `&pismo=${script}` : ""}`;
}
