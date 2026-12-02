# Landing Page and Graph Dashboard — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Date:** 2026-12-01
**Status:** L0–L3 implemented and committed (`b632ff8`, `5dd38e9`, `83e77b3`, `437e342`,
`4e44edb`); L4 in progress. One deviation, recorded here: the spine follows prerequisites of both
strengths, because only 17 of 359 edges are hard and a hard-only spine was two topics long; on an
equal depth the hard step still wins.
**Goal:** the first screen makes the knowledge graph visible and interesting, and one new page lets a
teacher or a parent actually *read* the graph — what depends on what, which topics are load-bearing,
where the graph leaps across grades, and how much of it is written so far.

**Design reference:** the Notion design system the owner selected (warm minimalism, an Inter-class
grotesk with negative tracking, whisper borders, layered shadows, one blue accent, pill badges). The
reference is guidance only. This site is not a Qoder Site: it builds through `python3 -m zg build` and
publishes as GitHub Pages, so no `.qoder.site`, design workbench or Sites publication step applies here.

**Spec:** [`2026-11-26-znanjograf-design.md`](../specs/2026-11-26-znanjograf-design.md) §12, §15, §16;
[`2026-12-01-product-review.md`](2026-12-01-product-review.md);
[`2026-12-01-site-parity-pansgo.md`](2026-12-01-site-parity-pansgo.md) — S0 and S1 are committed
(`cf81657`, `8e5877a`, `b31b1fd`). This plan is the next slice; it does not reopen S2/S3.

## Global constraints

The same ones the parity plan binds itself to, restated because every task below depends on them.

- **No new runtime dependency, no CDN, no request the site does not already make.** Vendored assets go
  under `site/vendor/` with their licence, exactly like KaTeX. `zg/` stays standard-library only.
- **Two scripts.** Latin is the source of truth. A new page is a shell in `site/`; the build mirrors it
  under `cir/`. Nothing is hand-written in Cyrillic.
- **`site/css/zg.css` stays ASCII** — `tests/node/strings.test.js:170` asserts it, and the build copies
  the stylesheet into the mirror untouched.
- **Every sentence lives in `site/js/strings.js`**, Serbian Latin, placeholders as `${name}`. A new
  namespace must be added to `NAMESPACES` in that test.
- **Accessibility is part of done.** No status by colour alone, 44 px targets, nothing wider than the
  viewport at 320 px, `prefers-reduced-motion` honoured, print legible. The colour-only limitation
  recorded in `docs/pristupacnost.md` must not be copied into the new views.
- **No number is hard-typed.** Every count on the landing page and the dashboard is computed at runtime
  from the bundle, so the pages cannot drift from `zg report`.
- **No fake result.** The scroll story is labelled as an illustration built from real topics, never as
  somebody's diagnosis. No name, answer or session token enters a URL.
- **One file, one owner.** The shared seams — `site/js/common.js`, `site/js/strings.js`,
  `site/css/zg.css`, `tests/node/strings.test.js`, `tests/node/urls.test.js`, `tests/test_build.py` —
  are wired by one coordinator per phase. Another session shares this tree: run `git status` before
  staging and add files by name.
- **Gates before every commit:**
  `node --test "tests/node/**/*.test.js"`, `python3 -m unittest discover -s tests -q`,
  `python3 -m zg all`, `python3 -m zg build --check`.

## Visual direction

**Thesis: the graph is the hero.** No stock illustration, no decorative gradient, no blob. Every
picture on the landing page is the real graph, drawn from the real bundle at runtime. The page is a
drafting table: white paper, whisper-thin rules, one blue thread.

- **One accent, one meaning.** `#0075de` is reserved for *the thread you are following* — a highlighted
  prerequisite chain, the active step of the story, the current filter. Nothing else is saturated. That
  teaches the reader the visual grammar in one screen and keeps it consistent on the dashboard.
