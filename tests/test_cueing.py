import contextlib
import io
import json
import tempfile
import unittest
from fractions import Fraction
from pathlib import Path

from zg import cueing
from zg import __main__ as cli
from tests import helpers
from tests.test_blind import all_keys, letters, translit_available


def choice_questions(corpus, grade):
    return [q for q in corpus.question_list if q["type"] == "choice" and corpus.topics[q["topic"]]["grade"] == grade]


def right_answers(corpus, grade):
    return {q["id"]: q["answer"] for q in choice_questions(corpus, grade)}


def wrong_answers(corpus, grade):
    """A wrong option for every question: the first option that is not the answer."""
    answers = {}
    for question in choice_questions(corpus, grade):
        answers[question["id"]] = next(c["id"] for c in question["choices"] if c["id"] != question["answer"])
    return answers


class PValueTest(unittest.TestCase):
    def test_p_value_exact(self):
        F = Fraction
        self.assertEqual(cueing.p_value([4] * 10, 10), F(1, 4 ** 10))
        self.assertEqual(cueing.p_value([2, 4], 2), F(1, 8))
        self.assertEqual(cueing.p_value([2, 4], 0), 1)
        self.assertEqual(cueing.p_value([3, 3, 3], 1), 1 - F(2, 3) ** 3)
        self.assertEqual(cueing.p_value([], 0), 1)

    def test_p_value_of_everything_right_is_the_product(self):
        self.assertEqual(cueing.p_value([3, 4, 5], 3), Fraction(1, 60))
        # exactly two right: (1/3·1/4·4/5) + (1/3·3/4·1/5) + (2/3·1/4·1/5) = 1/15 + 1/20 + 1/30
        self.assertEqual(cueing.p_value([3, 4, 5], 2), Fraction(1, 60) + Fraction(9, 60))
        self.assertEqual(cueing.p_value([3, 4, 5], 1), 1 - Fraction(2, 3) * Fraction(3, 4) * Fraction(4, 5))

    def test_alpha(self):
        self.assertEqual(cueing.ALPHA, Fraction(1, 20))

    def test_hits_out_of_range(self):
        with self.assertRaises(ValueError):
            cueing.p_value([4], 2)
        with self.assertRaises(ValueError):
            cueing.p_value([4], -1)


