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
  // A result that is not the reader's own offers no way to send it anywhere.
  await expect(page.locator("[data-zg-feedback-open]")).toHaveCount(0);
  await expect(page.locator("[data-zg-feedback-panel]")).toHaveCount(0);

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
  // A demo result sends nothing anywhere: no button, no form.
  await expect(page.locator("[data-zg-feedback-open]")).toHaveCount(0);
  await expect(page.locator("[data-zg-feedback-panel]")).toHaveCount(0);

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

test("(f) obrazac za povratnu informaciju ne piše ništa u localStorage, a veza nastaje tek na klik", async ({ page }) => {
  // The whole journey first (it ends on the plan page), then the finished
  // session's result, which is where the feedback button lives.
  const s = await runJourney(page, expected, "lat");
  await page.goto(`/dijagnostika/#${expected.scopeId}&pismo=lat`);
  await expect(page.locator("h1")).toHaveText(s["diag.result.title"]);
  const open = page.locator("[data-zg-feedback-open]");
  await expect(open).toHaveText(s["feedback.open"]);

  const before = await storageEntries(page);
  await open.click();
  const panel = page.locator("[data-zg-feedback-panel]");
  await expect(panel).toBeVisible();
  expect(await storageEntries(page)).toEqual(before); // opening the form writes nothing
  await expect(panel.locator("a")).toHaveCount(0); // and no link exists before a submit click

  // The owner's mail is the first channel (O4): its button is there from the start and,
  // like the issue form, builds nothing and leaves no link until it is clicked. The click
  // itself is not driven here - it would hand the address to the mail program.
  const mail = panel.getByRole("button", { name: s["feedback.form.submit.mail"] });
  await expect(mail).toBeVisible();
  await expect(mail).toHaveAttribute("value", "mailto");
  await expect(page.locator("a[href^='mailto:']")).toHaveCount(0);

  const submit = panel.getByRole("button", { name: s["feedback.form.submit"] });
  // The two required questions stand guard: without them the form stays and says so.
  await submit.click();
  await expect(panel.getByText(s["feedback.form.required"])).toBeVisible();
  expect(await storageEntries(page)).toEqual(before);

  await panel.getByRole("radio", { name: s["feedback.role.parent"] }).check();
  await panel.getByRole("radio", { name: s["feedback.agrees.yes"] }).check();
  await panel.locator("#zg-feedback-comment").fill("Rezultat deluje ubedljivo.");

  // GitHub would bounce an anonymous browser on to /login before the address could
  // be read; the navigation stops at its first request, which is the very address
  // this site built, and nothing outside is fetched.
  await page.context().route("**/github.com/**", (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>stop</title>" }));

  const [popup] = await Promise.all([page.waitForEvent("popup"), submit.click()]);
  const url = new URL(popup.url());
  expect(url.origin + url.pathname).toBe("https://github.com/acailic/znanjograf/issues/new");
  expect(url.searchParams.get("template")).toBe("povratna-informacija.yml");
  expect(url.searchParams.get("role")).toBe("Roditelj");
  expect(url.searchParams.get("agrees")).toBe("Da");
  expect(url.searchParams.get("comment")).toBe("Rezultat deluje ubedljivo.");
  const summaryText = url.searchParams.get("summary");
  expect(summaryText).toContain(s["feedback.summary.head"]);
  expect(summaryText).not.toContain("v1."); // the summary never carries the log
  expect(url.searchParams.get("log")).toBeNull(); // without the checkbox the log stays out
  expect(await storageEntries(page)).toEqual(before); // nothing was written, not even now

  // The checkbox alone brings the answer log, into the template's own log field -
  // still nothing written here.
  await panel.locator("[data-zg-feedback-log]").check();
  const [popupWithLog] = await Promise.all([page.waitForEvent("popup"), submit.click()]);
  const withLog = new URL(popupWithLog.url()).searchParams;
  expect(withLog.get("log")).toContain("v1.");
  expect(withLog.get("summary")).not.toContain("v1.");
  expect(await storageEntries(page)).toEqual(before);
});
