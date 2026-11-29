# Doc Counts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every count a reader sees in `README.md` or `docs/*.md` is generated from `data/` and checked by `python3 -m zg all`, so a hand-typed number can no longer go stale.

**Architecture:** Generalise the README stats markers to named blocks `<!-- zg:NAME -->…<!-- /zg:NAME -->` that may appear in `README.md` and any `docs/*.md`. `zg/report.py` maps each block name to a generator; `report --write` fills every block, and `report --check` fails on any stale or unknown block. Serbian number words and grade ranges move to a small `zg/wording.py` that `build.py` and `report.py` share.

**Tech Stack:** Python 3.12 standard library, `unittest`.

**Spec:** `docs/superpowers/specs/2026-11-28-poredjenje-cn-math-taxonomy.md` (§3, items 2 and 12); `docs/superpowers/specs/2026-11-26-znanjograf-design.md` §1 („Svaki broj u README-u generiše alat“).

## Global Constraints

- Python standard library only in `zg/`. No `eval`.
- English identifiers, Serbian content; tool messages are Serbian Latin.
- Serbian number agreement: 1 tema / 2–4 teme / 5+ tema (11–14 always "many"); same for `grana/grane/grana` and `zadatak/zadatka/zadataka`.
- Space as thousands separator for n ≥ 1000 (`1 040`).
- `README.cir.md` stays generated from `README.md` by `build.cyrillic_readme`; nothing else under `docs/` gets a Cyrillic twin.
- `python3 -m zg all` must be green before each commit.

## Review Focus

1. A doc with an opening marker but no closing marker: `--write` must refuse with `putanja: …` and change nothing, not truncate the file.
2. A block name with no generator (typo `zg:stat`): `--check` and `--write` both fail and name the file and the block.
3. The same block twice in one file: both copies are filled and both are checked.
4. CRLF line endings in a doc: blocks are still found and the file keeps its line endings.
5. A doc with no markers at all is left byte-identical by `--write`.

---

### Task 1: `zg/wording.py`

**Files:**
- Create: `zg/wording.py`
- Modify: `zg/build.py:139-163` (delete `_grades_text`, `_run_parts`; import from `wording`)
- Test: `tests/test_wording.py`

**Interfaces:**
- Produces: `count_word(n: int, one: str, few: str, many: str) -> str`, `grades_text(grades: list[int], every: list[int]) -> str` (moved verbatim from `build._grades_text`).

- [ ] **Step 1: Write the failing tests**

```python
class CountWordTest(unittest.TestCase):
    def test_forms(self):
        cases = {1: "1 tema", 2: "2 teme", 4: "4 teme", 5: "5 tema", 11: "11 tema", 12: "12 tema",
                 14: "14 tema", 21: "21 tema", 22: "22 teme", 25: "25 tema", 101: "101 tema",
                 112: "112 tema", 233: "233 teme", 1040: "1 040 tema"}
        for n, expected in cases.items():
            self.assertEqual(wording.count_word(n, "tema", "teme", "tema"), expected)

class GradesTextTest(unittest.TestCase):
    def test_moved_unchanged(self):
        every = list(range(1, 9))
        self.assertEqual(wording.grades_text([1, 2, 3, 4], every), "za 1–4. razred")
        self.assertEqual(wording.grades_text([1, 5], every), "za 1. i 5. razred")
        self.assertEqual(wording.grades_text(every, every), "za sve razrede")
        self.assertEqual(wording.grades_text([], every), "ni za jedan razred")
```

- [ ] **Step 2:** `python3 -m unittest tests.test_wording -v` → FAIL (`No module named 'zg.wording'`).
- [ ] **Step 3:** Create `zg/wording.py`; move `_grades_text`/`_run_parts` there as `grades_text`/`_run_parts`; `build.draft_notice` calls `wording.grades_text`.
- [ ] **Step 4:** `python3 -m unittest discover -s tests -q` → all pass (draft-notice tests in `tests/test_build.py` prove the move).
- [ ] **Step 5:** `git add zg/wording.py zg/build.py tests/test_wording.py && git commit -m "refactor(zg): broj i opseg razreda u zg/wording"`

### Task 2: Named blocks in README and docs

**Files:**
- Modify: `zg/report.py` (add block API; keep `readme_block`, `START`, `END` for compatibility)
- Modify: `zg/__main__.py:86-132` (`run_report` writes and checks every doc)
- Modify: `docs/program.md:103`, `docs/poznata-ogranicenja.md:5` (replace typed counts by a `content` block)
- Test: `tests/test_report.py`, `tests/test_cli.py`

**Interfaces:**
- Consumes: `wording.count_word`, `wording.grades_text`.
- Produces in `zg/report.py`:
  - `BLOCK_RE = re.compile(r"<!-- zg:([a-z][a-z-]*) -->(\r?\n)(.*?)(\r?\n)<!-- /zg:\1 -->", re.S)`
  - `generators(corpus: Corpus) -> dict[str, str]` → `{"stats": readme_block(corpus), "content": content_sentence(corpus)}`
  - `content_sentence(corpus: Corpus) -> str`
  - `fill_blocks(text: str, corpus: Corpus) -> str` — raises `ValueError` on an unknown name or an unclosed `<!-- zg:` marker
  - `stale_blocks(text: str, corpus: Corpus) -> list[str]` — names whose inner text differs; unknown names are reported as `"?" + name`
  - `doc_files(root: Path) -> list[Path]` → `README.md` plus sorted `docs/*.md` that contain `<!-- zg:`