- **Warm paper, warm dark.** Light: `#ffffff` page, `#f6f5f4` alternating bands, `rgba(0,0,0,0.95)` ink,
  `#615d59` secondary. Dark mode stays (it is an existing feature, not a novelty) and is retuned to
  `#1c1b1a` / `#262523` with `#62aef0` as the accent, which is the reference's own dark-background blue.
- **Compression at scale.** Display type gets `letter-spacing: -0.03em` and `line-height: 1.0`, relaxing
  to normal tracking at body size. Four weights: 400 read, 500 interact, 600 emphasise, 700 announce.
- **Depth by layers, not by weight.** Borders stay `1px solid rgba(0,0,0,0.1)`; cards get the reference's
  four-layer shadow stack (max opacity 0.04), featured panels the five-layer one.
- **Verdict colours keep their meaning.** `mastered` green, `shaky` amber, `weak` red, `untested` neutral
  are a semantic system used by the map, the bars and the dots; they are retuned toward the reference's
  teal/orange but never merged into the blue accent, and every one of them also carries a text label.

## Phase L0 — foundations: type, tokens, and the build's font step

### L0.1 Vendor Inter

**Files:** new `site/vendor/inter/` (`inter-latin.woff2`, `inter-latin-ext.woff2`, `inter-cyrillic.woff2`,
`LICENSE`, `VERSION`), `site/css/zg.css`, every page shell in `site/**/index.html`.

**Do:** Inter is distributed by Google Fonts as one variable woff2 per unicode-range subset (verified
2026-12-01: `latin` 48 432 B, `latin-ext` 85 272 B, `cyrillic` 18 744 B; `cyrillic-ext`, `greek`,
`greek-ext` and `vietnamese` are not needed). Serbian Latin diacritics (U+0106/010C/0110/0160/017D) sit in
`latin-ext`; Serbian Cyrillic (U+0402, U+0408–U+040F) sits inside `cyrillic`. Take those three files,
record source URL, family version and retrieval date in `VERSION`, and store the SIL OFL 1.1 text in
`LICENSE` beside them, as `site/vendor/katex/` already does. Declare three `@font-face` rules in
`zg.css` — one per file — with `font-family: Inter`, `font-style: normal`, `font-weight: 400 700`,
`font-display: swap` and the `unicode-range` copied from the served CSS, so a Latin reader downloads
latin + latin-ext and a Cyrillic reader downloads cyrillic only. Set `--zg-font` to
`Inter, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif`.

**Done when:** the three woff2 files and both licence files are committed; no page requests a font from
any host; Latin and Cyrillic trees each download only their own subsets (checked in the network panel);
400/500/600/700 all render as distinct weights from the variable file; `zg build --check` is clean.

### L0.2 The build picks the preloaded subset

**Files:** `zg/build.py`, `tests/test_build.py` or `tests/test_mirror.py`.

**Do:** `_copy_site` copies the shells verbatim, so a `<link rel="preload" as="font" …>` written for the
Latin tree would also fire in `cir/` and waste 48 KB there. Write both preload links in each shell,
marked `data-zg-font="lat"` and `data-zg-font="cyr"`, and add a small step next to `_adapt_tree` that
keeps only the one matching the tree being written and drops the other. Keep it in the existing pass over
`*.html`; no new configuration.

**Done when:** `_site/index.html` preloads latin (and latin-ext) only, `_site/cir/index.html` preloads
cyrillic only; a test asserts both; the manifest stays deterministic apart from `built`.

### L0.3 Token refresh across the whole site

**Files:** `site/css/zg.css`, `tests/node/a11y.test.js` (only if a rule it pins changes shape).

**Do:** retune `:root` and the dark block to the palette above, and add the missing scale rather than
inlining values later:

- surfaces and ink: `--zg-bg`, `--zg-surface`, `--zg-surface-2`, `--zg-ink`, `--zg-muted`, `--zg-line`
  (now `rgba(0,0,0,0.1)`), `--zg-accent: #0075de`, `--zg-accent-soft: #f2f9ff`, `--zg-focus: #097fe8`;
- depth: `--zg-shadow-card` (four layers) and `--zg-shadow-deep` (five layers), both `none` in dark mode
  and in print;
