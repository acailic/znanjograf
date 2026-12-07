// tests/e2e/privacy.spec.js - scenarios (c), (d) and (e): what the site may and
// may not write into this browser. These three encode the privacy invariants of
// spec 10.5 and fail loudly if the site ever writes outside them.
//
// The seven key names are the ones site/js/storage.js declares; if storage.js
// ever renames one, the assertions here are the alarm.
import { expect, test } from "@playwright/test";

import {
  STORAGE_KEYS,
  answerAsPupil,
  expectations,
  sharedResultUrl,
  siteStrings,
  storageEntries,
  zgKeys,
} from "./helpers.js";
import { runJourney } from "./journey.js";

const expected = expectations();

test("(c) deljena veza #rezultat=… ne piše ništa u localStorage", async ({ page }) => {
  // A reader of the Latin tree always carries one stored key: the script choice
  // the first page visit writes. Everything else must stay absent.
  await page.goto("/#pismo=lat");
  await expect(page.locator("#zg-home-title")).toBeVisible();
  const before = await storageEntries(page);
  expect(Object.keys(before).sort()).toEqual([STORAGE_KEYS.prefs]);

  // The shared result renders in full - and still writes nothing.
  const s = siteStrings("lat");
  await page.goto(sharedResultUrl("/dijagnostika/", expected, { script: "lat" }));
  await expect(page.locator("h1")).toHaveText(s["diag.result.shared.title"]);
  await expect(page.locator(".zg-root h3 a")).toHaveText(expected.scripts.lat.rootNames[0]);
  await expect(page.locator(".zg-root .zg-root-meta .zg-badge")).toHaveText(s["result.root.confirmed"]);

  expect(await zgKeys(page)).toEqual([STORAGE_KEYS.prefs]);
  expect(await storageEntries(page)).toEqual(before);
});

test("(d) demo režim &demo=1 ne piše ništa u localStorage", async ({ page }) => {
  // The demo runs on the Cyrillic tree, where a plain visit writes nothing at
  // all - so any write the demo made would be visible immediately.
  const s = siteStrings("cyr");
  await page.goto(`/cir/dijagnostika/#${expected.scopeId}&demo=1`);
  await expect(page.getByText(s["diag.demo.banner"])).toBeVisible();
  expect(await zgKeys(page)).toEqual([]);

  // The demo is really played: answered as the pupil, all the way to its result.
  await answerAsPupil(page, expected, { correct: s["question.feedback.correct"], wrong: s["question.feedback.wrong"] });
  await expect(page.locator("h1")).toHaveText(s["diag.demo.result.title"]);

  expect(await zgKeys(page)).toEqual([]);
  expect(await storageEntries(page)).toEqual({});
});

test("(e) „Obriši istoriju“ briše svih sedam ključeva", async ({ page }) => {
  // The whole journey first, so that all seven keys are genuinely in use:
  // preferences, a finished run, rotation history, verdicts, the notebook,
  // active days and the started plan.
  const s = await runJourney(page, expected, "lat");
  const before = await storageEntries(page);
  expect(Object.keys(before).sort()).toEqual(Object.values(STORAGE_KEYS).sort());
  expect(JSON.parse(before[STORAGE_KEYS.notebook]).some((entry) => entry.topic === expected.missing)).toBe(true);

  // The button asks first (window.confirm); this listener answers yes.
  page.on("dialog", (dialog) => dialog.accept());
  await page.locator("[data-zg-clear]").click();

  expect(await zgKeys(page)).toEqual([]);
  expect(await storageEntries(page)).toEqual({});
  // The page heard the clearing and drew its empty state again.
  await expect(page.getByText(s["plan.empty.title"])).toBeVisible();
});
