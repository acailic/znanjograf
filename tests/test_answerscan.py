"""Tests for the answer-in-text scan: the numbers a reader sees, the candidates, the sheet, the CLI."""

import contextlib
import io
import json
import tempfile
import unittest
from fractions import Fraction
from pathlib import Path

from zg import __main__ as cli
from zg import answerscan, jsonio
from zg.corpus import Corpus
from tests import helpers

F = Fraction


class NumbersInTest(unittest.TestCase):
    """``numbers_in`` lists every number a reader sees, in reading order, never split."""

    def test_numbers_in(self):
        self.assertEqual(answerscan.numbers_in("Koliko je $8 + 7$?"), [8, 7])
        self.assertEqual(answerscan.numbers_in("$150$ dinara"), [150])
        self.assertEqual(answerscan.numbers_in("$1\\,500$ m"), [1500])
        self.assertEqual(answerscan.numbers_in("$2{,}5$ kg"), [F(5, 2)])
        self.assertEqual(answerscan.numbers_in("$\\frac{3}{4}$"), [F(3, 4)])
        self.assertEqual(answerscan.numbers_in("$2\\frac{1}{3}$"), [F(7, 3)])
        self.assertEqual(answerscan.numbers_in("$15\\,\\%$"), [15])
        self.assertEqual(answerscan.numbers_in("Ima 12 jabuka."), [12])

    def test_power_gives_its_value_then_base_and_exponent(self):
        self.assertEqual(answerscan.numbers_in("$2^{3}$"), [8, 2, 3])

    def test_plain_decimal_with_a_comma(self):
        self.assertEqual(answerscan.numbers_in("Težina je 2,5 kg."), [F(5, 2)])

    def test_minus_before_a_number_is_read(self):
        self.assertEqual(answerscan.numbers_in("Tačka stoji iznad broja -4."), [-4])
        self.assertEqual(answerscan.numbers_in("$5 + (-4)$"), [5, -4])


