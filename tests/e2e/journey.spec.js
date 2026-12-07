// tests/e2e/journey.spec.js - scenarios (a), (b), (f) and (g) of the browser pass:
// the scripted pupil's whole journey in both scripts, with a clean console and
// without horizontal overflow at 360 px.
//
// The pupil is the Node engine tests' "knows everything except exactly one set"
// pupil (helpers.js); its expected result is computed by the same engine code
// before the browser is driven, so every assertion below has an answer known
// upfront.
import { expect, test } from "@playwright/test";

import { STORAGE_KEYS, expectations, watchConsole, zgKeys } from "./helpers.js";
import { runJourney } from "./journey.js";

const expected = expectations();

test("(a) latinična tura: početna, dijagnostika, rezultat, sveska, plan", async ({ page }) => {
  const problems = watchConsole(page); // (f) for the Latin journey

  await runJourney(page, expected, "lat");

  // After the journey the browser holds everything the site can store, and the
  // notebook and the verdicts say what the engine said they would.
  expect(await zgKeys(page)).toEqual(Object.values(STORAGE_KEYS).sort());
  const notebook = JSON.parse(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEYS.notebook));
  expect(notebook.map((entry) => entry.questionId).sort()).toEqual(expected.missedIds);
  const mastery = JSON.parse(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEYS.mastery));
  expect(mastery[expected.missing]?.status).toBe("weak");
  expect(mastery[expected.roots[0].id]?.status).toBe("weak");

  expect(problems, "the Latin journey must run without a console error").toEqual([]);
});

test("(b) tura na ćirilici (pismo=cir): iste stranice, ista putanja", async ({ page }) => {
  const problems = watchConsole(page); // (f) for the Cyrillic journey

  await runJourney(page, expected, "cyr");
  await expect(page.locator("html")).toHaveAttribute("lang", "sr-Cyrl");

  // The journey through the mirror stores everything the Latin one does, with
  // the script choice kept from the fragment that started it.
  expect(await zgKeys(page)).toEqual(Object.values(STORAGE_KEYS).sort());
  const prefs = JSON.parse(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEYS.prefs));
  expect(prefs.script).toBe("cyr");

  expect(problems, "the Cyrillic journey must run without a console error").toEqual([]);
});

test.describe("(g) uzak ekran", () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test("na 360 px nijedan stran ture nema horizontalno prelivanje", async ({ page }) => {
    await runJourney(page, expected, "lat", { measure: true });
  });
});
