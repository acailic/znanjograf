import contextlib
import io
import json
import tempfile
import unittest
from pathlib import Path

from zg import __main__ as cli
from zg import jsonio, ledger
from tests import helpers
from tests.test_blind import all_correct_answers


class CliTest(unittest.TestCase):
    """Global options (``--root``, ``--subject``) come before the command."""

    def run_cli(self, *argv):
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            code = cli.main(list(argv))
        return code, output.getvalue()

    def fixture_root(self) -> Path:
        root = Path(self.tmp.name)
        return helpers.write_corpus(root, helpers.fixture_raw())

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)

    def test_validate_passes_on_the_fixture(self):
        code, out = self.run_cli("--root", str(self.fixture_root()), "validate")
        self.assertEqual(code, 0, out)
        self.assertTrue(out.endswith("OK\n"), out)

    def test_validate_reports_a_broken_record_with_its_path(self):
        root = self.fixture_root()
        file = root / "data" / "math" / "g1" / "topics.json"
        topics = jsonio.load(file)
        topics[0]["nepostojeca"] = 1
        jsonio.dump(topics, file)
        code, out = self.run_cli("--root", str(root), "validate")
        self.assertEqual(code, 1)
        self.assertIn("data/math/g1/topics.json: mat-brojevi-do-10: V2-unknown-field:", out)
        self.assertIn("1 greška", out)

    def test_every_gate_is_wired(self):
        for gate, modules in cli.GATES.items():
            for module in modules:
                self.assertIsNotNone(cli._load(module), f"{module} nije uvezen")

    def test_report_write_fills_the_block_and_the_cyrillic_twin(self):
        root = self.fixture_root()
        (root / "README.md").write_text("# Proba\n\nTekst na latinici.\n", encoding="utf-8")
        code, out = self.run_cli("--root", str(root), "report", "--check")
        self.assertEqual(code, 1)
        code, out = self.run_cli("--root", str(root), "report", "--write")
        self.assertEqual(code, 0, out)
        readme = (root / "README.md").read_text(encoding="utf-8")
        self.assertIn(cli.README_BEGIN, readme)
        self.assertIn("Ukupno", readme)
        twin = (root / "README.cir.md").read_text(encoding="utf-8")
        self.assertIn("Текст на латиници.", twin)
        self.assertEqual(self.run_cli("--root", str(root), "report", "--check")[0], 0)
        (root / "README.cir.md").write_text(twin + "izmena", encoding="utf-8")
        self.assertEqual(self.run_cli("--root", str(root), "report", "--check")[0], 1)

    def test_report_checks_and_writes_blocks_in_docs(self):
        root = self.fixture_root()
        (root / "README.md").write_text("# Proba\n\nTekst na latinici.\n", encoding="utf-8")
        code, out = self.run_cli("--root", str(root), "report", "--write")
        self.assertEqual(code, 0, out)
        docs = root / "docs"
        docs.mkdir()
        (docs / "program.md").write_text(
            "Prije.\n\n<!-- zg:content -->\nstaro\n<!-- /zg:content -->\n\nPosle.\n", encoding="utf-8"
        )
        code, out = self.run_cli("--root", str(root), "report", "--check")
        self.assertEqual(code, 1)
        self.assertIn("docs/program.md", out)
        self.assertIn("blok „content“ nije tekući", out)
        code, out = self.run_cli("--root", str(root), "report", "--write")
        self.assertEqual(code, 0, out)
        text = (docs / "program.md").read_text(encoding="utf-8")
        self.assertIn("32 zadatka", text)
        self.assertNotIn("staro", text)
        self.assertEqual(self.run_cli("--root", str(root), "report", "--check")[0], 0)

    def test_report_write_refuses_unknown_and_unclosed_blocks(self):
        root = self.fixture_root()
        (root / "README.md").write_text("# Proba\n\nTekst na latinici.\n", encoding="utf-8")
        code, out = self.run_cli("--root", str(root), "report", "--write")
        self.assertEqual(code, 0, out)
        docs = root / "docs"
        docs.mkdir()
        broken = docs / "program.md"
        broken.write_text("<!-- zg:stat -->\nx\n<!-- /zg:stat -->\n", encoding="utf-8")
        code, out = self.run_cli("--root", str(root), "report", "--check")
        self.assertEqual(code, 1)
        self.assertIn("docs/program.md", out)
        self.assertIn("nepoznat", out)
        before = broken.read_text(encoding="utf-8")
        code, out = self.run_cli("--root", str(root), "report", "--write")
        self.assertEqual(code, 1)
        self.assertIn("docs/program.md", out)
        self.assertIn("nepoznat", out)
        self.assertEqual(broken.read_text(encoding="utf-8"), before)  # nothing is written
        broken.write_text("uvod\n\n<!-- zg:content -->\nx\n", encoding="utf-8")
        before = broken.read_text(encoding="utf-8")
        code, out = self.run_cli("--root", str(root), "report", "--write")
        self.assertEqual(code, 1)
        self.assertIn("zatvaraju", out)
        self.assertEqual(broken.read_text(encoding="utf-8"), before)  # the file is not truncated

    def test_verify_and_build_read_a_stored_decimal_as_a_decimal(self):
        import json
        from zg import build

        root = self.fixture_root()
        file = root / "data" / "math" / "g2" / "questions.json"
        questions = jsonio.load(file)
        for question in questions:
            if question["id"] == "mat-oduzimanje-do-100-q2":
                question["answer"], question["check"] = "0.125", "(/ 1 8)"
        jsonio.dump(questions, file)
        code, out = self.run_cli("--root", str(root), "verify")
        self.assertEqual(code, 0, out)
        build.build_site(root, root / "_site")
        stored = jsonio.load(root / "_site" / "podaci" / "g2.lat.json")["questions"]["mat-oduzimanje-do-100-q2"]
        self.assertEqual(stored["answerRational"], ["1", "8"])

    def test_report_check_without_a_readme_says_so(self):
        root = self.fixture_root()  # a fresh fixture tree has no README at all
        code, out = self.run_cli("--root", str(root), "report", "--check")
        self.assertEqual(code, 1)
        self.assertIn("ne postoji", out)

    def test_blind_sheet_then_diff_round_trip(self):
        root = self.fixture_root()
        sheet = root / "sheet.json"
        code, out = self.run_cli("--root", str(root), "blind", "sheet", "--grade", "2", "--out", str(sheet))
        self.assertEqual(code, 0, out)
        items = jsonio.load(sheet)["items"]
        self.assertEqual(len(items), 16)
        for item in items:
            self.assertNotIn("answer", item)
            self.assertNotIn("explanation", item)
        answers = {}
        for item in items:
            question = helpers.fixture_corpus().questions[item["id"]]
            answers[item["id"]] = {
                "answer": question["answer"], "check": question["check"], "unique": True, "assumptions": [],
                "distractors": {choice["id"]: 0 for choice in question.get("choices", []) if choice["id"] != question["answer"]},
            }
        file = root / "answers.json"
        jsonio.dump(answers, file)
        code, out = self.run_cli("--root", str(root), "blind", "diff", "--grade", "2", "--answers", str(file))
        self.assertEqual(code, 0, out)
        answers["mat-oduzimanje-do-100-q1"]["unique"] = False
        del answers["mat-poredjenje-do-100-q3"]["distractors"]["c"]
        jsonio.dump(answers, file)
        code, out = self.run_cli("--root", str(root), "blind", "diff", "--grade", "2", "--answers", str(file))
        self.assertEqual(code, 1)
        self.assertIn("mat-oduzimanje-do-100-q1: unique", out)
        self.assertIn("mat-poredjenje-do-100-q3: distractor", out)

    def test_blind_sheet_stale_shows_exactly_the_unmarked_question(self):
        root = self.fixture_root()
        corpus = helpers.fixture_corpus()
        ids = [q["id"] for q in corpus.question_list if corpus.topics[q["topic"]]["grade"] == 1]
        marks = {qid: ledger.content_hash(corpus.questions[qid]) for qid in ids if qid != "mat-sabiranje-do-10-q1"}
        jsonio.dump({"blind-solve": marks}, root / "data" / "ledger.json")
        code, out = self.run_cli("--root", str(root), "blind", "sheet", "--grade", "1", "--script", "lat", "--stale")
        self.assertEqual(code, 0, out)
        sheet = json.loads(out)
        self.assertEqual([item["id"] for item in sheet["items"]], ["mat-sabiranje-do-10-q1"])

    def test_blind_sheet_stale_with_nothing_stale_says_so(self):
        root = self.fixture_root()
        corpus = helpers.fixture_corpus()
        ids = [q["id"] for q in corpus.question_list if corpus.topics[q["topic"]]["grade"] == 1]
        marks = {qid: ledger.content_hash(corpus.questions[qid]) for qid in ids}
        jsonio.dump({"blind-solve": marks}, root / "data" / "ledger.json")
        code, out = self.run_cli("--root", str(root), "blind", "sheet", "--grade", "1", "--stale")
        self.assertEqual(code, 0)
        self.assertIn("nema zastarelih zadataka", out)
        self.assertNotIn("items", out)  # no empty sheet is printed: there is nothing to solve

    def test_blind_sheet_stale_when_the_gate_never_ran_says_so(self):
        root = self.fixture_root()  # no ledger at all: the pass never ran, nothing can be stale
        code, out = self.run_cli("--root", str(root), "blind", "sheet", "--grade", "1", "--stale")
        self.assertEqual(code, 0)
        self.assertIn("nema zastarelih zadataka", out)

    def test_blind_sheet_out_dir_writes_slices(self):
        root = self.fixture_root()
        out_dir = root / "lists"
        code, out = self.run_cli(
            "--root", str(root), "blind", "sheet", "--grade", "2", "--script", "lat", "--seed", "5", "--out-dir", str(out_dir), "--slices", "3"
        )
        self.assertEqual(code, 0, out)
        files = sorted(out_dir.glob("g2-slice-*.json"))
        self.assertEqual([path.name for path in files], ["g2-slice-1.json", "g2-slice-2.json", "g2-slice-3.json"])
        parts = [jsonio.load(path) for path in files]
        self.assertEqual([len(part["items"]) for part in parts], [6, 5, 5])
        for part in parts:
            self.assertEqual((part["grade"], part["script"]), (2, "lat"))
        corpus = helpers.fixture_corpus()
        every = sorted(q["id"] for q in corpus.question_list if corpus.topics[q["topic"]]["grade"] == 2)
        self.assertEqual(sorted(item["id"] for part in parts for item in part["items"]), every)
        for path in files:  # every written path is said out loud
            self.assertIn(path.name, out)

    def test_blind_sheet_out_dir_defaults_to_one_file(self):
        root = self.fixture_root()
        out_dir = root / "lists"
        code, out = self.run_cli("--root", str(root), "blind", "sheet", "--grade", "2", "--script", "lat", "--out-dir", str(out_dir))
        self.assertEqual(code, 0, out)
        self.assertEqual([path.name for path in out_dir.glob("g2-slice-*.json")], ["g2-slice-1.json"])
        self.assertEqual(len(jsonio.load(out_dir / "g2-slice-1.json")["items"]), 16)

    def test_blind_diff_reports_unknown_ids(self):
        root = self.fixture_root()
        answers = all_correct_answers(helpers.fixture_corpus(), 2)
        answers["mat-nema-q9"] = {"answer": "1"}
        file = root / "answers.json"
        jsonio.dump(answers, file)
        code, out = self.run_cli("--root", str(root), "blind", "diff", "--grade", "2", "--answers", str(file))
        self.assertEqual(code, 1)
        self.assertIn("mat-nema-q9: unknown", out)

    def test_blind_diff_merges_files_and_accepts_equivalent_checks(self):
        root = self.fixture_root()
        corpus = helpers.fixture_corpus()
        answers = all_correct_answers(corpus, 2)
        answers["mat-sabiranje-do-100-q1"]["check"] = "(+ 45 23)"  # the same 68, written the other way
        first, second = root / "a.json", root / "b.json"
        jsonio.dump(dict(list(answers.items())[:8]), first)
        jsonio.dump(dict(list(answers.items())[8:]), second)
        code, out = self.run_cli("--root", str(root), "blind", "diff", "--grade", "2", "--answers", str(first), str(second))
        self.assertEqual(code, 0, out)
        self.assertIn("prihvaćeno istovetnih provera: 1", out)
        self.assertIn("mat-sabiranje-do-100-q1", out)

    def test_blind_diff_accept_file_of_hand_blessings(self):
        root = self.fixture_root()
        corpus = helpers.fixture_corpus()
        answers = all_correct_answers(corpus, 2)
        answers["mat-sabiranje-do-100-q1"]["check"] = "pedeset i osam"  # not a computation: only a hand can accept it
        hand = root / "hand.json"
        jsonio.dump({"mat-sabiranje-do-100-q1": "pedeset i osam"}, hand)
        file = root / "answers.json"
        jsonio.dump(answers, file)
        code, out = self.run_cli("--root", str(root), "blind", "diff", "--grade", "2", "--answers", str(file), "--accept", str(hand))
        self.assertEqual(code, 0, out)
        self.assertIn("prihvaćeno istovetnih provera: 1", out)
        answers["mat-sabiranje-do-100-q1"]["check"] = "nešto sasvim drugo"  # the blessing was for one wording
        jsonio.dump(answers, file)
        code, out = self.run_cli("--root", str(root), "blind", "diff", "--grade", "2", "--answers", str(file), "--accept", str(hand))
        self.assertEqual(code, 1)
        self.assertIn("mat-sabiranje-do-100-q1: check", out)

    def test_blind_diff_accept_refuses_a_malformed_hand_file(self):
        root = self.fixture_root()
        file = root / "answers.json"
        jsonio.dump(all_correct_answers(helpers.fixture_corpus(), 2), file)
        hand = root / "hand.json"
        jsonio.dump({"mat-sabiranje-do-100-q1": 5}, hand)
        code, out = self.run_cli("--root", str(root), "blind", "diff", "--grade", "2", "--answers", str(file), "--accept", str(hand))
        self.assertEqual(code, 1)
        self.assertIn("hand.json", out)
        self.assertIn("mora biti objekat", out)

    def test_blind_diff_stale_checks_only_the_stale_questions(self):
        root = self.fixture_root()
        corpus = helpers.fixture_corpus()
        stale = "mat-oduzimanje-do-100-q3"
        ids = [q["id"] for q in corpus.question_list if corpus.topics[q["topic"]]["grade"] == 2]
        jsonio.dump({"blind-solve": {qid: ledger.content_hash(corpus.questions[qid]) for qid in ids if qid != stale}}, root / "data" / "ledger.json")
        answers = all_correct_answers(corpus, 2)
        answers = {stale: answers[stale], "mat-nema-q9": {"answer": "1"}}  # only the stale one is answered
        file = root / "answers.json"
        jsonio.dump(answers, file)
        code, out = self.run_cli("--root", str(root), "blind", "diff", "--grade", "2", "--answers", str(file), "--stale")
        self.assertEqual(code, 1)
        self.assertIn("mat-nema-q9: unknown", out)
        self.assertNotIn("missing", out)  # the unanswered, up-to-date questions are not required

    def test_blind_diff_stale_with_nothing_stale_says_so(self):
        root = self.fixture_root()
        corpus = helpers.fixture_corpus()
        ids = [q["id"] for q in corpus.question_list if corpus.topics[q["topic"]]["grade"] == 2]
        jsonio.dump({"blind-solve": {qid: ledger.content_hash(corpus.questions[qid]) for qid in ids}}, root / "data" / "ledger.json")
        file = root / "answers.json"
        jsonio.dump(all_correct_answers(corpus, 2), file)
        code, out = self.run_cli("--root", str(root), "blind", "diff", "--grade", "2", "--answers", str(file), "--stale")
        self.assertEqual(code, 0)
        self.assertIn("nema zastarelih zadataka", out)

    def test_ledger_marks_a_grade_only_when_the_gate_is_clean(self):
        root = self.fixture_root()
        code, out = self.run_cli("--root", str(root), "ledger", "mark", "--gate", "verify", "--grade", "1")
        self.assertEqual(code, 0, out)
        self.assertIn("zabeleženo: 16 zapisa", out)
        self.assertEqual(self.run_cli("--root", str(root), "ledger", "mark", "--gate", "classify", "--grade", "1")[0], 0)
        file = root / "data" / "math" / "g1" / "questions.json"
        questions = jsonio.load(file)
        next(q for q in questions if q["id"] == "mat-brojevi-do-10-q1")["answer"] = "8"
        jsonio.dump(questions, file)
        code, out = self.run_cli("--root", str(root), "ledger", "mark", "--gate", "verify", "--grade", "1")
        self.assertEqual(code, 1)
        self.assertIn("ništa nije zabeleženo", out)
        status = json.loads(self.run_cli("--root", str(root), "status")[1])
        self.assertEqual(status["grades"]["1"]["gates"]["verify"]["verified"], 15)
        self.assertEqual(status["grades"]["1"]["gates"]["verify"]["stale"], ["mat-brojevi-do-10-q1"])

    def test_ledger_marks_only_the_ids_a_gate_passed(self):
        root = self.fixture_root()
        passed = root / "passed.json"
        jsonio.dump(["mat-brojevi-do-10-q1", "mat-brojevi-do-10-q2", "mat-brojevi-do-10-q3"], passed)
        code, out = self.run_cli("--root", str(root), "ledger", "mark", "--gate", "classify", "--grade", "1", "--only-ids", str(passed))
        self.assertEqual(code, 0, out)
        self.assertIn("zabeleženo: 3 zapisa", out)
        status = json.loads(self.run_cli("--root", str(root), "status")[1])
        gate = status["grades"]["1"]["gates"]["classify"]
        self.assertEqual(gate["verified"], 3)
        self.assertEqual(len(gate["stale"]), 13)  # the other questions of the grade: the gate ran and did not pass them
        self.assertFalse(gate.get("never_run"))
        # an id from another grade is refused, and nothing is marked
        jsonio.dump(["mat-brojevi-do-10-q1", "mat-sabiranje-do-100-q1"], passed)
        code, out = self.run_cli("--root", str(root), "ledger", "mark", "--gate", "classify", "--grade", "1", "--only-ids", str(passed))
        self.assertEqual(code, 1)
        self.assertIn("mat-sabiranje-do-100-q1: nije zapis 1. razreda", out)
        # an empty list marks nothing
        jsonio.dump([], passed)
        code, out = self.run_cli("--root", str(root), "ledger", "mark", "--gate", "classify", "--grade", "1", "--only-ids", str(passed))
        self.assertEqual(code, 1)
        self.assertIn("ništa za beleženje", out)

    def test_ledger_except_records_a_classify_exception(self):
        root = self.fixture_root()
        corpus = helpers.fixture_corpus()
        qid = "mat-brojevi-do-10-q1"
        grade1 = [q["id"] for q in corpus.question_list if corpus.topics[q["topic"]]["grade"] == 1]
        jsonio.dump({"classify": {i: ledger.content_hash(corpus.questions[i]) for i in grade1}}, root / "data" / "ledger.json")
        file = root / "data" / "math" / "g1" / "questions.json"
        questions = jsonio.load(file)
        next(q for q in questions if q["id"] == qid)["answer"] = "8"
        jsonio.dump(questions, file)
        status = json.loads(self.run_cli("--root", str(root), "status")[1])
        self.assertEqual(status["grades"]["1"]["gates"]["classify"]["stale"], [qid])
        self.assertEqual(status["grades"]["1"]["gates"]["classify"]["exceptions"], 0)
        reason = "Rešavač je prvo čuo drugi nivo; etiketa ostaje po odluci vlasnika."
        reasons = root / "razlozi.json"
        jsonio.dump({qid: reason}, reasons)
        code, out = self.run_cli("--root", str(root), "ledger", "except", "--gate", "classify", "--reasons", str(reasons))
        self.assertEqual(code, 0, out)
        self.assertIn("zabeleženo: 1 izuzetak", out)
        edited = {**corpus.questions[qid], "answer": "8"}
        saved = jsonio.load(root / "data" / "ledger.json")
        self.assertEqual(saved["classify"], {i: ledger.content_hash(corpus.questions[i]) for i in grade1})  # the marks are untouched
        self.assertEqual(saved["exceptions"], {"classify": {qid: {"hash": ledger.content_hash(edited), "reason": reason}}})
        status = json.loads(self.run_cli("--root", str(root), "status")[1])
        gate = status["grades"]["1"]["gates"]["classify"]
        self.assertEqual(gate["stale"], [])  # the excepted-and-current record left the stale list
        self.assertEqual(gate["exceptions"], 1)
        self.assertEqual(status["grades"]["2"]["gates"]["classify"]["exceptions"], 0)

    def test_ledger_except_refuses_unknown_ids_empty_reasons_and_other_gates(self):
        root = self.fixture_root()
        corpus = helpers.fixture_corpus()
        qid = "mat-brojevi-do-10-q1"
        ledger_path = root / "data" / "ledger.json"
        jsonio.dump({"classify": {qid: ledger.content_hash(corpus.questions[qid])}}, ledger_path)
        before = ledger_path.read_bytes()
        reasons = root / "razlozi.json"
        # an id that is not in the corpus
        jsonio.dump({"mat-nema-q9": "razlog"}, reasons)
        code, out = self.run_cli("--root", str(root), "ledger", "except", "--gate", "classify", "--reasons", str(reasons))
        self.assertEqual(code, 1)
        self.assertIn("mat-nema-q9", out)
        self.assertIn("nema takvog zadatka", out)
        self.assertEqual(ledger_path.read_bytes(), before)
        # an empty reason
        jsonio.dump({qid: ""}, reasons)
        code, out = self.run_cli("--root", str(root), "ledger", "except", "--gate", "classify", "--reasons", str(reasons))
        self.assertEqual(code, 1)
        self.assertIn("razlog", out)
        self.assertEqual(ledger_path.read_bytes(), before)
        # a gate other than classify
        jsonio.dump({qid: "razlog"}, reasons)
        code, out = self.run_cli("--root", str(root), "ledger", "except", "--gate", "blind-solve", "--reasons", str(reasons))
        self.assertEqual(code, 1)
        self.assertIn("classify", out)
        self.assertEqual(ledger_path.read_bytes(), before)
        # a file that is not „id zadatka“ → razlog
        jsonio.dump([qid], reasons)
        code, out = self.run_cli("--root", str(root), "ledger", "except", "--gate", "classify", "--reasons", str(reasons))
        self.assertEqual(code, 1)
        self.assertIn("mora biti objekat", out)
        self.assertEqual(ledger_path.read_bytes(), before)

    def test_unmapped_sync_follows_the_corpus(self):
        root = self.fixture_root()
        jsonio.dump({}, root / "data" / "curriculum" / "unmapped.json")
        code, out = self.run_cli("--root", str(root), "unmapped")
        self.assertEqual(code, 0, out)
        self.assertIn("ishoda bez teme: 0", out)

    def test_unmapped_sync_adds_outcomes_without_a_topic_and_drops_stale_ones(self):
        root = self.fixture_root()
        topics = jsonio.load(root / "data" / "math" / "g1" / "topics.json")
        topics[0]["curriculum"] = []  # g1-2026-001 and -005 now have no topic
        jsonio.dump(topics, root / "data" / "math" / "g1" / "topics.json")
        jsonio.dump({"g2-2026-004": "stari razlog"}, root / "data" / "curriculum" / "unmapped.json")
        code, out = self.run_cli("--root", str(root), "unmapped")
        self.assertEqual(code, 1)
        self.assertIn("+ g1-2026-001", out)
        self.assertIn("− g2-2026-004", out)
        self.assertEqual(self.run_cli("--root", str(root), "unmapped", "--write")[0], 0)
        saved = jsonio.load(root / "data" / "curriculum" / "unmapped.json")
        self.assertEqual(sorted(saved), ["g1-2026-001", "g1-2026-005"])
        code, out = self.run_cli("--root", str(root), "validate")
        self.assertEqual(code, 1)
        # the list is now right; what remains is the topic I emptied, which is a different rule
        self.assertEqual([line.split(": ")[-2] for line in out.splitlines() if line.startswith("data/")], ["V7-topic-without-outcome"])