class SheetTest(unittest.TestCase):
    def setUp(self):
        self.corpus = helpers.fixture_corpus()

    def test_sheet_hides_prompt(self):
        sheet = cueing.make_sheet(self.corpus, 1, script="lat", seed=3)
        self.assertEqual(set(sheet), {"grade", "script", "items"})
        self.assertEqual(len(sheet["items"]), 5)
        self.assertTrue(all(set(item) == {"id", "choices"} for item in sheet["items"]))
        self.assertTrue(all(set(choice) == {"id", "text"} for item in sheet["items"] for choice in item["choices"]))
        self.assertFalse(all_keys(sheet["items"]) & {"prompt", "figure", "answer", "check", "explanation", "level", "topic"})

    def test_sheet_holds_only_choice_questions_in_the_grade(self):
        sheet = cueing.make_sheet(self.corpus, 2, script="lat", seed=3)
        self.assertEqual([item["id"] for item in sheet["items"]], ["q001"])  # opaque: the id never names the topic
        self.assertEqual(len(sheet["items"][0]["choices"]), 3)

    def test_key_maps_opaque_ids_and_judge_translates(self):
        sheet, key = cueing.make_sheet_and_key(self.corpus, 1, script="lat", seed=3)
        self.assertEqual(sorted(key), [f"q{i:03d}" for i in range(1, 6)])
        for item in sheet["items"]:  # the key names the question whose options the item shows
            self.assertEqual(sorted(c["text"] for c in item["choices"]), sorted(c["text"] for c in self.corpus.questions[key[item["id"]]]["choices"]))
        self.assertEqual(sorted(key.values()), sorted(q["id"] for q in choice_questions(self.corpus, 1)))
        real = right_answers(self.corpus, 1)
        inverse = {rid: opaque for opaque, rid in key.items()}
        opaque = {inverse[rid]: option for rid, option in real.items()}
        result = cueing.judge(self.corpus, 1, opaque, key=key)
        self.assertEqual((result["n"], result["hits"]), (5, 5))
        self.assertEqual(sorted(result["guessed"]), sorted(real))  # real ids come back, for the rework list
        self.assertEqual(cueing.judge(self.corpus, 1, opaque)["hits"], 0)  # without the key nothing is hit

    def test_option_order_follows_the_seed_and_keeps_ids(self):
        question = self.corpus.questions["mat-brojevi-do-10-q3"]
        texts = {c["id"]: c["text"] for c in question["choices"]}
        seen = set()
        for seed in range(12):
            sheet = cueing.make_sheet(self.corpus, 1, script="lat", seed=seed)
            key = cueing.make_sheet_and_key(self.corpus, 1, seed=seed)[1]
            opaque = next(o for o, rid in key.items() if rid == question["id"])
            item = next(i for i in sheet["items"] if i["id"] == opaque)
            self.assertEqual({c["id"]: c["text"] for c in item["choices"]}, texts)
            seen.add(tuple(c["id"] for c in item["choices"]))
        self.assertGreater(len(seen), 1, "the seed must shuffle the options")
        for seed in (3, 3):
            self.assertEqual(cueing.make_sheet(self.corpus, 1, script="lat", seed=seed), cueing.make_sheet(self.corpus, 1, script="lat", seed=3))

    def test_unknown_script(self):
        with self.assertRaises(ValueError):
            cueing.make_sheet(self.corpus, 1, script="arabic")

    @unittest.skipUnless(translit_available(), "zg.translit nije dostupan")
    def test_cyrillic_is_the_default(self):
        sheet = cueing.make_sheet(self.corpus, 1, seed=1)
        self.assertEqual(sheet["script"], "cyr")
        text = json.dumps(sheet, ensure_ascii=False)
        self.assertEqual(letters(" ".join(c["text"] for i in sheet["items"] for c in i["choices"]), "LATIN"), set())
        self.assertIn("правоугаоник", text)
        self.assertNotIn("pravougaonik", text)


class JudgeTest(unittest.TestCase):
    def setUp(self):
        self.corpus = helpers.fixture_corpus()

    def test_all_right_fails_on_enough_questions(self):
        result = cueing.judge(self.corpus, 1, right_answers(self.corpus, 1))
        self.assertEqual((result["n"], result["hits"]), (5, 5))
        self.assertEqual(result["p"], Fraction(1, 4 ** 5))
        self.assertEqual(result["passed"], result["p"] >= cueing.ALPHA)
        self.assertFalse(result["passed"])

    def test_all_wrong_passes(self):
        result = cueing.judge(self.corpus, 1, wrong_answers(self.corpus, 1))
        self.assertEqual((result["n"], result["hits"]), (5, 0))
        self.assertEqual(result["p"], 1)
        self.assertTrue(result["passed"])
        self.assertEqual(result["guessed"], [])

    def test_unanswered_counts_as_a_miss(self):
        answers = right_answers(self.corpus, 1)
        del answers["mat-brojevi-do-10-q3"]
        answers["mat-nema-q9"] = "a"
        result = cueing.judge(self.corpus, 1, answers)
        self.assertEqual((result["n"], result["hits"]), (5, 4))
        # four of five right by chance: 5·(1/4)⁴·(3/4) + (1/4)⁵ = 16/1024, still below ALPHA
        self.assertEqual(result["p"], Fraction(1, 64))
        self.assertFalse(result["passed"])
        self.assertNotIn("mat-nema-q9", result["guessed"])

    def test_three_of_five_passes(self):
        answers = right_answers(self.corpus, 1)
        answers = dict(list(answers.items())[:3])
        result = cueing.judge(self.corpus, 1, answers)
        self.assertEqual((result["n"], result["hits"]), (5, 3))
        self.assertTrue(result["passed"])

    def test_guessed_lists_hits_in_file_order(self):
        answers = right_answers(self.corpus, 1)
        answers["mat-geometrijski-oblici-q1"] = next(c["id"] for c in self.corpus.questions["mat-geometrijski-oblici-q1"]["choices"] if c["id"] != "b")
        result = cueing.judge(self.corpus, 1, answers)
        self.assertEqual(result["guessed"], [q["id"] for q in choice_questions(self.corpus, 1) if q["id"] != "mat-geometrijski-oblici-q1"])

    def test_a_grade_without_choice_questions_passes_and_says_so(self):
        raw = helpers.fixture_raw()
        for grade in raw.questions:
            raw.questions[grade] = [q for q in raw.questions[grade] if q["type"] != "choice"]
        from zg.corpus import Corpus
        corpus = Corpus.from_raw("math", raw)
        result = cueing.judge(corpus, 1, {})
        self.assertEqual(result, {"n": 0, "hits": 0, "p": Fraction(1), "passed": True, "guessed": []})

    def test_result_is_json(self):
        result = cueing.judge(self.corpus, 1, right_answers(self.corpus, 1))
        self.assertEqual(set(result), {"n", "hits", "p", "passed", "guessed"})


class CliTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = helpers.write_corpus(Path(self.tmp.name), helpers.fixture_raw())
        self.corpus = helpers.fixture_corpus()

    def run_cli(self, *argv):
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            return cli.main(list(argv)), out.getvalue()

    def test_sheet_then_diff_round_trip(self):
        sheet = self.root / "sheet.json"
        code, out = self.run_cli("--root", str(self.root), "cueing", "sheet", "--grade", "1", "--script", "lat", "--out", str(sheet))  # no seed: the key must still fit
        self.assertEqual(code, 0, out)
        loaded = json.loads(sheet.read_text(encoding="utf-8"))
        self.assertEqual(len(loaded["items"]), 5)
        self.assertTrue(all(item["id"].startswith("q") for item in loaded["items"]))
        key_file = self.root / "sheet.key.json"
        self.assertTrue(key_file.exists(), out)
        key = json.loads(key_file.read_text(encoding="utf-8"))
        inverse = {rid: opaque for opaque, rid in key.items()}
        answers = self.root / "answers.json"
        answers.write_text(json.dumps({inverse[rid]: option for rid, option in wrong_answers(self.corpus, 1).items()}), encoding="utf-8")
        code, out = self.run_cli("--root", str(self.root), "cueing", "diff", "--grade", "1", "--answers", str(answers), "--key", str(key_file))
        self.assertEqual(code, 0, out)
        self.assertIn("n = 5", out)
        self.assertIn("p = 1.0000", out)
        self.assertIn("OK", out)
        code, out = self.run_cli("--root", str(self.root), "cueing", "diff", "--grade", "1", "--answers", str(answers))
        self.assertEqual(code, 1)
        self.assertIn("šifrovane", out)
        self.assertIn("--key", out)

    def test_diff_fails_and_names_the_candidates(self):
        answers = self.root / "answers.json"
        answers.write_text(json.dumps(right_answers(self.corpus, 1)), encoding="utf-8")
        code, out = self.run_cli("--root", str(self.root), "cueing", "diff", "--grade", "1", "--answers", str(answers))
        self.assertEqual(code, 1)
        self.assertIn("p = 0.0010", out)
        self.assertIn("mat-brojevi-do-10-q3", out)
        self.assertIn("mat-geometrijski-oblici-q4", out)

    def test_diff_without_choice_questions_says_so(self):
        answers = self.root / "answers.json"
        answers.write_text("{}", encoding="utf-8")
        code, out = self.run_cli("--root", str(self.root), "cueing", "diff", "--grade", "2", "--answers", str(answers))
        self.assertEqual(code, 0)
        self.assertIn("n = 1", out)

    def test_diff_rejects_a_file_that_is_not_an_object(self):
        answers = self.root / "answers.json"
        answers.write_text("[1]", encoding="utf-8")
        code, out = self.run_cli("--root", str(self.root), "cueing", "diff", "--grade", "1", "--answers", str(answers))
        self.assertEqual(code, 1)
        self.assertIn("mora biti objekat", out)


if __name__ == "__main__":
    unittest.main()
