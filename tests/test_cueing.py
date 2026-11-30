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
        # the four answered picks are the whole test: an unanswered question is not a trial, so it no
        # longer dilutes p; four right of four is (1/4)⁴, still below ALPHA
        self.assertEqual(result["p"], Fraction(1, 256))
        self.assertFalse(result["passed"])
        self.assertNotIn("mat-nema-q9", result["guessed"])

    def test_three_of_five_passes(self):
        ids = [q["id"] for q in choice_questions(self.corpus, 1)]
        right, wrong = right_answers(self.corpus, 1), wrong_answers(self.corpus, 1)
        answers = {qid: (right if number < 3 else wrong)[qid] for number, qid in enumerate(ids)}
        result = cueing.judge(self.corpus, 1, answers)
        self.assertEqual((result["n"], result["hits"]), (5, 3))
        # three of five right by chance: 10·(1/4)³·(3/4)² + 5·(1/4)⁴·(3/4) + (1/4)⁵ = 106/1024
        self.assertEqual(result["p"], Fraction(53, 512))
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
        self.assertEqual(
            result,
            {"n": 0, "hits": 0, "trials": 0, "p": Fraction(1), "passed": True, "guessed": [], "cued": [], "findings": []},
        )

    def test_result_is_json(self):
        result = cueing.judge(self.corpus, 1, right_answers(self.corpus, 1))
        self.assertEqual(set(result), {"n", "hits", "trials", "p", "passed", "guessed", "cued", "findings"})


class PatternJudgeTest(unittest.TestCase):
    """The pattern protocol: the closed list, p on the picks that name a pattern, and the findings."""

    def setUp(self):
        self.corpus = helpers.fixture_corpus()
        self.ids = [q["id"] for q in choice_questions(self.corpus, 1)]

    def test_p_is_computed_only_on_picks_that_name_a_real_pattern(self):
        answers = {
            self.ids[0]: {"pick": "b", "pattern": "račun", "why": "zbir se može proveriti među ponudama."},
            self.ids[1]: {"pick": "b", "pattern": "novčić", "why": "puk pogodak."},
            self.ids[2]: {"pick": "b", "pattern": "novčić", "why": "puk pogodak."},
            self.ids[3]: {"pick": "a", "pattern": "oblik", "why": "najduža ponuda."},
            self.ids[4]: "a",  # old format: a trial that names no pattern
        }
        result = cueing.judge(self.corpus, 1, answers)
        self.assertEqual((result["n"], result["hits"]), (5, 2))
        self.assertEqual(result["guessed"], [self.ids[0], self.ids[1]])
        self.assertEqual((result["trials"], result["cued"]), (3, [self.ids[0]]))  # the coin hit is no cue
        # the chance test bites on three picks — the račun hit, the oblik miss and the old-format
        # miss — and one hit of three is chance 1 − (3/4)³; the novčić hit counts, but not in p
        self.assertEqual(result["p"], 1 - Fraction(3, 4) ** 3)
        self.assertTrue(result["passed"])

    def test_a_structural_hit_is_a_finding_even_when_p_passes(self):
        result = cueing.judge(self.corpus, 1, {
            self.ids[0]: {"pick": "b", "pattern": "račun", "why": "zbir se može proveriti među ponudama."},
            self.ids[1]: {"pick": "a", "pattern": "oblik", "why": "najduža ponuda."},
            self.ids[2]: "b",
            self.ids[3]: "a",
            self.ids[4]: "a",
        })
        self.assertTrue(result["passed"])  # p = 1 − (3/4)⁵, far above ALPHA…
        self.assertEqual(
            result["findings"],
            [{"id": self.ids[0], "pattern": "račun", "why": "zbir se može proveriti među ponudama."}],
        )  # …yet the structural hit stands as a finding about the question

    def test_an_oblik_hit_feeds_p_but_is_not_a_finding(self):
        answers = {qid: {"pick": "a", "pattern": "oblik", "why": "najduža ponuda."} for qid in self.ids}
        result = cueing.judge(self.corpus, 1, answers)
        self.assertEqual((result["n"], result["hits"]), (5, 1))
        self.assertEqual(result["p"], 1 - Fraction(3, 4) ** 5)  # five trials, one hit
        self.assertEqual(result["findings"], [])

    def test_a_patternless_object_is_an_error_not_a_coin(self):
        # Read as a coin, a file without patterns (a reader who wrote "obrazac", say) would give p = 1
        # and pass the grade unread; it must be refused instead.
        answers = {qid: {"pick": answer, "obrazac": "račun"} for qid, answer in right_answers(self.corpus, 1).items()}
        with self.assertRaises(ValueError) as raised:
            cueing.judge(self.corpus, 1, answers)
        self.assertEqual(
            str(raised.exception),
            "\n".join(f"{qid}: nedostaje obrazac; upiši jedan sa spiska ili „novčić“" for qid in answers),
        )

    def test_a_pattern_outside_the_list_is_an_error(self):
        answers = {self.ids[0]: {"pick": "a", "pattern": "magija", "why": "nije na spisku."}}
        with self.assertRaises(ValueError) as raised:
            cueing.judge(self.corpus, 1, answers)
        self.assertEqual(str(raised.exception), f"{self.ids[0]}: nepoznat obrazac „magija“")

    def test_an_entry_that_is_not_a_pick_is_an_error(self):
        answers = {self.ids[0]: 7, self.ids[1]: {"pattern": "račun", "why": "nema izbora."}}
        with self.assertRaises(ValueError) as raised:
            cueing.judge(self.corpus, 1, answers)
        self.assertEqual(
            str(raised.exception),
            "\n".join(
                f"{qid}: odgovor mora biti slovo ponude ili objekat {{pick, pattern, why}}"
                for qid in (self.ids[0], self.ids[1])
            ),
        )

    def test_errors_name_the_id_as_written(self):
        key = cueing.make_sheet_and_key(self.corpus, 1, script="lat", seed=3)[1]
        first = next(opaque for opaque, rid in key.items() if rid == self.ids[0])
        answers = {first: {"pick": "a", "pattern": "magija", "why": "nije na spisku."}}
        with self.assertRaises(ValueError) as raised:
            cueing.judge(self.corpus, 1, answers, key=key)
        self.assertIn(f"{first}: nepoznat obrazac „magija“", str(raised.exception))