- radii: add `--zg-radius-xs: 4px` for buttons and inputs; keep 8/12/16 and the 999 px pill;
- type: `--zg-display` (`clamp(2.5rem, 1.2rem + 5vw, 4rem)`), `--zg-tracking-display: -0.03em`,
  `--zg-leading-display: 1`, and `font-feature-settings: "lnum" 1` on display and metric text;
- rhythm: `--zg-space-section: clamp(3rem, 2rem + 4vw, 7.5rem)`.

Then walk all nine routes in both scripts and fix what the swap breaks. Expected breakage: cards that
relied on `--zg-bg` being darker than `--zg-surface` now need their border and shadow; anything that used
`--zg-line` as a strong divider becomes a whisper and may need spacing instead of a rule; the dark theme
loses `--zg-shadow: none` coverage if a new shadow token is used without a dark override.

Never use `100vw` for a full-bleed band — it overflows when a scrollbar is present and breaks the
320 px rule. A band is a full-width `<section class="zg-band">` with a `.zg-wrap` inside it.

**Done when:** every route looks intentional in light and dark at 320 / 640 / 1280 px and at 200 % text;
no horizontal scroll anywhere; `a11y.test.js` still passes or is updated for a rule that genuinely moved;
print preview of `/pregled/` and a result is unchanged in structure.

**Phase exit:** the site already reads as one Notion-calibrated system, with no new page and no new
behaviour. Commit.

## Phase L1 — shared primitives

### L1.1 Components

**Files:** `site/css/zg.css`, `site/js/ui/badge.js` (new, pure), `tests/node/badge.test.js` (new).

**Do:** four reusable pieces, each with a pure markup function so it can be tested without a DOM:
`badge(text, {tone})` for the 999 px pill (tones: neutral, accent, ok, warn, bad — each rendering its
text, never colour alone); `metric(value, label)` for the big-number card (value in
`--zg-display`-scaled 700 with `lnum`, label in `--zg-muted` 14 px); `band({tone, id, title, body})`
for a full-width alternating section; and button variants in CSS only — primary blue at 4 px radius,
secondary `rgba(0,0,0,0.05)`, ghost with underline on hover — all keeping `min-height: var(--zg-target)`.

**Done when:** the pure functions are tested for escaping, empty input and tone fallthrough; every
control is at least 44 px; the pills and metrics are used by L2 and L3 rather than restyled per page.

### L1.2 Motion helpers

**Files:** new `site/js/ui/motion.js`, `tests/node/motion.test.js` (new, for the pure parts).

**Do:** three helpers. `reveal(root)` adds `.zg-reveal` to direct section children and observes them once
with `IntersectionObserver`, adding `.zg-reveal-in` when they enter; it disconnects after the last one.
`countUp(element, to, {duration})` animates an integer with `requestAnimationFrame` and always ends on
the exact final value. `prefersStill()` returns true when `matchMedia("(prefers-reduced-motion: reduce)")`
matches, and every caller checks it first: still means reveal immediately, count immediately, and the
graph draws itself fully formed. Keep the existing global `@media (prefers-reduced-motion: reduce)` block
as the backstop. Expose the pure easing and step arithmetic (`steps(from, to, t)`) for tests.

**Done when:** with reduced motion nothing animates and no observer stays attached; without it a section
fades and rises once, never repeatedly; a count-up ends on the exact number; no `rAF` loop survives a
navigation away.

**Phase exit:** commit.

## Phase L2 — the landing page

### L2.1 The hero subgraph, as pure logic

**Files:** new `site/js/hero.js`, `tests/node/hero.test.js` (new).

**Do:** `heroGraph(index, {limit})` returns the spine of the graph: the longest chain of hard
prerequisites from a root to a topic nothing else in the chain needs, plus enough soft neighbours to give
it texture, capped at `limit` (default 28) nodes. Reuse `buildIndex` from `site/js/engine/graph.js` for
prerequisites, dependents and learning order, and `layout` from `site/js/layout.js` for positions; do not
write a second layout. Ties break by learning order so the result is deterministic across builds and
identical in both scripts. Also export `heroSteps(index)`: the same spine cut into the five beats the
story needs (§L2.3), each beat naming real topic ids and grades.

