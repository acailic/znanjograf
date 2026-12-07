// tests/e2e/journey.js - the core pupil journey every script of the site must
// survive: home page -> diagnostics of the scripted pupil's scope -> answer as
// the pupil -> result -> wrong-answer notebook -> seven-day plan. The journey
// asserts the expected result of the scripted pupil (known upfront, computed by
// the same engine the browser runs) and, on request, that no screen overflows a
// 360 px window.
import { expect } from "@playwright/test";

import { answerAsPupil, assertNoHorizontalOverflow, plain, t } from "./helpers.js";

/**
 * Runs the whole journey on `page` in `script` ("lat" or "cyr") and asserts
 * every screen of it. The Cyrillic journey starts on the Latin tree with
 * `pismo=cir`, the way a link shared between scripts arrives, and the site
 * itself moves to the mirror. Returns the strings of the script, so a caller
 * can continue where the journey stops (the started plan, for instance).
 */
export async function runJourney(page, expected, script, { measure = false } = {}) {
  const s = expected.strings[script];
  const names = expected.scripts[script];
  const pismo = script === "cyr" ? "pismo=cir" : "pismo=lat";

  // 1. home page (with pismo=cir the site itself redirects to the mirror tree)
  await page.goto(`/#${pismo}`);
  await expect(page.locator("#zg-home-title")).toHaveText(plain(s["home.titleHtml"]));
  if (measure) await assertNoHorizontalOverflow(page, "početna stranica");

  // 2. diagnostics of the scripted pupil's scope: the fragment names the topic,
  //    so the page offers one quick-start button for it
  await page.goto(`/dijagnostika/#${expected.scopeId}&${pismo}`);
  await expect(page.locator("[data-zg-quick]")).toHaveText(s["diag.start"]);
  if (measure) await assertNoHorizontalOverflow(page, "dijagnostika: izbor opsega");
  await page.locator("[data-zg-quick]").click();

  // 3. answer as the pupil, question by question through the real controls
  await answerAsPupil(page, expected, { correct: s["question.feedback.correct"], wrong: s["question.feedback.wrong"] }, { measure });

  // 4. the result: the root the pupil's gap must produce, its repair path, the tallies
  await expect(page.locator("h1")).toHaveText(s["diag.result.title"]);
  const resultBox = page.locator("[data-zg-result]");
  await expect(resultBox.locator(".zg-root")).toHaveCount(expected.roots.length);
  const firstRoot = resultBox.locator(".zg-root").first();
  await expect(firstRoot.locator("h3 a")).toHaveText(names.rootNames[0]);
  await expect(firstRoot.locator(".zg-root-meta .zg-badge")).toHaveText(s["result.root.confirmed"]);
  const missedOnScreen = await firstRoot.locator(".zg-missed .zg-missed-report a.zg-report").evaluateAll((links) =>
    links.map((link) => new URL(link.href).searchParams.get("title").replace(/^\[zadatak\]\s*/, ""))
  );
  expect(missedOnScreen).toEqual(expected.roots[0].missed);
  await expect(resultBox.locator(".zg-chain-name a")).toHaveText(names.pathNames);
  const counts = expected.counts;
  await expect(resultBox.locator(".zg-counts dd")).toHaveText([counts.mastered, counts.shaky, counts.weak, counts.inferred, counts.untested].map((n) => String(n)));
  if (measure) await assertNoHorizontalOverflow(page, "rezultat dijagnostike");

  // 5. the wrong-answer notebook holds every missed question of the run
  await page.getByRole("link", { name: s["diag.result.notebook"] }).click();
  await expect(page.locator("h1")).toHaveText(s["notebook.title"]);
  const deleteIds = await page.locator(".zg-entry [data-zg-delete]").evaluateAll((buttons) => buttons.map((button) => button.getAttribute("data-zg-delete")));
  expect([...deleteIds].sort()).toEqual(expected.missedIds);
  const eyebrowNames = await page.locator(".zg-entry .zg-eyebrow a").allTextContents();
  expect([...eyebrowNames].sort()).toEqual(names.missedEntryTopicNames);
  if (measure) await assertNoHorizontalOverflow(page, "sveska za vežbanje");

  // 6. the plan of the root topic's grade proposes the weak topics, then starts
  await page.locator("#zg-header nav").getByRole("link", { name: s["nav.plan"] }).click();
  await expect(page.locator("h1")).toHaveText(s["plan.pick.title"]);
  if (measure) await assertNoHorizontalOverflow(page, "plan: izbor razreda");
  await page.getByRole("link", { name: t(s, "home.grades.link", { n: expected.grade }) }).click();
  await expect(page.locator(".zg-plan-topic-name a")).toHaveText(names.planTopicNames);
  if (measure) await assertNoHorizontalOverflow(page, "plan: predlog");
  await page.getByRole("button", { name: s["plan.start"] }).click();
  await expect(page.locator(".zg-plan-topic-name a")).toHaveText(names.planTopicNames);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("zg.plan.v1") ?? "null"));
  expect(stored?.grade).toBe(expected.grade);
  expect(stored?.done).toEqual({});
  if (measure) await assertNoHorizontalOverflow(page, "plan: započet");

  return s;
}
