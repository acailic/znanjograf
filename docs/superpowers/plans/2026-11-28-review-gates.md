# Review Gates Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every review pass reproducible from the repository alone: the blind-solve and edge-review procedure moves out of the ignored `_work/` into `zg` and `docs/briefs/`, and the two gates that never ran (`classify`, `cueing`, spec §9.6–9.7) get their commands.

**Architecture:** Each reviewer-facing pass is a pair of pure functions, a `sheet` that hides what the reviewer must not see and a `diff`/`judge` that compares the returned file with the bank. `__main__.py` exposes the pair as subcommands. Marking the ledger stays a separate, explicit `zg ledger mark`. Sheets and answers keep living in the ignored scratch dir `_work/blind/`; briefs (the instructions reviewers read) are tracked in `docs/briefs/`.

**Tech Stack:** Python 3.12 standard library (`fractions`, `random`, `json`), `unittest`.

**Spec:** `docs/superpowers/specs/2026-11-26-znanjograf-design.md` §9.4–9.8; `docs/superpowers/specs/2026-11-28-poredjenje-cn-math-taxonomy.md` §3 items 3 and 4.

## Global Constraints

- Python standard library only; no `eval`. Check expressions are evaluated only through `dsl.parse` + `mathcheck.evaluate`.
- A sheet never contains `answer`, `check`, `explanation`, `level`, `topic` or `points_to`.
- Sheets default to Cyrillic (`script="cyr"`), as `blind sheet` does, using the corpus digraph lexicon.
- Briefs are Serbian Latin and name paths relative to the repository root, never an absolute home path.
- Tool messages Serbian Latin; exit code 1 and `putanja: šta: zašto` lines on failure.
- `python3 -m unittest discover -s tests -q` and `python3 -m zg all` green before each commit.

## Review Focus

1. An answers file that names a question id not in the grade: reported as `unknown`, never silently dropped.
2. A solver `check` that does not parse (`(+ 2`): treated as a different check, not as an exception that aborts the whole diff.
3. `--stale` when nothing is stale: the sheet is empty and the command says so (`nema zastarelih zadataka`), exit 0.
4. Cueing on a grade with no choice questions: `n = 0`, `p = 1`, passes, and the output says there was nothing to test.
5. Classifier names a topic id that does not exist: reason `topic`, not a crash.

---

### Task 1: Briefs in the repository

**Files:**
- Create: `docs/briefs/solver.md`, `docs/briefs/reader.md`, `docs/briefs/edge-review.md` (from `_work/blind/SOLVER-BRIEF.md`, `READER-BRIEF.md`, `EDGE-REVIEW-BRIEF.md`)
- Modify: `docs/autorski-vodic.md` (one paragraph linking the three briefs from the section on review passes)

- [ ] **Step 1:** Copy the three briefs; replace the absolute repository path with „koren repozitorijuma“; keep `_work/blind/…` paths as the scratch location; replace references to `_work/blind/*.py` with the `zg` commands from Tasks 2–3 (`python3 -m zg blind sheet …`, `python3 -m zg edges packet …`).
- [ ] **Step 2:** `grep -rn "/Users/" docs/briefs` → no output.
- [ ] **Step 3:** `python3 -m zg all` → `SVE PROŠLO` (lint does not read `docs/`, this is a guard against unrelated breakage).
- [ ] **Step 4:** `git add docs/briefs docs/autorski-vodic.md && git commit -m "docs(briefs): uputstva za slepe pregledače u repozitorijumu"`

### Task 2: Blind pass: stale-only sheets, slices, equivalent checks

**Files:**
- Modify: `zg/blind.py`, `zg/__main__.py` (`blind sheet`, `blind diff` arguments)
- Test: `tests/test_blind.py`, `tests/test_cli.py`

**Interfaces:**
- Produces in `zg/blind.py`:
  - `make_sheet(corpus, grade, script=CYRILLIC, seed=None, only: set[str] | None = None) -> dict` — `only` keeps just those ids
  - `split_sheet(sheet: dict, slices: int) -> list[dict]` — contiguous parts of the shuffled items, sizes differ by at most 1, each part keeps `grade` and `script`
  - `accept_equivalent(corpus, answers: dict, hand: dict[str, str] | None = None) -> tuple[dict, list[str]]` — returns a copy of `answers` where an entry whose `check` reads differently but evaluates to the bank's value (or whose id is in `hand`) gets the bank's `check`, plus the accepted ids in file order
  - `diff(corpus, grade, answers, only: set[str] | None = None) -> list[dict]` — new reason `unknown` for answered ids that are not questions of the grade
- CLI: `blind sheet --grade N [--script] [--seed] [--stale] [--out-dir DIR [--slices K]]` writes `DIR/g<N>-slice-<k>.json` for k = 1…K (K defaults to 1); without `--out-dir` it prints one sheet as today; `blind diff --grade N --answers F [F …] [--accept HAND.json] [--stale]` merges answer files in order, applies `accept_equivalent`, prints accepted count and failures by reason.

- [ ] **Step 1: Write the failing tests**