**Done when:** tested for the cap, for connectivity (every returned node is reachable from the spine),
for determinism (the same index twice gives the same ids in the same order), for an index with no hard
edges, and for an empty index; nothing here touches the DOM.

### L2.2 The hero, drawn

**Files:** new `site/js/ui/hero.js`, `site/js/pages/home.js`, `site/css/zg.css`, `site/js/strings.js`.

**Do:** render `heroGraph` as hand-made SVG in the spirit of `graph-view.js` — hard edges solid, soft
dashed, nodes as whisper-bordered rounded rects. On load, edges draw themselves with a staggered
`stroke-dashoffset` transition and nodes fade in behind them, left to right in learning order. Hovering
or focusing a node lights its hard chain to the root in the accent blue and shows a small card with the
topic name, its grade and its unit; clicking opens `mapa/#<id>`. A gentle pointer parallax (a few
pixels, transform only) is allowed on pointer-fine devices and is off for touch and for reduced motion.

The hero is an interactive region, not decoration: `role="region"` with a name from `strings.js`,
`tabindex="0"`, arrow-key movement between nodes reusing `neighbourInDirection` from `explore.js`, and a
text alternative immediately after it — the list of the topics shown, each a link to the map. Update the
hover card directly in the keydown handler: Chrome fires no focusin for SVG `<g>` elements.

Left column: an eyebrow pill with the runtime counts (topics, edges, questions, grades), the display
headline, the lead, and two actions — primary into `dijagnostika/`, ghost into `mapa/`.

**Done when:** the hero draws the same graph in both scripts; the text alternative names every drawn
topic; keyboard-only use reaches every node and the card follows the focus; reduced motion shows the
finished drawing at once; at 320 px the canvas sits below the text and never scrolls the page sideways;
the counts come from the index, not from the source.

### L2.3 The scroll story

**Files:** new `site/js/ui/story.js`, `site/js/pages/home.js`, `site/css/zg.css`, `site/js/strings.js`.

**Do:** a pinned section that walks one real diagnosis through the real spine from `heroSteps`: a topic
high in the graph is answered wrong → the engine follows hard prerequisites down → a root topic in a much
lower grade is where the knowledge actually broke → the repair path goes back up → the notebook keeps it
for retest. Five beats, each with one caption paragraph (from `strings.js`, with `${name}` and `${grade}`
placeholders) and one canvas state; the canvas is `position: sticky` inside a tall parent and the beat is
chosen from scroll progress with a passive listener and one `rAF` — never `scroll-snap`, never a hijacked
wheel event, and the page must stay flingable.

Label the section as an example built from real topics. It shows no child's data, no answer and no
result, and it must not be readable as a stored diagnosis.

Below `48rem`, replace the pinned scroll with an explicit step control: previous / next buttons, one
labelled dot per beat, and the canvas static per beat. That is the accessible path on touch, and it is
also what reduced motion gets at every width, with all five beats stacked as ordinary sections.

**Done when:** the beats name topics that exist in the loaded index; scrolling never traps the reader and
the section can be scrolled past with the keyboard alone; the step control and the reduced-motion layout
are equivalent in content; both scripts; the caption text lives only in `strings.js`.

### L2.4 The rest of the landing page

**Files:** `site/js/pages/home.js`, `site/css/zg.css`, `site/js/strings.js`.

**Do:** rebuild the existing sections on the new primitives, keeping every behaviour that is already
there — the learn summary, the 370-day heatmap, the weak and shaky list, the per-grade progress bars,
the computed quick-start example, the root-hash redirect, and the `zg:cleared` and `storage` listeners.

1. **Kako radi** — three numbered cards, revealed on scroll.
2. **Šta je graf znanja** — the explainer that makes the graph understandable: three small static
   diagrams, each a real slice of the index, showing one prerequisite edge, the difference between a hard
   and a soft edge, and a root chain. One sentence under each, and a link into `/graf/`.
