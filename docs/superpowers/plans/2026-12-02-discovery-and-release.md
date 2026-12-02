# Discovery Surface, Textbook Schema and Data Release Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the project's advantage — provable verification and open licensing — visible and portable: every topic gets a static, indexable, bilingual page that states what was verified and what was not; the site gets sitemap, robots, canonical and `hreflang`; the data gets a reproducible, citable zip; and the textbook mapping gets a schema with zero rows, so rows can be added later under a provenance rule.

**Architecture:** `zg/topicpage.py` holds pure functions that render a per-topic page, a hub and alias pages; `zg/meta.py` builds the head tags (description, canonical, alternates, Open Graph, JSON-LD), the sitemap and robots. `zg/build.py` gains two tree passes inside the existing per-script loop — `_write_pages` after `_adapt_tree` and `_fill_head` after it — so each tree's pages are written directly in its own script. `zg/release.py` packs a deterministic zip; `run_release` refuses unless every gate passes.

**Tech Stack:** Python 3.12 standard library (`xml.etree.ElementTree`, `zipfile`, `datetime`, `re`), `unittest`; `node --test`; GitHub Actions with `gh release create`.

**Spec:** `docs/superpowers/specs/2026-11-26-znanjograf-design.md` §1 (static site in both scripts, open data) and §14 phase 8 (release); `docs/superpowers/plans/2026-11-28-data-release.md`; `docs/superpowers/plans/2026-11-28-doc-counts.md` (landed: `report.HEADER` has seven columns).

## Global Constraints

- Python standard library only in `zg/`; no `eval`, no pip. English identifiers, Serbian content; tool messages are Serbian Latin.
- Latin is the source of truth; the Cyrillic mirror is generated. Never hand-write Cyrillic.
- Every sentence a reader sees lives in `site/js/strings.js`, placeholders written `${name}`. Recorded exceptions stay: `draft_notice` and the `<!--zg:static:KEY-->` markers.
- `_site/` is a pure function of `data/` + `site/`: `build --check` rebuilds into a tempdir and compares bytes, tolerating only `manifest.built`. **No wall-clock value anywhere else** — no `lastmod` in the sitemap.
- Ids are forever; merges and splits go through `data/aliases.json`.
- A gate that fails means the content is not done. Never weaken a check to make content pass.
- One file, one owner. Another session ships site UI in this tree: stage by filename, never `git add -A`; if a seam file carries someone else's uncommitted edit, stop and coordinate.
- Green before each commit: `node --test "tests/node/**/*.test.js"` (the quotes matter), `python3 -m unittest discover -s tests -q`, `python3 -m zg all`.

## Review Focus

1. A generated Cyrillic topic page carries no Latin prose in attributes and is complete without JavaScript.
2. `pageHref` resolves at depth 2 in both trees; `setDescription` does not overwrite the build's description.
3. Two builds are byte-identical; the sitemap has no `lastmod`; every sitemap URL and every `hreflang` alternate resolves to a real file.
4. Honesty: a gate without a current hash reads `0/N`; there is no review claim without `teachers.json`; the draft notice is on every generated page.
5. Release: a stale site is refused, an existing zip is refused without `--force`, `v2026.02.30` is refused as not a real date.
6. Textbook schema: a row without a source pointer is rejected; a long or prose-like `chapter` is rejected; an empty mapping list changes no bundle byte.

---

### Task 1: Site origin

**Files:**
- Modify: `zg/paths.py`
- Test: `tests/test_paths.py` (create)

**Interfaces:**
- Produces: `SITE_ORIGIN = "https://znanjograf.com"`; `site_origin(root: Path | None = None) -> str` reads an optional `site.json` (`{"origin": "…"}`) at the root, falls back to the constant, strips a trailing slash, and ignores a malformed file (no exception).

- [ ] **Step 1:** Write failing tests: default origin, override from `site.json`, trailing slash stripped, malformed JSON falls back.
- [ ] **Step 2:** `python3 -m unittest tests.test_paths -v` → FAIL.
- [ ] **Step 3:** Implement in `zg/paths.py` with `jsonio` or `json` (stdlib only; `json` avoids a dependency cycle).
- [ ] **Step 4:** `python3 -m unittest discover -s tests -q` → PASS.
- [ ] **Step 5:** Commit `feat(zg): poreklo sajta za kanonske veze`.