class ReplicatedTest(unittest.TestCase):
    def test_only_findings_both_readers_hit_count_in_the_first_readers_order(self):
        first = {"findings": [{"id": "x"}, {"id": "y"}, {"id": "z"}]}
        second = {"findings": [{"id": "z"}, {"id": "x"}]}
        self.assertEqual(cueing.replicated(first, second), ["x", "z"])
        self.assertEqual(cueing.replicated(first, {"findings": []}), [])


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

    def test_diff_lists_a_structural_finding_even_when_p_passes(self):
        ids = [q["id"] for q in choice_questions(self.corpus, 1)]
        answers = {
            ids[0]: {"pick": "b", "pattern": "račun", "why": "zbir se može proveriti među ponudama."},
            ids[1]: {"pick": "b", "pattern": "novčić", "why": "puk pogodak."},
            ids[2]: {"pick": "b", "pattern": "oblik", "why": "najduža ponuda."},
            ids[3]: "a",
            ids[4]: "a",
        }
        path = self.root / "answers.json"
        path.write_text(json.dumps(answers, ensure_ascii=False), encoding="utf-8")
        code, out = self.run_cli("--root", str(self.root), "cueing", "diff", "--grade", "1", "--answers", str(path))
        self.assertEqual(code, 1)  # the nalaz sends the question to the rework list although p passes
        self.assertIn("n = 5, pogodaka = 2, u testu: 1 od 4, p = 0.6836", out)
        self.assertIn(f"nalazi (obrazac): {ids[0]} — račun — zbir se može proveriti među ponudama.", out)
        self.assertNotIn("p < 1/20", out)
        self.assertNotIn("OK", out)
        self.assertIn("--replica", out)  # one reader's hit while p passes waits for a second reader

    def test_diff_says_when_no_hit_carries_a_pattern(self):
        ids = [q["id"] for q in choice_questions(self.corpus, 1)]
        answers = {qid: {"pick": pick, "pattern": "novčić", "why": "puk pogodak."}
                   for qid, pick in zip(ids, ["b", "b", "b", "a", "a"])}
        path = self.root / "answers.json"
        path.write_text(json.dumps(answers, ensure_ascii=False), encoding="utf-8")
        code, out = self.run_cli("--root", str(self.root), "cueing", "diff", "--grade", "1", "--answers", str(path))
        self.assertEqual(code, 0)
        self.assertIn("n = 5, pogodaka = 2, u testu: 0 od 0, p = 1.0000", out)  # two lucky hits, both declared coins
        self.assertIn("nema pogodaka s obrascem", out)
        self.assertIn("OK", out)

    def test_diff_rejects_a_pattern_outside_the_list(self):
        path = self.root / "answers.json"
        path.write_text(json.dumps({"mat-brojevi-do-10-q3": {"pick": "a", "pattern": "magija", "why": "nije na spisku."}}), encoding="utf-8")
        code, out = self.run_cli("--root", str(self.root), "cueing", "diff", "--grade", "1", "--answers", str(path))
        self.assertEqual(code, 1)
        self.assertIn("mat-brojevi-do-10-q3: nepoznat obrazac „magija“", out)
        self.assertNotIn("n = ", out)  # nothing else is computed

    def test_diff_rejects_an_entry_that_is_not_a_pick(self):
        path = self.root / "answers.json"
        path.write_text(json.dumps({"mat-brojevi-do-10-q3": 7, "mat-geometrijski-oblici-q1": ["a"]}), encoding="utf-8")
        code, out = self.run_cli("--root", str(self.root), "cueing", "diff", "--grade", "1", "--answers", str(path))
        self.assertEqual(code, 1)
        for qid in ("mat-brojevi-do-10-q3", "mat-geometrijski-oblici-q1"):
            self.assertIn(f"{qid}: odgovor mora biti slovo ponude ili objekat {{pick, pattern, why}}", out)
        self.assertNotIn("n = ", out)

    def test_diff_reads_the_new_format_through_the_key(self):
        sheet = self.root / "sheet.json"
        code, out = self.run_cli("--root", str(self.root), "cueing", "sheet", "--grade", "1", "--script", "lat", "--out", str(sheet))
        self.assertEqual(code, 0, out)
        key_file = self.root / "sheet.key.json"
        key = json.loads(key_file.read_text(encoding="utf-8"))
        inverse = {rid: opaque for opaque, rid in key.items()}
        ids = [q["id"] for q in choice_questions(self.corpus, 1)]
        answers = {
            inverse[ids[0]]: {"pick": "b", "pattern": "račun", "why": "zbir se može proveriti među ponudama."},
            inverse[ids[1]]: {"pick": "b", "pattern": "novčić", "why": "puk pogodak."},
            inverse[ids[2]]: {"pick": "b", "pattern": "oblik", "why": "najduža ponuda."},
            inverse[ids[3]]: "a",
            inverse[ids[4]]: "a",
        }
        path = self.root / "answers.json"
        path.write_text(json.dumps(answers, ensure_ascii=False), encoding="utf-8")
        code, out = self.run_cli("--root", str(self.root), "cueing", "diff", "--grade", "1", "--answers", str(path), "--key", str(key_file))
        self.assertEqual(code, 1)
        self.assertIn("n = 5, pogodaka = 2, u testu: 1 od 4, p = 0.6836", out)
        self.assertIn(f"nalazi (obrazac): {ids[0]} — račun — zbir se može proveriti među ponudama.", out)

    def test_diff_names_only_the_cued_hits_as_candidates(self):
        # Four račun hits fail the grade; the fifth hit was a declared coin and is no candidate.
        ids = [q["id"] for q in choice_questions(self.corpus, 1)]
        right = right_answers(self.corpus, 1)
        answers = {qid: {"pick": right[qid], "pattern": "račun", "why": "zbir se proverava."} for qid in ids[:4]}
        answers[ids[4]] = {"pick": right[ids[4]], "pattern": "novčić", "why": "puk pogodak."}
        path = self.root / "answers.json"
        path.write_text(json.dumps(answers, ensure_ascii=False), encoding="utf-8")
        code, out = self.run_cli("--root", str(self.root), "cueing", "diff", "--grade", "1", "--answers", str(path))
        self.assertEqual(code, 1)
        self.assertIn("n = 5, pogodaka = 5, u testu: 4 od 4, p = 0.0039", out)
        self.assertIn(f"kandidati za prepravku: {', '.join(ids[:4])}\n", out)  # the line ends before the coin

    def replica_case(self, second_pick):
        """First reader: one račun hit while p passes; the second reader picks ``second_pick`` there."""
        ids = [q["id"] for q in choice_questions(self.corpus, 1)]
        wrong = wrong_answers(self.corpus, 1)
        first = {qid: {"pick": wrong[qid], "pattern": "oblik", "why": "najduža."} for qid in ids}
        first[ids[0]] = {"pick": "b", "pattern": "račun", "why": "zbir se proverava."}
        second = dict(first)
        second[ids[0]] = {"pick": second_pick, "pattern": "račun", "why": "zbir se proverava."}
        paths = []
        for name, answers in (("first.json", first), ("second.json", second)):
            path = self.root / name
            path.write_text(json.dumps(answers, ensure_ascii=False), encoding="utf-8")
            paths.append(str(path))
        return ids, self.run_cli("--root", str(self.root), "cueing", "diff", "--grade", "1", "--answers", paths[0], "--replica", paths[1])

    def test_a_finding_repeated_by_a_second_reader_stands(self):
        ids, (code, out) = self.replica_case("b")  # b is the right option of the first question
        self.assertEqual(code, 1)
        self.assertIn(f"ponovljeni nalazi (prepravka): {ids[0]}", out)
        self.assertNotIn("OK", out)

    def test_a_finding_the_second_reader_does_not_repeat_is_chance(self):
        ids, (code, out) = self.replica_case("a")
        self.assertEqual(code, 0, out)
        self.assertIn("drugi čitalac nije ponovio nijedan nalaz", out)
        self.assertIn("OK", out)

    def test_a_replica_does_not_rescue_a_grade_whose_p_fails(self):
        answers = self.root / "answers.json"
        answers.write_text(json.dumps(right_answers(self.corpus, 1)), encoding="utf-8")
        replica = {
            question_id: {"pick": answer, "pattern": "račun", "why": "provera računa između ponuda."}
            for question_id, answer in right_answers(self.corpus, 1).items()
        }
        replica_path = self.write_replica(replica)
        code, out = self.run_cli(
            "--root", str(self.root), "cueing", "diff", "--grade", "1",
            "--answers", str(answers), "--replica", str(replica_path),
        )
        self.assertEqual(code, 1)
        self.assertIn("p < 1/20", out)

    def write_replica(self, answers, name="replica.json"):
        path = self.root / name
        path.write_text(json.dumps(answers, ensure_ascii=False), encoding="utf-8")
        return path

    def replica_cli(self, replica):
        primary = self.write_replica(right_answers(self.corpus, 1), "primary.json")
        return self.run_cli(
            "--root", str(self.root), "cueing", "diff", "--grade", "1",
            "--answers", str(primary), "--replica", str(replica),
        )

    def test_replica_must_cover_every_choice_question(self):
        ids = [q["id"] for q in choice_questions(self.corpus, 1)]
        for answers, expected in (({}, "nedostaje odgovor"), ({ids[0]: {"pick": "a", "pattern": "novčić", "why": "puk pogodak."}}, "nedostaje odgovor")):
            with self.subTest(answers=answers):
                code, out = self.replica_cli(self.write_replica(answers))
                self.assertEqual(code, 1)
                self.assertIn(expected, out)
                self.assertNotIn("n = ", out)

    def test_replica_rejects_unknown_question_ids(self):
        answers = {qid: {"pick": "a", "pattern": "novčić", "why": "puk pogodak."} for qid in (q["id"] for q in choice_questions(self.corpus, 1))}
        answers["mat-nepoznato-q1"] = {"pick": "a", "pattern": "novčić", "why": "puk pogodak."}
        code, out = self.replica_cli(self.write_replica(answers))
        self.assertEqual(code, 1)
        self.assertIn("mat-nepoznato-q1: id ne pripada izboru zadataka", out)
        self.assertNotIn("n = ", out)

    def test_replica_rejects_legacy_bare_letters(self):
        answers = right_answers(self.corpus, 1)
        code, out = self.replica_cli(self.write_replica(answers))
        self.assertEqual(code, 1)
        self.assertIn("odgovor drugog čitaoca mora biti objekat", out)
        self.assertNotIn("n = ", out)

    def test_replica_rejects_invalid_option_ids(self):
        ids = [q["id"] for q in choice_questions(self.corpus, 1)]
        answers = {qid: {"pick": "a", "pattern": "novčić", "why": "puk pogodak."} for qid in ids}
        answers[ids[0]]["pick"] = "z"
        code, out = self.replica_cli(self.write_replica(answers))
        self.assertEqual(code, 1)
        self.assertIn(f"{ids[0]}: pick mora biti id jedne od ponuda", out)
        self.assertNotIn("n = ", out)

    def test_replica_requires_a_nonempty_reason(self):
        ids = [q["id"] for q in choice_questions(self.corpus, 1)]
        answers = {qid: {"pick": "a", "pattern": "novčić", "why": "puk pogodak."} for qid in ids}
        del answers[ids[0]]["why"]
        code, out = self.replica_cli(self.write_replica(answers))
        self.assertEqual(code, 1)
        self.assertIn(f"{ids[0]}: why mora biti neprazno obrazloženje", out)
        self.assertNotIn("n = ", out)

        for reason in ("", "   "):
            with self.subTest(reason=reason):
                answers[ids[0]]["why"] = reason
                answers[ids[0]]["pick"] = "a"
                answers[ids[0]]["pattern"] = "novčić"
                code, out = self.replica_cli(self.write_replica(answers))
                self.assertEqual(code, 1)
                self.assertIn(f"{ids[0]}: why mora biti neprazno obrazloženje", out)
                self.assertNotIn("n = ", out)

    def test_replica_rejects_a_pattern_outside_the_closed_list(self):
        ids = [q["id"] for q in choice_questions(self.corpus, 1)]
        answers = {qid: {"pick": "a", "pattern": "novčić", "why": "puk pogodak."} for qid in ids}
        answers[ids[0]]["pattern"] = "šablon"
        code, out = self.replica_cli(self.write_replica(answers))
        self.assertEqual(code, 1)
        self.assertIn(f"{ids[0]}: pattern mora biti jedan od dozvoljenih obrazaca", out)
        self.assertNotIn("n = ", out)

    def test_replica_rejects_non_text_key_mappings(self):
        ids = [q["id"] for q in choice_questions(self.corpus, 1)]
        answers = {qid: {"pick": "a", "pattern": "novčić", "why": "puk pogodak."} for qid in ids}
        with self.assertRaisesRegex(ValueError, "ključ mora da mapira id zadatka na tekst"):
            cueing.validate_replica(self.corpus, 1, answers, key={"q001": []})

    def test_diff_rejects_an_object_without_a_pattern(self):
        path = self.root / "answers.json"
        path.write_text(json.dumps({"mat-brojevi-do-10-q3": {"pick": "a", "why": "bez obrasca."}}), encoding="utf-8")
        code, out = self.run_cli("--root", str(self.root), "cueing", "diff", "--grade", "1", "--answers", str(path))
        self.assertEqual(code, 1)
        self.assertIn("mat-brojevi-do-10-q3: nedostaje obrazac", out)
        self.assertNotIn("n = ", out)  # nothing else is computed


if __name__ == "__main__":
    unittest.main()