`content_sentence` wording (no verb, so no agreement beyond the nouns):
`"U podacima: {count_word(t,'tema','teme','tema')}, {count_word(e,'grana','grane','grana')} i {count_word(q,'zadatak','zadatka','zadataka')}; teme su upisane {grades_text(with_topics, every)}"` + (`"; zadataka još nema {grades_text(without_questions, every)}"` when that list is not empty) + `"."`

- [ ] **Step 1: Write the failing tests** in `tests/test_report.py`:

```python
class BlocksTest(unittest.TestCase):
    def setUp(self):
        self.corpus = helpers.fixture_corpus()

    def test_content_sentence_on_fixture(self):
        self.assertEqual(report.content_sentence(self.corpus),
                         "U podacima: 8 tema, 8 grana i 32 zadatka; teme su upisane za sve razrede.")

    def test_fill_replaces_every_known_block(self):
        text = "a\n<!-- zg:content -->\nstaro\n<!-- /zg:content -->\nb\n<!-- zg:content -->\n\n<!-- /zg:content -->\n"
        filled = report.fill_blocks(text, self.corpus)
        self.assertEqual(filled.count(report.content_sentence(self.corpus)), 2)
        self.assertEqual(report.stale_blocks(filled, self.corpus), [])

    def test_unknown_block_fails(self):
        with self.assertRaisesRegex(ValueError, "zg:stat"):
            report.fill_blocks("<!-- zg:stat -->\nx\n<!-- /zg:stat -->\n", self.corpus)
        self.assertEqual(report.stale_blocks("<!-- zg:stat -->\nx\n<!-- /zg:stat -->\n", self.corpus), ["?stat"])

    def test_unclosed_marker_fails(self):
        with self.assertRaisesRegex(ValueError, "zatvara"):
            report.fill_blocks("<!-- zg:content -->\nx\n", self.corpus)

    def test_crlf_kept(self):
        text = "<!-- zg:content -->\r\nx\r\n<!-- /zg:content -->\r\n"
        self.assertIn("\r\n", report.fill_blocks(text, self.corpus))

    def test_text_without_markers_unchanged(self):
        self.assertEqual(report.fill_blocks("nema oznaka\n", self.corpus), "nema oznaka\n")
```

and in `tests/test_cli.py` (pattern of the existing `report --check` tests, on `helpers.write_corpus` in a temp root): a `docs/program.md` with a stale `content` block makes `main(["--root", root, "report", "--check"])` return 1 and print `docs/program.md`; after `report --write` the same check returns 0.

- [ ] **Step 2:** `python3 -m unittest tests.test_report tests.test_cli -v` → the new tests FAIL.
- [ ] **Step 3:** Implement the block API in `zg/report.py`; `check_readme` becomes `stale_blocks(text, corpus) == []` for README. In `run_report`, loop over `report.doc_files(root)`: `--write` writes each changed file and regenerates `README.cir.md`; `--check` prints `"{relative path}: blok „{name}“ nije tekući; pokreni: python3 -m zg report --write"` per stale block and returns 1.
- [ ] **Step 4:** Rewrite `docs/program.md:103` and `docs/poznata-ogranicenja.md:5` so that every count and every "which grades have content" claim sits in a `<!-- zg:content -->` block on its own lines; the surrounding prose keeps no number. Then run `python3 -m zg report --write`.
- [ ] **Step 5:** `python3 -m unittest discover -s tests -q && python3 -m zg all` → PASS, ends `SVE PROŠLO`.
- [ ] **Step 6:** `git add zg/report.py zg/__main__.py tests/test_report.py tests/test_cli.py docs/program.md docs/poznata-ogranicenja.md README.md README.cir.md && git commit -m "feat(report): brojevi u dokumentima dolaze iz podataka"`

### Task 3: Hard and soft edges in the README table

**Files:**
- Modify: `zg/report.py` (`stats()` adds `hard`/`soft` per grade; `HEADER` and `readme_block`)
- Test: `tests/test_report.py` (`test_fixture_counts` and the README block test get the new columns)

**Interfaces:**
- Produces: `stats(corpus)["by_grade"][g]` gains `"hard": int, "soft": int`; `HEADER = "| Razred | Ishodi programa | Teme | Grane | Čvrste | Meke | Zadaci |"`.

- [ ] **Step 1:** Update the expected dicts in `test_fixture_counts` (fixture totals: hard 6, soft 2; split them per grade from `tests/fixtures/raw.py`) and assert the block's second line is `"|---|---|---|---|---|---|---|"`.
- [ ] **Step 2:** `python3 -m unittest tests.test_report -v` → FAIL.
- [ ] **Step 3:** Implement; `python3 -m zg report --write`.
- [ ] **Step 4:** `python3 -m unittest discover -s tests -q && python3 -m zg all` → PASS.
- [ ] **Step 5:** `git add zg/report.py tests/test_report.py README.md README.cir.md && git commit -m "feat(report): čvrste i meke grane u tabeli"`