### Task 2: Strings for topic pages and page descriptions

**Files:**
- Modify: `site/js/strings.js`, `tests/node/strings.test.js`, `tests/test_build.py:23-32`, `tests/test_build_notes.py:22-30`

**Interfaces:**
- Produces (all values single-line double-quoted, because `_string_values` is line-anchored): `page.<name>.description` for the ten shells (`index`, `mapa`, `graf`, `indeks`, `dijagnostika`, `greske`, `plan`, `pregled`, `razred`, `o-projektu`); `topic.meta.description` with `${name}`, `${grade}`, `${unit}`; `topic.title`, `topic.lead`, `topic.prereqs`, `topic.dependents`, `topic.checks`, `topic.checks.none`, `topic.checks.hint`, `topic.licence`, `topic.ai`, `topic.hub.title`, `topic.hub.lead`, `topic.alias.title`, `topic.alias.text`, `topic.alias.one`, `topic.open.map`, `topic.open.diag`, `topic.outcomes`. Gate chips reuse the existing `map.detail.checks.*` keys.

- [ ] **Step 1:** Add the keys; extend both inline `STRINGS_JS` fixtures with the keys the build will scrape.
- [ ] **Step 2:** `node --test "tests/node/**/*.test.js"` → PASS; `python3 -m unittest discover -s tests -q` → PASS.
- [ ] **Step 3:** Commit `feat(site): poruke za stranice tema i opise stranica`.

### Task 3: `pageHref` depth

**Files:**
- Modify: `site/js/common.js:161-163`
- Test: `tests/node/` (extend an existing common test or create `tests/node/common.test.js`)

**Interfaces:**
- `pageHref(path)` derives its prefix from the number of `../` segments in `dataBase()`: depth 0 → `path`, depth 1 → `../path`, depth 2 → `../../path`.

- [ ] **Step 1:** Node tests for depth 0, 1 and 2, in both the root and the `cir/` tree.
- [ ] **Step 2:** `node --test "tests/node/**/*.test.js"` → FAIL.
- [ ] **Step 3:** Implement; run the node suite → PASS.
- [ ] **Step 4:** Commit `fix(site): veze sa stranica na dva nivoa`.

### Task 4: Keep the build's description

**Files:**
- Modify: `site/js/common.js:329-339`
- Test: the common test file

**Interfaces:**
- `setDescription(text)` returns early when `meta[name="description"]` already exists; otherwise it creates and fills one as today.

- [ ] **Step 1:** Node test: a pre-existing description survives `initCommon`.
- [ ] **Step 2:** Implement; node suite → PASS.
- [ ] **Step 3:** Commit `fix(site): opis stranice koji je upisala gradnja`.

### Task 5: Head pass

**Files:**
- Create: `zg/meta.py`
- Modify: `zg/build.py`, the ten shell `index.html` files
- Test: `tests/test_meta.py`, `tests/test_build.py`

**Interfaces:**
- `meta.head_markup(page, script, origin, labels, corpus=None, topic=None) -> str` — description, canonical, three `hreflang` alternates (`sr-Latn`, `sr-Cyrl`, `x-default` → Latin), Open Graph (`og:type`, `og:url`, `og:locale` `sr_RS`/`sr_Cyrl_RS`, `og:title`, `og:description`; no `og:image`), JSON-LD (`WebSite` + `Dataset` on `/` and `/o-projektu/`, `BreadcrumbList` + `CreativeWork` on topic pages) transliterated with `build._deep` and `meta.JSONLD_KEEP`.
- `build._string_values(source_text, keys) -> dict[str, str]` — factored out of `_fill_static_text:186`; `STATIC_TEXT_MARKERS` stays a two-entry dict.
- `build._fill_head(target, script, origin, corpus, labels)` — called after `_adapt_tree`; page kind from the path, topic id from `<body data-zg-topic="…">`.