3. **Razredi** — eight metric tiles (topics, questions, mastery bar) on a warm-white band.
4. **Vaše učenje** — the local dashboard card: pill badges for due, active, mastered and streak, the
   heatmap, the blind-spot list. With empty storage this is an invitation, never a misleading zero.
5. **Šta je u grafu** — a dark warm band (`#31302e` in light mode) with four metrics that count up once
   on entry.
6. **Ograničenja** — the known limitations stay visible on the landing page, as spec §16 requires.

**Done when:** nothing the current home page can do is lost; the section order reads as one narrative;
the page is under 200 KB of its own markup and scripts before the bundle; both scripts; 320 px; reduced
motion; print hides the hero canvas and the story canvas and keeps the text.

**Phase exit:** commit.

## Phase L3 — `/graf/`, the graph dashboard

### L3.1 The insights, as pure logic

**Files:** new `site/js/insight.js`, `tests/node/insight.test.js` (new).

**Do:** everything below is computed from `podaci/index.<script>.json` alone, through `buildIndex`:

- `keyTopics(index, {limit})` — topics ranked by how many topics transitively depend on them, with the
  grade and unit of each; the load-bearing topics of the whole graph.
- `longestLeaps(index, {limit})` — cross-grade edges ranked by the grade gap they span (on 1 Dec data
  there are 167 cross-grade edges), each with both topic names and both grades.
- `rootsOf(index)` and `exitsOf(index)` — topics with no prerequisite, and `gradeExits` per grade.
- `areaMatrix(index)` — grade × area topic counts, for a heatmap grid.
- `kindMix(index)` — grade × kind counts (`concept`, `procedure`, `reasoning`, `problem`), for stacked bars.
- `shapeOf(index)` — the longest chain in the graph, the widest grade, the share of hard edges, the mean
  number of prerequisites per topic, and the number of units.
- `coverageOf(index)` — questions per grade against topics per grade, from `questionsByGrade`.

Each function is total: an empty index, an index with no edges, a missing `questionsByGrade` and an
unknown grade all return a well-formed empty result instead of throwing.

**Done when:** every function is tested against a small hand-written index and against the real built
one; the rankings are stable under ties (learning order breaks them); no DOM, no fetch, no mutation of
the argument.

### L3.2 The page

**Files:** new `site/graf/index.html` (copy the shell pattern from `site/indeks/index.html`), new
`site/js/pages/dashboard.js`, `site/js/common.js` (nav + the new `vrsta` hash parameter),
`site/css/zg.css`, `site/js/strings.js`, `tests/test_build.py`, `tests/node/strings.test.js`,
`tests/node/urls.test.js`.

**Do:** one working surface, controls and result in the first viewport.

- **Filter bar:** grade, area, unit, kind and edge strength, each writing to the fragment
  (`#razred=5&oblast=geometry&jedinica=…&vrsta=procedure&grane=cvrste`). `parseHash` and `formatHash`
  gain `vrsta`; the other four already exist. A filtered state is shareable and survives reload.
- **Canvas:** the filtered subgraph, drawn with `layout` + `graph-view`, panned and zoomed with the
  camera functions in `explore.js`, and keeping the existing rule — above 60 nodes the drawing is
  truncated with the number of omissions, and when even the first level is over the cap a list replaces
  the canvas. Selecting a node lights its hard chain to the root in the accent blue and opens a detail
  rail: name, grade, unit, kind, prerequisites and dependents with their `reason` from `edgeReasons`,
  and a link into `/mapa/#<id>`. `root_reason` and the summary are fetched lazily from that grade's
  bundle only when a node is selected — the page must not pull all eight bundles.
- **Rails:** ranked lists from `keyTopics`, `longestLeaps`, `rootsOf` and `exitsOf`, each row a link
  that applies itself as a filter or selects the node.
- **Band:** `areaMatrix` as a heatmap grid, `kindMix` as stacked bars, `shapeOf` and `coverageOf` as
  metrics. Every cell carries its number as text; a heatmap that speaks only in colour is not allowed.
