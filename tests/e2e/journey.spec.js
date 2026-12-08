// tests/e2e/journey.spec.js - scenarios (a), (b), (f) and (g) of the browser pass:
// the scripted pupil's whole journey in both scripts, with a clean console and
// without horizontal overflow at 360 px.
//
// The pupil is the Node engine tests' "knows everything except exactly one set"
// pupil (helpers.js); its expected result is computed by the same engine code
// before the browser is driven, so every assertion below has an answer known
// upfront.
import { expect, test } from "@playwright/test";

import { assertNoHorizontalOverflow, STORAGE_KEYS, expectations, plain, watchConsole, zgKeys } from "./helpers.js";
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

test.describe("(h) priprema za završni ispit", () => {
  test.use({ viewport: { width: 360, height: 740 } });

  // The page itself in both scripts, and one entry into the diagnostics of an
  // exam area: the fragment names the scope, so the page offers one quick-start
  // button for it.
  test("na 360 px stranica /zavrsni/ radi u oba pisma i nema prelivanja", async ({ page }) => {
    const problems = watchConsole(page);
    const s = expected.strings;

    await page.goto("/zavrsni/#pismo=lat");
    await expect(page.locator("h1")).toHaveText(plain(s.lat["zavrsni.title"]));
    await assertNoHorizontalOverflow(page, "zavrsni (lat)");
    const firstArea = page.locator("[aria-labelledby^='zg-zavrsni-area-']").first();
    await expect(firstArea.getByRole("link", { name: s.lat["zavrsni.area.diagnose"] })).toBeVisible();

    // The topics of the area carry the pill with their real-test frequency.
    const topics = firstArea.locator("details");
    await topics.locator("summary").click();
    await expect(topics.getByText(/na testovima: \d+ put/).first()).toBeVisible();
    await topics.locator("summary").click();

    await firstArea.getByRole("link", { name: s.lat["zavrsni.area.diagnose"] }).first().click();
    await expect(page.locator("[data-zg-quick]")).toBeVisible();
    await expect(page.locator("section:has([data-zg-quick]) h2")).toHaveText(
      plain(s.lat["diag.result.scope"]).replace("${scope}", plain(s.lat["diag.scope.exam"]).replace("${name}", "Brojevi i operacije sa njima")),
    );

    // The mirror shows the same page, translated by the build — the pill included.
    await page.goto("/cir/zavrsni/#pismo=cir");
    await expect(page.locator("html")).toHaveAttribute("lang", "sr-Cyrl");
    await expect(page.locator("h1")).toHaveText(s.cyr["zavrsni.title"]);
    await assertNoHorizontalOverflow(page, "zavrsni (cyr)");
    const cirTopics = page.locator("[aria-labelledby^='zg-zavrsni-area-']").first().locator("details");
    await cirTopics.locator("summary").click();
    await expect(cirTopics.getByText(/на тестовима: \d+ пут/).first()).toBeVisible();
    await cirTopics.locator("summary").click();

    expect(problems, "the exam page must run without a console error").toEqual([]);
  });
});