```python
def test_only_limits_sheet(self):
    sheet = blind.make_sheet(self.corpus, 1, script="lat", seed=1, only={"mat-sabiranje-do-10-q1"})
    self.assertEqual([item["id"] for item in sheet["items"]], ["mat-sabiranje-do-10-q1"])

def test_split_sizes(self):
    sheet = {"grade": 1, "script": "lat", "items": [{"id": str(i)} for i in range(10)]}
    parts = blind.split_sheet(sheet, 3)
    self.assertEqual([len(p["items"]) for p in parts], [4, 3, 3])
    self.assertEqual([i["id"] for p in parts for i in p["items"]], [str(i) for i in range(10)])

def test_equivalent_check_accepted(self):
    q = self.corpus.questions["mat-sabiranje-do-20-q3"]  # check "(+ 8 7)"
    answers = {q["id"]: {**solver_entry(q), "check": "(+ 7 8)"}}
    fixed, accepted = blind.accept_equivalent(self.corpus, answers)
    self.assertEqual(accepted, [q["id"]])
    self.assertEqual(fixed[q["id"]]["check"], q["check"])
    self.assertEqual(answers[q["id"]]["check"], "(+ 7 8)")  # input untouched

def test_unparsable_check_not_accepted(self):
    q = self.corpus.questions["mat-sabiranje-do-20-q3"]
    answers = {q["id"]: {**solver_entry(q), "check": "(+ 2"}}
    self.assertEqual(blind.accept_equivalent(self.corpus, answers)[1], [])

def test_unknown_id_reported(self):
    failures = blind.diff(self.corpus, 1, {**all_correct_answers(1), "mat-nema-q9": {"answer": "1"}})
    self.assertIn({"id": "mat-nema-q9", "reasons": ["unknown"]}, failures)
```

(`solver_entry(q)` and `all_correct_answers(grade)` are small helpers in the test module that build a perfect entry from the bank: same `answer`, same `check`, `unique: True`, `assumptions: []`, every wrong option rated 0.) CLI tests: `blind sheet --stale` on a temp corpus whose ledger has every id but one marked prints a sheet with exactly that id; with nothing stale it prints `nema zastarelih zadataka` and exits 0.

- [ ] **Step 2:** `python3 -m unittest tests.test_blind tests.test_cli -v` → new tests FAIL.
- [ ] **Step 3:** Implement. `--stale` uses `ledger.stale("blind-solve", corpus, path)` restricted to the grade's question ids.
- [ ] **Step 4:** `python3 -m unittest discover -s tests -q && python3 -m zg all` → PASS.
- [ ] **Step 5:** `git add zg/blind.py zg/__main__.py tests/test_blind.py tests/test_cli.py && git commit -m "feat(blind): zastareli zadaci, delovi lista i prijem istog računa"`

### Task 3: Edge-review packets

**Files:**
- Create: `zg/edgereview.py`
- Modify: `zg/__main__.py` (new command `edges packet`)
- Test: `tests/test_edgereview.py`

**Interfaces:**
- Produces: `packets(corpus, grade: int, size: int = 24, only: set[str] | None = None) -> list[list[dict]]`. One item per edge of the grade (edge id as in `ledger.edge_id`): `{"edge", "strength", "reason", "topic": {"id","name","summary","mastery"}, "requires": {…same…}, "topic_questions": [standard questions of the topic: "id","prompt","choices","answer"], "requires_questions": [every question of the prerequisite, same keys]}`. Order: area `numbers`, then `geometry`, then `data`, then file order.
- CLI: `edges packet --grade N [--size 24] [--stale] [--out-dir _work/blind]` writes `g<N>-edges-<k>.json`; `--stale` uses `ledger.stale("edges", …)`.

- [ ] **Step 1: Write the failing tests:** on the fixture, `packets(corpus, 2, size=4)` has `ceil(6/4) = 2` packets of 4 and 2 items; every item's `topic_questions` are all `level == "standard"`; no item carries `explanation` or `check`; `only={first edge id}` gives one packet with one item.
- [ ] **Step 2:** `python3 -m unittest tests.test_edgereview -v` → FAIL.
- [ ] **Step 3:** Implement (port of `_work/blind/edge_packet.py`, reading only the `Corpus`).
- [ ] **Step 4:** `python3 -m unittest discover -s tests -q && python3 -m zg all` → PASS.
- [ ] **Step 5:** `git add zg/edgereview.py zg/__main__.py tests/test_edgereview.py && git commit -m "feat(zg): paketi za protivnički pregled grana"`

### Task 4: Blind classifier (`classify`)

**Files:**
- Create: `zg/classify.py`, `docs/briefs/classifier.md`
- Modify: `zg/__main__.py` (command `classify sheet|diff`), `docs/poznata-ogranicenja.md` (the paragraph that says the classifier has no command)
- Test: `tests/test_classify.py`