- **Mastery overlay:** the local verdicts tint the nodes and a summary metric shows mastered / shaky /
  weak / untested, each with a text label beside the colour. With empty storage the overlay says so and
  invites a diagnosis instead of showing zeros as if they were results.

Nav gains an eighth item, `nav.dashboard` with the short label `Graf`, placed after `Mapa`. Re-check the
header wrap at 320 px and at 200 % text; if eight items no longer fit without scrolling the page
sideways, make the nav row horizontally scrollable with a visible affordance rather than dropping an item.

**Done when:** the pure insights are tested; the page needs exactly one request to open (the index);
every filter state round-trips through the fragment and through the script switch; both scripts;
320 px; keyboard-only selection works on the canvas and in every rail; reduced motion; the print view
keeps the rails and the band and drops the canvas controls; `tests/test_build.py` lists `graf` among the
page directories and `tests/node/strings.test.js` lists the new shell, the new module and the `dash`
namespace.

**Phase exit:** commit.

## Phase L4 — documentation and the final pass

### L4.1 Spec and docs

**Files:** `docs/superpowers/specs/2026-11-26-znanjograf-design.md` §12.1 and §12.2,
`docs/pristupacnost.md`, `CHANGELOG.md`.

**Do:** add `/graf/` to §12.1 with its fragment parameters; add `hero.js`, `insight.js`,
`ui/hero.js`, `ui/story.js`, `ui/badge.js`, `ui/motion.js` and `pages/dashboard.js` to the §12.2 module
table; record in §12.3 that the site now vendors Inter under OFL 1.1 and that the hero and story are
drawn from the index at runtime. In `docs/pristupacnost.md`, record what was checked and what was not:
screen reader and real Safari remain untested unless they are actually tested here, and any new
limitation (for example the pinned story on a small screen) is written down rather than left implicit.
Do not claim WCAG conformance.

### L4.2 Verification

```
node --test "tests/node/**/*.test.js"
python3 -m unittest discover -s tests -q
python3 -m zg all
python3 -m zg build --check
python3 -m http.server 8765 --directory _site
```

In the browser, for `/` and `/graf/` and for one already-existing route as a regression check: both
scripts; 320 / 640 / 1280 px; keyboard only; 200 % text; reduced motion; print preview; axe-core. Serve
the built site, and after any source edit force a cache-free reload — navigating to a different URL does
not bypass the ES-module cache. Screenshots need a visible browser panel; without one, report the check
as structural, not visual.

**Review focus**

1. The hero and the story draw the same spine, and both name topics that exist in the loaded bundle.
2. Empty storage: the hero is unaffected, the learn card invites, the dashboard overlay invites — no
   misleading zero anywhere.
3. The accent blue means only "the thread you are following", on both pages, in both scripts.
4. The Cyrillic tree downloads the cyrillic subset and never the latin one; the Latin tree never
   downloads cyrillic.
5. `/graf/` opens with one request; selecting a node adds at most one grade bundle.
6. Filters compose: grade + area + kind + strength together still leave a drawable graph or fall back to
   the list, never to an empty canvas.
7. Every status is readable without colour, on the dashboard and in the hero card.
8. Reduced motion gives the same content, statically, on both pages.
9. No count in the source: every number on both pages is computed from the bundle.
10. `git status` before each commit; only this slice's files staged; a failing `zg all` caused by the
    other session's data is reported, not fixed here.

## Sequencing and parallelism

L0 and L1 are the coordinator's: they own `zg.css`, `strings.js`, `common.js`, `build.py` and the three
shared test files. After L1 commits, L2 and L3 can run in parallel — `hero.js` / `ui/hero.js` /
`ui/story.js` / `pages/home.js` on one side, `insight.js` / `pages/dashboard.js` / `graf/index.html` on
the other — with disjoint files. Whoever finishes first does not touch the seams; the coordinator adds
the new namespaces, module lists and the nav item once, at the end.