- [ ] **Step 1:** Tests: canonical/hreflang pairs, `og:locale`, JSON-LD keep-keys, mirror transliterates `name` but not `url`/`@type`; exactly one `<!--zg:head-->` per shell before the build and none after.
- [ ] **Step 2:** Add the marker to all ten shells; implement `zg/meta.py` and the build pass.
- [ ] **Step 3:** `python3 -m zg all` → `SVE PROŠLO`.
- [ ] **Step 4:** Commit `feat(zg): kanonske veze, hreflang i opisi`.

### Task 6: Generated topic pages

**Files:**
- Create: `zg/topicpage.py`, `site/js/pages/tema.js`
- Modify: `zg/build.py`
- Test: `tests/test_topicpage.py`, a node test for `tema.js`

**Interfaces:**
- `topicpage.topic_records(corpus, passed) -> list[dict]`, `page_html(record, labels, origin) -> str`, `hub_html(corpus, labels, origin) -> str`, `alias_html(alias, targets, labels, origin) -> str`, `fill_template(text, values) -> str`, `check_counts(topic_id, corpus, passed) -> dict`.
- `build._write_pages(target, corpus, script, passed, origin, labels)` — writes `/tema/index.html`, `/tema/<id>/index.html` per topic and per alias; no-ops when `target/js/strings.js` is absent; called after `_adapt_tree` and before `_fill_head`.

Page contents: `data-pismo`, `data-podaci="../../podaci/"`, `data-page="map"` (highlights the existing Mapa nav item), `data-zg-topic`, both font links on their own lines, `<!--zg:draft-->` and `<!--zg:head-->`; visible grade/unit/area/kind, summary and mastery as text with `$…$` raw, prerequisites and dependents as real links to other topic pages, curriculum outcomes, per-gate chips computed from the ledger (`QUESTION_GATES`; cueing counts only `choice` questions; edges from `passedEdges`), a "no ledger yet" sentence instead of chips when there is none, the licence and AI-written caveat, and links to `mapa/#<id>` and `dijagnostika/#tema=<id>`. No Serbian prose in any attribute. Alias pages: `noindex,follow`, excluded from the sitemap, a refresh only when there is exactly one target, a visible sentence and real links. `tema.js`: `initCommon()`, then replace `[data-zg-math]` elements with `renderMath(el.textContent)`.

- [ ] **Step 1:** Write the tests (one page per topic and per alias; hub lists every topic; alias with two targets has no refresh; no prose in attributes; a gate without a hash reads `0/N`; no review claim without `teachers.json`; draft notice present; both scripts; deterministic bytes).
- [ ] **Step 2:** Implement; `python3 -m zg all` → `SVE PROŠLO`; measure build time before and after.
- [ ] **Step 3:** Commit `feat(zg): statičke stranice tema u oba pisma`.

### Task 7: Sitemap and robots

**Files:**
- Modify: `zg/meta.py`, `zg/build.py`
- Test: `tests/test_sitemap.py`

**Interfaces:**
- `meta.sitemap_urls(corpus, origin) -> list[dict]` (ten shells + hub + every topic, both trees; aliases excluded), `meta.sitemap_xml(urls) -> str`, `meta.robots_txt(origin) -> str` (`User-agent: *`, `Allow: /`, `Sitemap: <origin>/sitemap.xml`).
- `build_site` writes `sitemap.xml` and `robots.txt` at `out/` once, after the loop; nothing in `site/`, so `_copy_site` cannot duplicate them into `cir/`.

- [ ] **Step 1:** Tests: parse the sitemap with `xml.etree.ElementTree`; every `<loc>` resolves against the built tree; every `hreflang` alternate resolves in the other tree; alias URLs absent; two builds byte-identical.
- [ ] **Step 2:** Implement; `python3 -m zg all` → `SVE PROŠLO`.
- [ ] **Step 3:** Commit `feat(zg): mapa sajta i robots`.

### Task 8: Attribute lint rule

**Files:**
- Modify: `zg/lint/text.py`
- Test: `tests/test_lint_text.py`

