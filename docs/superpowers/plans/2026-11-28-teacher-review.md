# Teacher Review Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A teacher can review a whole grade on paper and the review gets recorded: the site gets a print sheet per grade (`pregled/#razred=N`) with every topic and every question with its answer, and `python3 -m zg review add` writes a review into `data/review/teachers.json`, which validation and the topic page already understand.

**Architecture:** The sheet is a client-side page like the others: a pure model function `sheetOf` turns the built bundles (`index.lat.json`, `gN.lat.json`, outcomes) into an ordered structure, tested with `node --test`, and `pages/review.js` renders it with the existing `katex.js` and `figure.js`. All sentences live in `strings.js`, so the Cyrillic mirror comes for free from the build. Parameters go in the `#` fragment, as on every page (spec §12.1). This is a deliberate change from the spec's generated `/pregled/gN.html`, so that no reader-facing text is written in Python. The record side is a small stdlib module `zg/review.py`.

**Tech Stack:** Plain ES modules, `node --test`; Python 3.12 standard library, `unittest`.

**Spec:** `docs/superpowers/specs/2026-11-26-znanjograf-design.md` §5.5, §7 (`review.py`), §9.9, §12.1; `docs/superpowers/specs/2026-11-28-poredjenje-cn-math-taxonomy.md` §3 item 6.

## Global Constraints

- Every sentence a user reads is in `site/js/strings.js`, Serbian Latin, placeholders as `${name}`.
- No framework, no bundler, no CDN; KaTeX from `site/vendor/katex/`.
- `data/review/teachers.json` shape is fixed by `zg/checks/schema.py:441-470`: `{topic id: {"name", "role", "date": "YYYY-MM-DD", "note"?}}`.
- A review names a real person in a public repository: record it only with that person's consent; initials are acceptable for `name`. Say so in `CONTRIBUTING.md`.
- Ids are forever: a review of an alias id is refused; the current id must be used.
- Green before each commit: `python3 -m unittest discover -s tests -q`, `node --test "tests/node/**/*.test.js"`, `python3 -m zg build`, `python3 -m zg all`.

## Review Focus

1. `pregled/#razred=9` or `#razred=x`: a clear "no such grade" message and the grade list, not an empty page.
2. A grade whose topics have no questions yet (a grade or edition added later; every grade 1–8 has questions today): topics are listed and each says "no questions yet"; printing still works.
3. Printing: one topic never splits across pages when it fits; navigation, the draft notice's colour and buttons are not printed; answers stay visible.
4. A choice question prints every option with the right one marked in text (not only by colour), so a black-and-white printout still shows it.
5. `review add` for a topic that already has a review: refused unless `--replace`, so a review is never overwritten silently.

---

### Task 1: Sheet model

**Files:**
- Create: `site/js/review-sheet.js`
- Test: `tests/node/review-sheet.test.js` (uses the bundle fixtures already used by `tests/node/helpers.js`)

**Interfaces:**
- Produces: `sheetOf(index, gradeData, grade) -> {grade, topics: [{id, name, unit, area, summary, mastery: string[], curriculum: [{edition, outcome, match}], prereqs: [{id, name, grade, strength}], questions: [{id, level, type, prompt, choices, answer, explanation, figure}]}]}`. Topics in index order (the order of `topics.json`); questions sorted by the number after `-q`; `prereqs` hard first, then soft, each in index order.