## Open decisions for the owner

| # | Decision | Recommendation | Why |
|---|---|---|---|
| 1 | Product review says content gates before new UI | Proceed with this slice in parallel, no public "verified" claim | The review's P0 is about data, and this plan changes no authored data. Reach without a readiness claim is what §12 already allows. |
| 2 | Weight count for Inter | Variable file with `font-weight: 400 700` | One file per subset instead of four; the browser instances the weights. Drop to 400/600/700 only if a rendering check shows the axis is unusable. |
| 3 | Eighth nav item | Add `Graf`; make the row scrollable if 320 px cannot take it | The dashboard deserves its own entry; hiding it behind `Mapa` would make it undiscoverable. |
| 4 | Relationship to S3.2 (`/razred/` as the skill tree) | Keep both: `/razred/` is personal progress per grade, `/graf/` is the shape of the graph | They answer different questions. Cross-link them instead of merging. |

## Definition of done

- [x] Inter is vendored with its licence and provenance; each tree downloads only its own subsets.
- [x] The token refresh is live on all nine routes, light and dark, with no route left looking unmaintained.
- [x] The landing page opens on the real graph drawing itself, tells the diagnosis story from real
      topics, and keeps every capability the current home page has.
- [x] `/graf/` opens on a working surface with filters, canvas, ranked rails and the distribution band,
      from one request.
- [ ] No status is communicated by colour alone on either page; both are usable keyboard-only.
      (Text labels and the legend stand beside every colour; the drawing's verdict colour keeps the
      map's recorded limitation.)
- [ ] Reduced motion, 320 px, 200 % text, print and both scripts are verified and recorded.
      (Both scripts and the keyboard paths are verified and recorded; 320 px, 200 % text, print and
      axe-core were not repeated in this pass and that gap is written down in `docs/pristupacnost.md`.)
- [x] Spec §12, `docs/pristupacnost.md` and `CHANGELOG.md` describe what shipped.
- [x] All four gates are green and the work is committed in reviewable slices.

## Follow-up pass (2026-12-01, after the first review of the live page)

The first review found the hero graph unreadable (a 6888 x 820 board shrunk into a 568 px
column, text at about 1 px) and the useful content four screens down. What changed:

- `layout.js` sizes a node by the text it shows, not by the full label (cap 168 px); the map and
  the dashboard inherit the narrower boards.
- `heroGraph(index, { window })` draws a centred window of consecutive spine topics; the story
  still receives the full slice. The landing uses five window topics, fourteen in all.
- The hero stacks copy above a full-width figure; below 48 rem the figure pans horizontally and
  the keyboard walk scrolls the active node into view. The hover card flips below nodes too close
  to the top edge.
- A personal strip under the hero buttons shows an unfinished check, due reviews, the streak and
  the plan day from this browser, with one primary step.
- Order is now hero, grades, steps plus graph explainer, story, learning, numbers, limits;
  `--zg-space-section` peaks at 4 rem.
- Deviation from this plan: the story stage is 180 vh, not 140 vh. At 140 vh the scroll range is
  only 40 vh, so each of the five beats lasted about 8 vh of scrolling and a wheel notch skipped
  beats; 180 vh keeps one beat per notch and is still 30 % shorter than the original 260 vh.

## Unlock trail (2026-12-02)

A follow-up feature on the same seams: mastering a topic visibly opens bridges to what it
unlocks. Readiness follows hard prerequisites only (`site/js/unlock.js`, pure, tested); the
result screen counts what a run genuinely opened (`ui/celebrate.js`, before/after diff, so a
replay, a shared link and a demo celebrate nothing), the notebook says what a graduation
opened, the map marks locked/unlocked dependents in words and draws open edges once, and the
landing carries a "ready to try" pill and a per-grade milestone. All motion lives under
`prefers-reduced-motion: no-preference`; the spark is guarded by a per-page Set so zoom and
depth redraws never re-pulse. Verified end-to-end in the built site in both scripts; the
checks and their gaps are recorded in `docs/pristupacnost.md` and the changelog.