**Interfaces:**
- New rule (next free `L…` id, style of `L7-mixed-script`): fails when a generated page in `cir/` carries Latin prose in `aria-label`, `alt`, `title`, or `content` of a `meta`/`og:` tag. Machine values (ids, URLs, `sr-Latn`, numbers) are exempt.

- [ ] **Step 1:** Tests: a bad attribute is reported, a good page is clean.
- [ ] **Step 2:** Implement; `python3 -m zg lint` green on the real tree.
- [ ] **Step 3:** Commit `feat(lint): latinski natpis u obeležju ćirilične stranice`.

### Task 9: Textbook schema, zero rows

**Files:**
- Create: `data/textbooks/publishers.json`, `data/textbooks/mappings.json`, `zg/checks/textbooks.py`
- Modify: `zg/checks/schema.py:42-60` (`FIELDS`/`OPTIONAL`), `zg/corpus.py` (`Corpus.load`), `zg/__main__.py:17` (`GATES["validate"]`)
- Test: `tests/test_checks_textbooks.py`, `tests/test_corpus.py`, fixtures

**Interfaces:**
- `publishers.json`: `{"publishers":[{"id","name"}]}` with the seven closed ids `klett`, `novi-logos`, `zavod-za-udzbenike`, `bigz`, `eduka`, `kreativni-centar`, `gerundijum`.
- `mappings.json`: `{"rule":"pointer","evidence":"…","mappings":[]}` — the evidence paragraph is modelled on `data/curriculum/sources.json`.
- Mapping row: `{topic, publisher, grade, chapter, source{kind,pointer,retrieved}}`, optional `edition`, `page`. Kinds `publisher`, `textbook_mapping`, `textbook_source` added to `FIELDS`/`OPTIONAL`; loaded with `_optional`, exposed as `corpus.publishers` and `corpus.textbooks`.
- Rules: `V12-publisher-unknown`, `V12-topic-missing`, `V12-grade-mismatch`, `V12-duplicate`, `V12-source-pointer` (non-empty pointer, `kind` in `{book,toc}`, `retrieved` a real ISO date), `V12-chapter-shape` (≤ 80 chars, no `$`, no newline), `V12-publishers-shape`.

- [ ] **Step 1:** Tests: one per rule, plus "empty mappings validate" and "missing files are fine"; fixture support in `tests/fixtures/raw.py` and `tests/helpers.py`.
- [ ] **Step 2:** Implement; `python3 -m zg all` green with zero rows; an empty mapping list leaves every bundle byte-identical.
- [ ] **Step 3:** Commit `feat(zg): šema preslikavanja na udžbenike`.

### Task 10: `zg/release.py`

**Files:**
- Create: `zg/release.py`
- Test: `tests/test_release.py`

**Interfaces:**
- `VERSION_RE = re.compile(r"^v(\d{4})\.(\d{2})\.(\d{2})(\.\d+)?$")`; `check_version(version) -> None` (format and real date, Serbian `ValueError`); `data_readme(corpus, version) -> str` (counts only from `report.stats`/`report.status`, via `report.readme_block`; licence, citation line `Znanjograf, <version>, https://github.com/acailic/znanjograf`, gate status per grade, AI-written/not-teacher-reviewed caveat); `entries(root, site, version)` (sorted; only `*.json` under `data/`; `PODACI.md`, `LICENSE-DATA`, `CITATION.cff` when present; `izvor/data/**`, `lat/podaci/**`, `cir/podaci/**`); `package(root, site, version, out_dir, force=False)` (top directory `znanjograf-podaci-<version>/`, `date_time=(1980,1,1,0,0,0)`, `external_attr = 0o644 << 16`, `ZIP_DEFLATED`, `FileExistsError` without `force`). The zip stays a data release; generated HTML is reproducible and not packed.

- [ ] **Step 1:** Tests: bad versions, layout, byte-identical repeat, junk skipped, existing zip refused, README counts from data.
- [ ] **Step 2:** Implement; Python suite → PASS.
- [ ] **Step 3:** Commit `feat(zg): paket izdanja podataka`.