**Interfaces:**
- Produces:
  - `make_sheet(corpus, grade, script="cyr", seed=None) -> dict` → `{"grade","script","catalog","items"}`; `items` as `blind.make_sheet` items; `catalog` = every topic with `grade <= grade` as `{"id","grade","name","summary"}`, texts in the sheet's script.
  - `diff(corpus, grade, answers) -> list[dict]` — `answers[qid] = {"topic": str, "level": "basic"|"standard", "grade": int}`; reasons in order `missing`, `topic` (not the question's topic), `level` (not the question's level), `grade` (not an int 1–8, or greater than the topic's grade), `unknown`.
- CLI: `classify sheet --grade N [--script cyr|lat] [--seed S] [--out FILE]`; `classify diff --grade N --answers FILE [FILE …]`.
- Brief: what the classifier sees and must return, and that it must not open any file but its sheet (same shape as `docs/briefs/solver.md`).

- [ ] **Step 1: Write the failing tests:** a perfect answer set gives `[]`; wrong topic → `["topic"]`; level swapped → `["level"]`; `grade` = topic grade + 1 → `["grade"]`; `grade` = `"3"` (string) → `["grade"]`; nonexistent topic id → `["topic"]`; the sheet has no key `level`, `topic`, `answer` anywhere (walk the JSON); catalog of grade 1 has only grade-1 topics.
- [ ] **Step 2:** `python3 -m unittest tests.test_classify -v` → FAIL.
- [ ] **Step 3:** Implement; CLI `classify diff` prints failures by reason and exits 1 when any.
- [ ] **Step 4:** `python3 -m unittest discover -s tests -q && python3 -m zg all` → PASS.
- [ ] **Step 5:** `git add zg/classify.py zg/__main__.py docs/briefs/classifier.md docs/poznata-ogranicenja.md tests/test_classify.py && git commit -m "feat(zg): slepi klasifikator zadataka"`

### Task 5: Option cueing test (`cueing`)

**Files:**
- Create: `zg/cueing.py`, `docs/briefs/cueing.md`
- Modify: `zg/__main__.py` (command `cueing sheet|diff`), `docs/poznata-ogranicenja.md`
- Test: `tests/test_cueing.py`

**Interfaces:**
- Produces:
  - `ALPHA = Fraction(1, 20)`
  - `make_sheet(corpus, grade, script="cyr", seed=None) -> dict` → items `{"id", "choices": [{"id","text"}]}` for `type == "choice"` only, no prompt, no figure; option order shuffled with `random.Random(seed)`.
  - `p_value(option_counts: list[int], hits: int) -> Fraction` — exact upper tail P(X ≥ hits) of the sum of independent Bernoulli(1/m_i); dynamic programming over counts in `Fraction`.
  - `judge(corpus, grade, answers: dict[str, str]) -> dict` → `{"n": int, "hits": int, "p": Fraction, "passed": bool, "guessed": [ids answered right, file order]}`; `passed = p >= ALPHA`; an unanswered question counts as a miss.
- CLI: `cueing sheet --grade N [--script cyr|lat] [--seed S] [--out FILE]`; `cueing diff --grade N --answers FILE` (answers: `{question id: option id}`). `cueing diff` prints `n`, `hits`, `p` as a decimal with 4 places and, when not passed, the guessed ids as candidates to rewrite; exit 1 when not passed.

- [ ] **Step 1: Write the failing tests**

```python
def test_p_value_exact(self):
    self.assertEqual(cueing.p_value([4] * 10, 10), Fraction(1, 4 ** 10))
    self.assertEqual(cueing.p_value([2, 4], 2), Fraction(1, 8))
    self.assertEqual(cueing.p_value([2, 4], 0), 1)
    self.assertEqual(cueing.p_value([3, 3, 3], 1), 1 - Fraction(2, 3) ** 3)
    self.assertEqual(cueing.p_value([], 0), 1)

def test_sheet_hides_prompt(self):
    sheet = cueing.make_sheet(self.corpus, 1, script="lat", seed=3)
    self.assertTrue(all(set(item) == {"id", "choices"} for item in sheet["items"]))

def test_all_right_fails_on_enough_questions(self):
    # fixture grade with k choice questions; every answer right
    result = cueing.judge(self.corpus, 1, {q["id"]: q["answer"] for q in choice_questions(1)})
    self.assertEqual(result["hits"], result["n"])
    self.assertEqual(result["passed"], result["p"] >= cueing.ALPHA)
```

- [ ] **Step 2:** `python3 -m unittest tests.test_cueing -v` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `python3 -m unittest discover -s tests -q && python3 -m zg all` → PASS.
- [ ] **Step 5:** `git add zg/cueing.py zg/__main__.py docs/briefs/cueing.md docs/poznata-ogranicenja.md tests/test_cueing.py && git commit -m "feat(zg): test ponuda"`

### Task 6 (only after the owner decides §5.3 of the comparison spec): Evidence

**Files:**
- Modify: `zg/__main__.py` (`--keep` on `blind diff`, `classify diff`, `cueing diff`)
- Create: `evidence/README.md`

- [ ] **Step 1:** Test in `tests/test_cli.py`: `blind diff … --keep` on a temp root writes `evidence/blind-solve/g<N>-<YYYY-MM-DD>.json` with the merged answers and the accepted ids; without `--keep` nothing is written.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Full suite + `zg all` → PASS.
- [ ] **Step 5:** `git commit -m "feat(zg): odgovori pregledača kao dokaz"`
