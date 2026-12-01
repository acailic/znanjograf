# Site Parity with math.pansgo.com — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Date:** 2026-12-01
**Status:** implementation in progress. The approved S0 code is present in commits; S1 implementation and automated gates are complete, with live browser verification still pending. S2 and S3 wait for the decisions in §7.
**Goal:** every function of the inspiration site is adopted, adapted to Znanjograf's scope, deferred with a trigger, or declined with a reason. This is functional parity where it fits the spec — not a clone. No text, data or code is copied from the inspiration or from `cn-math-taxonomy`.

**Sources for the inventory:** the archived [site-features description](https://github.com/xiaoyang111222/cn-math-taxonomy/blob/main/docs/site-features.md), the live pages fetched 2026-12-01 (`/`, `/explore/`, `/diagnose/`, `/tree/`, `/children/`, `/wrongbook/`, `/finals/`, `/plan/`, `/kp/`, `/kp/math`, `/goods/`), and the gap analysis in [`2026-11-28-poredjenje-cn-math-taxonomy.md`](../specs/2026-11-28-poredjenje-cn-math-taxonomy.md) §7–8. The interactive scripts of the inspiration were not run; only public HTML and its official description were read.

**Spec:** [`2026-11-26-znanjograf-design.md`](../specs/2026-11-26-znanjograf-design.md) §10.5–10.7, §12, §15; [`2026-12-01-product-review.md`](2026-12-01-product-review.md) (quality comes before new UI); `AGENTS.md`.

## Global constraints

- **Privacy first.** No accounts, no backend, no analytics. Answers, verdicts and plans stay in `localStorage`. A URL or a share image never carries a child's name, answer or session token unless the child explicitly shares the result link.
- **Static, no CDN.** New dependencies are vendored under `site/vendor/` with their licence; Python stays standard-library only. A QR encoder, if approved, is MIT and local.
- **Two scripts.** Latin is the source of truth; every new page gets a shell in `site/` and the build mirrors it under `cir/` (`zg/build.py:49-69`). Nothing hand-written in Cyrillic.
- **UI strings only in `site/js/strings.js`**, Serbian Latin, placeholders as `${name}`. No user-visible sentence in a page module, a template literal or a generated HTML file outside the build's recorded exceptions.
- **Accessibility is part of done.** No status communicated by colour alone; keyboard focus moves to a changed heading; 320 px, 200 % text, print, axe-core and reduced motion are checked. The known limitation in `docs/pristupacnost.md` (map status is colour-only) must not be copied into new views.
- **One file, one owner.** Shared seam files (`site/js/common.js`, `site/js/strings.js`, `site/css/zg.css`, `tests/node/urls.test.js`, `tests/node/strings.test.js`) are wired by one coordinator per phase; parallel agents write only their own modules. Another session shares this tree — run `git status` before staging and add files by name.
- **Gates.** `python3 -m zg all`, `node --test "tests/node/**/*.test.js"`, `python3 -m unittest discover -s tests -q`, `python3 -m zg build --check` green before every commit. No hard-typed counts; numbers come from `zg report` / `zg status`.
- **Content quality precedes reach.** New UI may merge while the P0 content gates run, but no readme, release or public “verified” claim goes out before `zg status` is clean.

## 1. Current state (verify before starting)

Each page is an HTML shell plus an ES module; `zg build` copies `site/` and writes the data bundles, so a new page needs no build change unless it is generated.

| Route | Module | What is already there |
|---|---|---|
| `/` | `site/js/pages/home.js` | Pitch, three steps, stat cards from the index, grade cards, local “Vaše učenje” (due, active, mastered, streak), weak/shaky list, plan link. The activity heatmap is in flight (S0.2); no quick-start example yet. |
| `/mapa/` | `site/js/pages/map.js` | Search, grade/area filters, grouped list, graph around a topic, detail with summary, mastery criteria, outcomes, sample and full bank, prerequisite/dependent reasons, ledger checks, mastery colours, legend, teacher-review note, report link. The explorer slice landed in `d80fcab` (1 Dec): pan/zoom/fit, depth 1/2/3/all, hard/soft filter, root-chain highlight, hover card and keyboard (`site/js/explore.js`). |
| `/dijagnostika/` | `site/js/pages/diagnose.js` | Scope by topic, unit (`jedinica`), grade exit topics or whole grade; resume; block ceiling; result with roots, path list, shaky topics, counts, outcomes; print, JSON export and session share link. Topic picker has no search. Result path is a list, not yet a chain graph. |
| `/greske/` | `site/js/pages/notebook.js` | Active/due/graduated notebook, two-right retests, graduation, print with answer key. |
| `/razred/` | `site/js/pages/grade.js` | Units and topics, question counts, mastery dots, grade progress, grade diagnosis/map/teacher-sheet links. Per-unit bars are in flight (uncommitted `grade.js`, `ui/mastery.js`). |
| `/plan/` | `site/js/pages/plan.js` | Six days of weak/shaky topics of the grade and below, prerequisites first; day seven is notebook retest; stored locally. |
| `/o-projektu/` | `site/js/pages/about.js` | Privacy, limitations, backup export/import for one local profile, clear history. No multiple profiles. |
| `/pregled/` | `site/js/pages/review.js` | Printable teacher review sheet per grade. |
| Header | `site/js/common.js:250` | Four items: Mapa, Dijagnostika, Sveska grešaka, O projektu. Script switch and clear-history are in the chrome. |

Already ahead of the inspiration and not to be regressed: dual script with a generated mirror, alias resolution, local KaTeX, dark mode through `prefers-color-scheme`, no CDN, prints, and the privacy model.

As of 1 Dec the map explorer, activity heatmap, per-unit bars, result chain and report links are committed (`d80fcab`, `cf81657`, `8e5877a`). S1 adds the public catalogue and reachability work described below. Re-measure before starting; if a task already landed, verify and tick it instead of rebuilding it.

**Implementation checkpoint (2026-12-01):** S1.1–S1.5 are implemented. `node --test "tests/node/**/*.test.js"` (305 tests), `python3 -m unittest discover -s tests -q` (761 tests), `python3 -m zg all`, and `python3 -m zg build --check` pass. The build emits the catalogue in both scripts and adds per-grade question counts to the index. Live browser verification is pending: BrowserOS had no browser profile/window, and the UI-test runner returned HTTP 429 from its model provider. Do not mark the visual acceptance criteria complete until a browser pass is recorded.

## 2. Parity verdict

Every visible function of the inspiration, with a decision. “Have” means no work beyond verification; “adapt” means the function stays but takes Znanjograf's shape; “defer” names a trigger; “decline” gives the reason.

| Inspiration | Znanjograf today | Verdict | Work |
|---|---|---|---|
| Home: pitch, three steps, computed counters, grade cards | `home.js` | have | verify only |
| Home: today's study, local blind spots, streak | `home.js`, `learn.js`, spec §10.7 | have | S0.2 adds the activity heatmap |
| Explore: search, filters, grouped list | `map.js` | have | grouped by grade/unit instead of book/chapter |
| Explore: local graph, depth 1/2/3/all, hard/soft, pan/zoom/fit, hover, keyboard | `map.js`, `explore.js` (landed in `d80fcab`) | have | S0.1 verifies |
| Explore: detail with mastery, outcomes, sample, prerequisites/dependents | `map.js` | have | verify |
| Diagnose: scope topic/unit/grade/full, resume, block ceiling | `diagnose.js` | have | verify |
| Diagnose: search inside scope picker | — | adapt | S1.3 |
| Result: roots, path, shaky, counts, outcomes | `diagnose.js`, `ui/result.js` | have | verify |
| Result: repair path as a graph | text list only | adapt | S0.4 |
| Result: print, JSON export, share link | `strings.js:294` | have | S2.2 verifies print with the graph |
| Result: share image with QR | — | defer/decide | S2.1; QR is an owner decision |
| Skill tree (current grade lit by mastery) | `/razred/` + mastery dots + progress; unit bars in S0.3 | adapt | S3.2 adds a “continue” card and nav; no duplicate page |
| Child profiles (local, multiple children) | one local profile, backup file | defer/decide | S3.1; local-only if approved, no cloud |
| Wrongbook | `/greske/` | have | verify |
| Finals 7-day plan | `/plan/` | have | verify |
| Improvement plan (weak/shaky + due retests, prerequisites first) | `/plan/` covers weak/shaky and prerequisites; due retests are day 7 | adapt | leave as spec §10.7 unless user testing asks for interleaving |
| Knowledge-point index | — | adapt | S1.2 `/indeks/` |
| Per-topic static pages | hash deep links + map detail | defer/decide | S3.3; only if stable URLs or no-JS indexing matter |
| PWA / offline | none; spec §15 excludes a service worker | defer | S4 trigger |
| Accounts, cloud sync | none; privacy model | decline | — |
| Textbook-edition mappings | program-based topics | defer | owner decision, data work, not site |
| “Study goods” (commerce) | — | decline | no commerce or affiliate content |
| Daily English sentence | — | decline | one subject |
| External IQ-test promotion | — | decline | not ours, and not part of the diagnostic |
| More subjects / high school | subject flag exists in data but one subject | decline now | keep the door open with `subject` |
| Legacy hash links and aliases | aliases in `data.js`; root hash is not redirected | adapt | S1.4 |
| Dark mode, no CDN, local fonts | `zg.css:7,36`; vendored KaTeX | have | verify |
| Printable teacher list | `/pregled/` | have | verify |
| Demo/quick-start link | — | adapt | S1.5 computed example, never a fake result |

## 3. Phase S0 — finish the approved visual slice

No new owner decision. Each task ends in its own commit. Files shared by tasks (`strings.js`, `zg.css`, `tests/node/strings.test.js`) are changed by one owner in task order.

### S0.0 Re-measure and protect the tree

- [ ] `git status` and `git log --oneline -5`; identify in-flight files (on 1 Dec: the activity heatmap and per-unit bars) and leave the other session's `data/` and `docs/` changes untouched. Do not stage another owner's files.
- [ ] `node --test "tests/node/**/*.test.js"`, `python3 -m unittest discover -s tests -q`, `python3 -m zg all`, `python3 -m zg build --check`.
- [ ] Serve `_site` on `http://127.0.0.1:8765/`, open `/mapa/` in both scripts, and screenshot the graph before changing it. After transient module errors, reload cache-free.

### S0.1 Verify the landed map explorer

**Status:** landed in `d80fcab` (1 Dec). If the commit is present, verify and tick; do not reimplement. If it is not, land it first.
**Files:** `site/js/explore.js`, `site/js/pages/map.js`, `site/js/common.js`, `site/js/strings.js`, `site/css/zg.css`, `tests/node/explore.test.js`, `tests/node/urls.test.js`.
**Do:** verify depth (`dubina=1|2|3|sve`), edge filter (`grane=cvrste|sve`), zoom/fit, hover/focus card, neighbour focus, root-chain highlight, the >60-topic list fallback, and hash round-trips through `parseHash`/`formatHash`. Confirm every node has an accessible name and every control a label.
**Done when:** keyboard-only selection and zoom work; the fragment survives a reload; both scripts; 320 px has no horizontal scroll; the tests pass; the commit is in history.

### S0.2 Home activity heatmap

**Status:** landed in `cf81657` (1 Dec). Verify the calendar against the current acceptance criteria; do not fork a second heatmap module.
**Files:** `site/js/ui/activity.js`, `site/js/learn.js` (`activityCalendar`), `site/js/pages/home.js`, `site/css/zg.css`, `site/js/strings.js`, `tests/node/learn.test.js`.
**Do:** the last 370 local days from `zg.activity.v1` are drawn as weeks × weekdays. The pure `activityCalendar(activity, now)` returns days, weeks, streak, active days, month labels and per-month counts. The summary and the monthly table give the same information in words; the calendar is not the only carrier of meaning; cells have a date title and the legend says “Manje / Više”. Empty storage shows the existing invitation, not an empty grid.
**Done when:** the calendar matches `streakOf`/`markActivity`, is correct across month/year boundaries and DST (calendar days, not 24 h), prints sensibly, and the pure calendar has a node test.

### S0.3 Per-unit mastery bars on `/razred/`

**Status:** landed in `cf81657` (1 Dec). Verify the bars against the current acceptance criteria; do not fork a second bar component.
**Files:** `site/js/pages/grade.js`, `site/js/ui/mastery.js`, `site/css/zg.css`, `site/js/strings.js`, `tests/node/overview.test.js` or a new mastery test.
**Do:** for each unit, show mastered / shaky / weak / untested counts as a stacked bar plus text numbers and labels. Use the existing `countsOf`/`verdictsOf` logic; do not add a second counting rule. Each bar links to the unit diagnosis (`dijagnostika/` with `grade` + `jedinica`). The bar is supplementary: the text counts are the accessible source. Empty storage shows “Pokrenite dijagnostiku razreda”.
**Done when:** counts agree with the grade progress and the map legend; no colour-only status; the page keeps its heading focus behaviour; 320 px wraps.

### S0.4 Result repair path as a chain

**Status:** landed in `8e5877a` (1 Dec). Verify the chain against the current acceptance criteria.
**Files:** `site/js/ui/result.js`, `site/js/pages/diagnose.js`, `site/js/layout.js` or `site/js/explore.js` (reuse, do not fork), `site/css/zg.css`, `site/js/strings.js`, `tests/node/result.test.js`.
**Do:** draw the root → repair path → target chain as an SVG; the root gets a text badge “najverovatniji koren” and a distinct outline; hard edges solid, soft dashed; nodes are focusable with names and open the topic. Keep the existing text path list as the accessible version and above the graph in reading order. The graph is derived from the existing result object, so share links and the JSON export keep their shape.
**Done when:** the text list alone still conveys the result; print shows the chain in black and white; 320 px; both scripts; result tests pass.

### S0.5 Report a mistake from a question and from the result

**Status:** landed in `8e5877a` (1 Dec). Verify the report links against the current acceptance criteria.
**Files:** `site/js/common.js` (add `issueUrl({ template, title })`), `site/js/pages/map.js` (reuse it), `site/js/ui/question.js`, `site/js/pages/diagnose.js`, `site/js/strings.js`, `tests/node/question.test.js`.
**Do:** put a “Prijavi grešku” link next to the question card and each missed question in the result. The URL is the GitHub issue form `pogresan-zadatak.yml` with a title `[<question id>] <grade>. razred`; it carries no answer, no selected option, no session and no name. Refactor the map's existing link so there is one URL builder.
**Done when:** the link exists in both views, the template opens with the title, and a test asserts the URL contains the id and grade and nothing from the child's response.

**Phase exit:** all five tasks committed; `node --test`, Python tests, `zg all`, `build --check` green; the visual slice is no longer uncommitted; the browser pass is recorded in the commit message or a short note in `docs/pristupacnost.md` if new a11y limits are found.

## 4. Phase S1 — reachable pages and a public catalogue

S1 may run parallel to the content P0 gates; it does not change authored `data/`. Its index schema now includes generated per-grade question counts. The implementation is present; the final responsive and keyboard browser pass remains open.

### S1.1 Navigation for the existing pages

**Files:** `site/js/common.js`, `site/js/strings.js`, `site/css/zg.css`, `tests/node/urls.test.js`.
**Do:** extend `NAV` to: Mapa, Dijagnostika, Razredi, Indeks, Sveska grešaka, Plan, O projektu. Keep `aria-current` and the script switch. Let the row wrap instead of clipping; check the header at 320 px and with 200 % text. Labels: `nav.grade`, `nav.catalog`, `nav.plan`.
**Done when:** every page highlights itself, no horizontal scroll, focus order unchanged, both scripts.

### S1.2 `/indeks/` — the public catalogue

**Files:** new `site/indeks/index.html` (copy the shell pattern from `site/razred/index.html`), new `site/js/pages/catalog.js`, new pure `site/js/catalog.js`, `site/css/zg.css`, `site/js/strings.js`, new `tests/node/catalog.test.js`, `tests/node/urls.test.js`.
**Do:** load `podaci/index.<script>.json` and group topics by grade, then by `unit` (the program theme — Znanjograf's analogue of the inspiration's book/chapter). Each grade heading shows topic and question counts from the index; each topic links to `mapa/#<id>`, `dijagnostika/#<id>` and its grade page. Show the local mastery dot *with* a text status, not colour alone. A search box filters across topic and unit names using the existing `searchKey` fold (diacritics and script). The URL carries `#razred=N` and `#q=...` so a filtered list can be shared. Without storage the page is a catalogue, not a dashboard.
**Done when:** the pure model is tested (grouping, counts, alias, search by Latin/Cyrillic/diacritic-free input, empty index); both scripts; 320 px; no data request beyond the index; a keyboard user can reach every topic.

### S1.3 Topic search in the diagnosis scope picker

**Files:** `site/js/pages/diagnose.js`, `site/js/strings.js`, a pure filter helper in `site/js/catalog.js` or `site/js/overview.js`, `tests/node/catalog.test.js`.
**Do:** add a search field above the topic picker. Filter the option list by folded name and unit; keep the current selection if it still matches; show “Nema tema koje odgovaraju pretrazi” otherwise. The field has a label and the count of matches is announced with `aria-live` without stealing focus from the field.
**Done when:** choosing a filtered topic still writes the same `#<id>` scope; keyboard only; both scripts.

### S1.4 Root hash redirects

**Files:** `site/js/common.js` or `site/js/pages/home.js`, `tests/node/urls.test.js`.
**Do:** when the site root is opened with a fragment that is a topic id (`#mat-…`, including an alias), replace the location with `mapa/#mat-…` and preserve `pismo`. Also map `#razred=N` to `razred/#razred=N`. Do not redirect arbitrary text. The redirect happens before the page draws.
**Done when:** old/shared links land on the map or grade page; the script switch survives; aliases resolve on the map as today; tests cover both directions.

### S1.5 Quick-start example on home

**Files:** `site/js/pages/home.js`, a pure `demoTopic` helper in `site/js/catalog.js`, `site/css/zg.css`, `site/js/strings.js`, `tests/node/catalog.test.js`.
**Do:** after the index loads, pick one topic to try: among the highest grade in the index, the topic with the most hard ancestors (a tie goes to the earlier index order). Label it “Probaj primer: <name>” and link to `dijagnostika/#<id>`. It is an honest entry into the diagnosis, not a simulated or pre-filled result.
**Done when:** the choice is deterministic and tested; the link works in both scripts; no topic is hard-coded.

**Phase exit:** new catalogue and nav live in both scripts; the diagnosis scope can be searched; root hashes work; all gates green.

## 5. Phase S2 — result sharing (after the owner decision)

### S2.1 Result share image

**Files:** new `site/js/ui/share-image.js` (pure layout + a thin canvas renderer), `site/js/pages/diagnose.js`, `site/js/strings.js`, `site/css/zg.css`, `tests/node/share-image.test.js`, optionally `site/vendor/qrcode/` + licence.
**Do:** draw a 1080×1920 PNG in the browser: site name, scope (“5. razred, jedinica Razlomci”), date, mastered/shaky/weak/untested counts, up to three weakest topic names, up to two roots, and the site address. It contains no child name, no question text, no answer, no selected option, no session token. Desktop shows a modal with a download; mobile offers the image for long-press saving. A text alternative next to the button summarises what the image says. QR is added only if the owner approves it; if so, use a vendored MIT encoder with its licence, never a CDN. The canvas colours are fixed light-on-dark-safe values that meet contrast; the Cyrillic mirror uses Cyrillic strings.
**Done when:** the layout is tested for the no-personal-data invariant and the right counts; the file downloads with a dated name; both scripts; the same result link and JSON export still work.

### S2.2 Print the result chain

**Files:** `site/css/zg.css` (print rules), `site/js/ui/result.js`.
**Do:** confirm the existing “Štampaj” action prints the roots, the text path and the new chain without the interactive controls; add rules only where the graph breaks. No new data.
**Done when:** a print preview on A4 shows the chain and the text; black-and-white is legible; no clipped labels.

## 6. Phase S3 — personal layer (owner decision required)

### S3.1 Local multiple profiles (only if approved)

**Files:** `site/js/storage.js`, `site/js/profile.js` (new pure), `site/js/pages/about.js` or a new `site/js/pages/profiles.js`, `site/profil/index.html`, `site/js/common.js`, `site/css/zg.css`, `site/js/strings.js`, `tests/node/storage.test.js`, `tests/node/learn.test.js`.
**Do:** a local-only profile list `zg.profiles.v1` = `{ active, list: [{ id, name, grade?, createdAt }] }`; every existing key is namespaced by the profile id. Migrate the current single-profile keys to a default profile on first load; never lose data. Add a switcher, per-profile export, and “export all”; import merges per profile with the existing newer-wins rules. “Obriši istoriju” offers active profile or all profiles, with the existing native confirm. No accounts, no sync, no email.
**Prerequisite:** a spec §10.5 amendment and an owner decision; do not start before both. Recommendation: keep one profile until a sibling/teacher use case is confirmed.
**Done when:** migration is reversible in tests; switching profiles re-renders open pages through the existing `storage`/`zg:cleared` events; export/import round-trips; no profile name enters a URL or share image.

### S3.2 Make `/razred/` the skill tree

**Files:** `site/js/pages/grade.js`, `site/js/ui/mastery.js`, `site/js/strings.js`, `tests/node/overview.test.js`.
**Do:** on `/razred/` without `#razred`, show a “Nastavi: N. razred” card for the highest grade that has a local verdict, above the grade tiles. From home, link “Vaše učenje” to the same grade. Do not add a separate `/znanje/` page: after S0.3, `/razred/` is the skill tree (units, topics, bars, statuses), and a second page would duplicate it. Revisit only if user testing shows that the grade overview is not understood as personal progress.
**Done when:** with empty storage the card is absent; with data it names the grade and links correctly; no new storage key; no duplicated counting logic.

### S3.3 Per-topic static pages (only if approved)

**Files (option A, recommended if stable URLs are the goal):** `zg/build.py` (emit a shell per topic), `site/js/pages/topic.js`, a shell template, `tests/test_build.py`, `tests/node/urls.test.js`.
**Files (option B, full HTML):** as A plus a generic expansion of `strings.js` labels into generated HTML and tests for both scripts.
**Do:** decide whether hash deep links plus the map panel are enough. If not, option A gives every topic a stable `/tema/<id>/` URL with a shell and a small page script; option B is needed only for real no-JS/SEO content and is a larger build change because of the “every sentence lives in `strings.js`” rule. Either way ids stay forever and aliases resolve.
**Done when (if done):** every topic has a page in both scripts, titles/descriptions follow the script, aliases redirect, no answer is exposed before the reader asks, and `build --check` is deterministic.

## 7. Open decisions

| # | Decision | Recommendation | Why / impact |
|---|---|---|---|
| 1 | Share image QR | Image first, QR only after a short adult user test | The session link already shares the diagnosis; a QR adds a vendored encoder and a second failure mode. Product review asks for the test. |
| 2 | Multiple local profiles | Stay single-profile until a real sibling/teacher need appears | Storage migration touches every `zg.*` key and the export format; local profiles are privacy-safe but a large refactor. Cloud sync stays declined. |
| 3 | Dedicated skill-tree page | No; `/razred/` + unit bars + “Nastavi” is the tree | A second page would duplicate the grade overview and split the mastery logic. |
| 4 | Per-topic static pages | After `/indeks/`; only if stable URLs/no-JS indexing matter | Option A is cheap; option B collides with the strings rule and adds build tests. |
| 5 | PWA/offline | Defer until content gates are green and a user test shows the need | Spec §15 excludes a service worker; caching adds invalidation and stale-content risk. If approved: manifest, icons, versioned cache from `manifest.json`, no analytics, spec amendment. |
| 6 | Textbook mappings | Wait for the owner decision in the comparison doc §5 | Data, not UI; the site can display editions once `data/mappings` exists. |

## 8. Review focus

1. Empty storage: heatmap, bars, catalogue statuses and the “Nastavi” card show an invitation, never a misleading zero.
2. 320 px and 200 % text: the seven-item nav wraps without page scroll; bars and heatmap stay inside the column.
3. Both scripts: catalogue search folds Latin/Cyrillic/diacritics; no raw Latin in the Cyrillic mirror; every new string has a `${…}` placeholder, never a bare `{n}`.
4. Deep links: alias, `#razred=N`, `pismo=cir`, a filtered catalogue hash, and a result link all survive reload.
5. Share image: a test asserts no name, answer, option or session token; counts match the result object; the image is useless without the result context.
6. Map explorer: depth and edge filters compose with a selected topic; the >60 fallback is a list, not an empty canvas; focus returns to the heading after selection.
7. Report link: only question id and grade in the URL; the GitHub form opens on `pogresan-zadatak.yml`; no child data in the title.
8. Print: result chain, notebook, plan and teacher sheet all print without controls; the chain is legible in black and white.
9. Parallel session: `git status` before each commit; only the slice's files staged; a failing `zg all` caused by the other session's data is reported, not fixed here.

## 9. Verification protocol

```
node --test "tests/node/**/*.test.js"
python3 -m unittest discover -s tests -q
python3 -m zg all
python3 -m zg build --check
python3 -m zg serve        # http://127.0.0.1:8765/
```

In the browser: both scripts, 320/640/1280 px, keyboard only, 200 % text, reduced motion, print preview, axe-core; after a transient module error reload cache-free; screenshots only with a visible panel. Record new accessibility limits in `docs/pristupacnost.md`; do not claim WCAG conformance.

## 10. Definition of done for this plan

- [ ] S0 committed; no uncommitted visual slice remains; the map explorer, heatmap, unit bars, result chain and report links pass the gates in both scripts.
- [ ] `/indeks/` and the seven-item nav are live in both scripts; diagnosis has topic search; root hashes redirect; home has a computed quick-start.
- [ ] The owner has answered decisions 1–6; only approved S2/S3 work has started.
- [ ] Every parity row is either “have/verified” or points to a completed task, an open decision, or a decline reason.
- [ ] `node --test`, Python tests, `zg all` and `zg build --check` are green; no new known accessibility limitation is undocumented.