### Task 11: Command and workflow

**Files:**
- Modify: `zg/__main__.py`, `.gitignore`
- Create: `.github/workflows/release.yml`
- Test: `tests/test_cli.py`

**Interfaces:**
- `run_release(args) -> int`: `check_version`, then `run_all` with `skip_site=False`; on failure print `izdanje odbijeno: kapije nisu prošle` and return 1 without a zip; then package and print `upisano: <path>`. Parser: `release --version V [--out DIR] [--force]`, default `--out _release`.
- `release.yml`: on tags `v*`, `permissions: contents: write`, Python 3.12 + Node 22, unittest, node tests, `zg build`, `zg release --version "$GITHUB_REF_NAME"`, `gh release create`.

- [ ] **Step 1:** CLI tests: stale `_site/` → exit 1, no zip; after `build` → exit 0, zip exists; `--version x` → exit 1 with the format message.
- [ ] **Step 2:** Implement; `python3 -m zg all` green; locally `python3 -m zg build && python3 -m zg release --version v$(date +%Y.%m.%d)`, unzip in a scratch dir, read `PODACI.md`.
- [ ] **Step 3:** Commit `feat(ci): izdanje podataka na tag`.

### Task 12: Docs and citation

**Files:**
- Modify: `README.md`, `docs/format-podataka.md`, `CONTRIBUTING.md`, `CITATION.cff`, `docs/pristupacnost.md`

- [ ] **Step 1:** README „Preuzimanje podataka“ (link to `https://github.com/acailic/znanjograf/releases/latest`, what the zip holds, one line on versions) and a `/tema/` pointer; numbers stay inside `<!-- zg:… -->` blocks. `format-podataka.md`: zip layout and `PODACI.md` after §18, `data/textbooks/*` and the V12 rows in the rules table. `CONTRIBUTING.md`: tag only when `zg status` shows no stale record. `CITATION.cff`: drop the pinned `version`. `pristupacnost.md`: a dated section for the new pages.
- [ ] **Step 2:** `python3 -m zg report --write`; `python3 -m zg all` → `SVE PROŠLO`.
- [ ] **Step 3:** Commit `docs: preuzimanje podataka, stranice tema i preslikavanja`.

### Task 13 (optional, later): Link the graph to the pages

Add `topicHref(id)` to `site/js/common.js` and switch the 14 `hrefTo("mapa/", { topic: id })` call sites so the interactive graph links to the indexable pages. Only with the other session's agreement; until then the hub and the sitemap carry discovery.

## Verification

```
node --test "tests/node/**/*.test.js"
python3 -m unittest discover -s tests -q
python3 -m zg all
python3 -m zg build --check
```

End-to-end after Task 7: `python3 -m zg serve`, open `/tema/`, a topic page, its `/cir/tema/<id>/` twin and an alias page in both scripts at 320 px and 200 % text; check header/nav, script switch, math, draft notice, chips, no console error. `tests/test_sitemap.py` plus a stdlib link check over generated pages are the crawler proof without network. Release twice → identical bytes; unzip in a scratch dir; no `.DS_Store`, no `__pycache__`, no HTML. Record what was and was not checked in `docs/pristupacnost.md`.

## Risks

- Build time and `_site` size (~470 generated pages; several `rglob("*.html")` passes per tree, and `check_site` rebuilds into a tempdir). Measure before and after Task 6; merge tree passes into one walk if it regresses badly.
- Determinism: sort every list, no timestamps, no set iteration into output; `build --check` is the gate.
- Mirror lint `L7-mixed-script`: `_text_factory` plus the attribute rule cover generated Cyrillic pages; run `zg lint` on the real tree.
- Strings rule: new labels in `strings.js`; placeholders stay `${name}`.
- Collision with the other session: seam tasks serial, stage by filename.
- Publishing overclaim: chips come from current ledger hashes, so a stale gate reads `0/N`; no review claim without `teachers.json`.
- Textbook copyright: zero rows; the schema rejects a row without a pointer and rejects long prose in `chapter`.