- [x] **Step 1: Write the tests:** on the fixture, `sheetOf(index, g2, 2).topics.map(t => t.id)` equals the grade-2 ids of `index.topics` in order; every question of `g2.questions` appears exactly once, under `topicOfQuestion(id)`; a topic's `prereqs` lists hard edges before soft ones; `sheetOf(index, g2, 9).topics` is `[]`; question `q10` sorts after `q9` (added in the test's copy of the bundle).
- [x] **Step 2 (not applicable):** The model module already existed when tests were added, so the planned missing-module failure could not be reproduced.
- [x] **Step 3:** Implemented with `topicOfQuestion` from `site/js/data.js` (present before this follow-up).
- [x] **Step 4:** `node --test "tests/node/**/*.test.js"` → PASS; `python3 -m unittest discover -s tests -q`, `python3 -m zg all`, and `python3 -m zg build` also pass (2026-11-30).
- [x] **Step 5:** `git add site/js/review-sheet.js tests/node/review-sheet.test.js && git commit -m "feat(site): model lista za nastavnički pregled"` (committed and pushed on 2026-11-30 at the user's request).

**Follow-up:** Regression coverage was added on 2026-11-30 after static review; the verified implementation and plan updates were committed and pushed.

### Task 2: Print page

**Files:**
- Create: `site/pregled/index.html` (copy of `site/mapa/index.html`: `data-page="review"`, script `../js/pages/review.js`, title from the same pattern)
- Create: `site/js/pages/review.js`
- Modify: `site/js/strings.js` (keys `review.*`), `site/css/zg.css` (`@media print` block at line 1224 and `.zg-sheet*` classes), `site/js/pages/about.js` and `site/js/pages/map.js` (links)
- Test: `tests/node/strings.test.js` already fails on a used key that is missing; `tests/node/urls.test.js` gets a case for `hrefTo("pregled/", {razred: 5})`.

**Interfaces:**
- Consumes: `sheetOf` (Task 1), `loadIndex`, `loadGrade`, `loadOutcomes` (`site/js/data.js`), `renderInto` (`site/js/katex.js`), `renderFigure` (`site/js/figure.js`), `parseHash`, `hrefTo`, `t`, `esc`, `initCommon` (`site/js/common.js`).
- Strings (Serbian Latin, final wording is the implementer's within these meanings): `review.title` („List za pregled: ${n}. razred“), `review.lead` (what the sheet is for and how a review gets recorded), `review.pick` (choose a grade), `review.grade.missing` (no such grade), `review.print` („Štampaj“), `review.topic.questions.none`, `review.answer` („Tačan odgovor: ${answer}“), `review.choice.correct` („(tačno)“), `review.check.done` („☐ Pregledano“), `review.check.notes` („Primedbe:“), `review.prereqs` („Treba znati pre“), `map.detail.reviewSheet` (link from a topic to its grade's sheet), `about.review.title`, `about.review.text`.

- [ ] **Step 1:** Add the URL test case; `node --test "tests/node/**/*.test.js"` → FAIL.
- [ ] **Step 2:** Implement the page: without `razred`, a list of grades 1–8 linking to `#razred=N`; with it, the sheet: per topic its name, unit, summary, mastery list, outcomes (text and page from `loadOutcomes`), prerequisites, then each question with level, prompt (KaTeX), figure, options with the right one marked by `review.choice.correct`, the answer, the explanation, and the two check lines. A „Štampaj“ button calls `window.print()`.
- [ ] **Step 3:** Print CSS: hide `.zg-header`, `.zg-draft`, buttons; `.zg-sheet-topic { break-inside: avoid; }`; black text on white.
- [ ] **Step 4:** `node --test "tests/node/**/*.test.js" && python3 -m zg build && python3 -m zg all` → PASS. Then `python3 -m zg serve`, open `http://127.0.0.1:8765/pregled/#razred=1` and `cir/pregled/#razred=1`, print preview in the browser: grade 1 fits topic by topic, Cyrillic mirror renders.
- [ ] **Step 5:** `git add site/pregled site/js/pages/review.js site/js/strings.js site/css/zg.css site/js/pages/about.js site/js/pages/map.js tests/node/urls.test.js && git commit -m "feat(site): list za pregled po razredu"`

### Task 3: `zg review add`

**Files:**
- Create: `zg/review.py`
- Modify: `zg/__main__.py` (command `review add`)
- Test: `tests/test_review.py`

**Interfaces:**
- Produces: `add_review(corpus: Corpus, path: Path, topic_id: str, name: str, role: str, date: str, note: str | None = None, replace: bool = False) -> None`. It raises `ValueError` with a Serbian message when the topic is unknown or is an alias (the message names the current id), when `name`/`role` are empty, when `date` is not a real `YYYY-MM-DD` date (`datetime.date.fromisoformat`), or when a review exists and `replace` is false. It writes with `jsonio.dump` (canonical, keys sorted) and creates `data/review/` when it is missing.
- CLI: `review add --topic ID --name TEXT --role TEXT --date YYYY-MM-DD [--note TEXT] [--replace]`; prints `upisano: <topic id>`.

- [ ] **Step 1: Write the failing tests:** add to an empty temp file → file holds exactly one record with the given fields and no `note` key when none given; unknown topic → `ValueError` mentioning the id; `date="2026-02-30"` → `ValueError`; second add without `replace` → `ValueError`, with `replace=True` → overwritten; after any successful add, `zg.checks.schema` on a corpus loaded from that root reports no `data/review/teachers.json` issue.
- [ ] **Step 2:** `python3 -m unittest tests.test_review -v` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `python3 -m unittest discover -s tests -q && python3 -m zg all` → PASS.
- [ ] **Step 5:** `git add zg/review.py zg/__main__.py tests/test_review.py && git commit -m "feat(zg): upis nastavničkog pregleda"`

### Task 4: Docs

**Files:** `CONTRIBUTING.md` (section „Pregled nastavnika“: print the sheet, mark it, record with `review add`, consent and initials), `docs/poznata-ogranicenja.md` §1 (drop „Danas ne postoji list za štampu“; describe the sheet), `docs/format-podataka.md` §13 (the command).

- [ ] **Step 1:** Edit the three files.
- [ ] **Step 2:** `python3 -m zg all` → `SVE PROŠLO`.
- [ ] **Step 3:** `git add CONTRIBUTING.md docs/poznata-ogranicenja.md docs/format-podataka.md && git commit -m "docs: kako nastavnik pregleda razred"`