class CandidatesTest(unittest.TestCase):
    """``candidates`` finds the questions whose answer a reader can already see."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)

    def load(self, raw) -> Corpus:
        root = Path(self.tmp.name)
        helpers.write_corpus(root, raw)
        return Corpus.load("math", root=root)

    def test_answer_in_prompt_found(self):
        raw = helpers.fixture_raw()
        helpers.question(raw, "mat-sabiranje-do-20-q3")["prompt"] += " Na kraju ih ima $15$."  # check (+ 8 7)
        corpus = self.load(raw)
        found = {candidate["id"]: candidate["where"] for candidate in answerscan.candidates(corpus, 1)}
        self.assertEqual(found["mat-sabiranje-do-20-q3"], ["prompt"])

    def test_larger_number_not_found(self):
        raw = helpers.fixture_raw()
        helpers.question(raw, "mat-sabiranje-do-20-q3")["prompt"] += " Kutija košta $150$ dinara."
        ids = [candidate["id"] for candidate in answerscan.candidates(self.load(raw), 1)]
        self.assertNotIn("mat-sabiranje-do-20-q3", ids)

    def test_answer_in_figure_alt_text(self):
        raw = helpers.fixture_raw()
        helpers.question(raw, "mat-sabiranje-do-20-q3")["figure"] = {
            "kind": "numberline", "min": 0, "max": 20, "marks": [15],
            "alt": "Brojevna prava od 0 do 20; tačka stoji iznad broja 15.",
        }
        found = {candidate["id"]: candidate["where"] for candidate in answerscan.candidates(self.load(raw), 1)}
        self.assertEqual(found["mat-sabiranje-do-20-q3"], ["figure"])

    def test_right_choice_option_in_the_prompt(self):
        raw = helpers.fixture_raw()
        helpers.question(raw, "mat-geometrijski-oblici-q1")["prompt"] = "Na slici je trougao. Koja figura ima tri strane?"
        ids = [candidate["id"] for candidate in answerscan.candidates(self.load(raw), 1)]
        self.assertIn("mat-geometrijski-oblici-q1", ids)

    def test_only_limits_candidates(self):
        raw = helpers.fixture_raw()
        helpers.question(raw, "mat-sabiranje-do-20-q3")["prompt"] += " Na kraju ih ima $15$."
        corpus = self.load(raw)
        found = answerscan.candidates(corpus, 1, only={"mat-sabiranje-do-20-q3"})
        self.assertEqual([candidate["id"] for candidate in found], ["mat-sabiranje-do-20-q3"])

    def test_make_sheet_carries_the_answer_and_the_check(self):
        raw = helpers.fixture_raw()
        helpers.question(raw, "mat-sabiranje-do-20-q3")["prompt"] += " Na kraju ih ima $15$."
        sheet = answerscan.make_sheet(self.load(raw), 1)
        item = next(entry for entry in sheet["items"] if entry["id"] == "mat-sabiranje-do-20-q3")
        self.assertEqual(
            set(item),
            {"id", "level", "topic", "prompt", "figure", "choices", "answer", "check", "explanation", "where"},
        )
        self.assertEqual(item["answer"], "15")
        self.assertEqual(item["check"], "(+ 8 7)")
        self.assertEqual(item["where"], ["prompt"])
        self.assertEqual(sheet["grade"], 1)


class ScanCliTest(unittest.TestCase):
    """``scan`` prints the candidate count and writes the sheet, answers in view."""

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

    def test_scan_prints_the_count_and_the_sheet(self):
        root = self.fixture_root()
        code, out = self.run_cli("--root", str(root), "scan", "--grade", "1")
        self.assertEqual(code, 0, out)
        first, _, rest = out.partition("\n")
        self.assertRegex(first, r"^kandidata: \d+$")
        sheet = json.loads(rest)
        self.assertEqual(sheet["grade"], 1)
        self.assertEqual(len(sheet["items"]), int(first.split(": ")[1]))
        ids = [item["id"] for item in sheet["items"]]
        self.assertIn("mat-brojevi-do-10-q3", ids)  # tačna ponuda „$9$“ stoji u tekstu zadatka

    def test_scan_writes_the_sheet_with_out(self):
        root = self.fixture_root()
        out = root / "scan.json"
        code, text = self.run_cli("--root", str(root), "scan", "--grade", "1", "--out", str(out))
        self.assertEqual(code, 0, text)
        self.assertIn("kandidata: ", text)
        self.assertIn(f"list upisan: {out}", text)
        sheet = jsonio.load(out)
        self.assertEqual(sheet["grade"], 1)
        self.assertTrue(all("answer" in item and "check" in item for item in sheet["items"]))

    def test_scan_stale_with_everything_marked(self):
        root = self.fixture_root()
        code, _ = self.run_cli("--root", str(root), "ledger", "mark", "--gate", "blind-solve", "--grade", "1")
        self.assertEqual(code, 0)
        code, out = self.run_cli("--root", str(root), "scan", "--grade", "1", "--stale")
        self.assertEqual(code, 0, out)
        self.assertIn("kandidata: 0", out)
        self.assertIn("nema zastarelih zadataka", out)

    def test_scan_stale_lists_only_changed_questions(self):
        root = self.fixture_root()
        self.run_cli("--root", str(root), "ledger", "mark", "--gate", "blind-solve", "--grade", "1")
        file = root / "data" / "math" / "g1" / "questions.json"
        questions = jsonio.load(file)
        next(q for q in questions if q["id"] == "mat-sabiranje-do-20-q3")["prompt"] += " Na kraju ih ima $15$."
        jsonio.dump(questions, file)
        code, out = self.run_cli("--root", str(root), "scan", "--grade", "1", "--stale")
        self.assertEqual(code, 0, out)
        self.assertIn("kandidata: 1", out)
        sheet = json.loads(out.partition("\n")[2])
        self.assertEqual([item["id"] for item in sheet["items"]], ["mat-sabiranje-do-20-q3"])
        self.assertEqual(sheet["items"][0]["where"], ["prompt"])