class ReleaseCliTest(unittest.TestCase):
    """The release command refuses a site that is not current and writes a dated zip when it is."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = helpers.write_corpus(Path(self.tmp.name), helpers.fixture_raw())
        (self.root / "LICENSE-DATA").write_text("CC BY 4.0\n", encoding="utf-8")

    def run_cli(self, *argv):
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            code = cli.main(list(argv))
        return code, output.getvalue()

    def prepare(self):
        (self.root / "README.md").write_text("# Probni README\n", encoding="utf-8")
        self.assertEqual(self.run_cli("--root", str(self.root), "report", "--write")[0], 0)
        self.assertEqual(self.run_cli("--root", str(self.root), "build")[0], 0)

    def test_a_stale_site_refuses_the_release(self):
        code, out = self.run_cli("--root", str(self.root), "release", "--version", "v2026.12.02")
        self.assertEqual(code, 1, out)
        self.assertIn("izdanje odbijeno", out)
        self.assertFalse((self.root / "_release").exists())

    def test_a_current_site_makes_the_zip(self):
        self.prepare()
        code, out = self.run_cli("--root", str(self.root), "release", "--version", "v2026.12.02")
        self.assertEqual(code, 0, out)
        self.assertIn("upisano:", out)
        self.assertTrue((self.root / "_release" / "znanjograf-podaci-v2026.12.02.zip").is_file())

    def test_a_bad_version_stops_before_the_gates(self):
        code, out = self.run_cli("--root", str(self.root), "release", "--version", "x")
        self.assertEqual(code, 1, out)
        self.assertIn("oblik", out)
        self.assertFalse((self.root / "_release").exists())
