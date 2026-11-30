import json
import tempfile
import unittest
from pathlib import Path

from zg import classify, jsonio, paths
from zg.corpus import Corpus
from tests import helpers
from tests.test_blind import all_keys, translit_available

LEVELS = {"basic", "standard"}


def grade_questions(corpus, grade):
    return [q for q in corpus.question_list if corpus.topics[q["topic"]]["grade"] == grade]


def perfect_answers(corpus, grade):
    """What a flawless classifier returns: every question's own topic, level and topic grade."""
    answers = {}
    for question in grade_questions(corpus, grade):
        topic = corpus.topics[question["topic"]]
        answers[question["id"]] = {"topic": topic["id"], "level": question["level"], "grade": topic["grade"]}
    return answers


class DiffTest(unittest.TestCase):
    def setUp(self):
        self.corpus = helpers.fixture_corpus()
        self.first = grade_questions(self.corpus, 1)
        self.qid = self.first[0]["id"]

    def test_perfect_answers_pass(self):
        for grade in (1, 2):
            self.assertEqual(classify.diff(self.corpus, grade, perfect_answers(self.corpus, grade)), [])

    def test_missing_entry(self):
        answers = perfect_answers(self.corpus, 1)
        del answers[self.qid]
        answers[self.first[1]["id"]] = "nije objekat"
        failures = classify.diff(self.corpus, 1, answers)
        self.assertIn({"id": self.qid, "reasons": ["missing"]}, failures)
        self.assertIn({"id": self.first[1]["id"], "reasons": ["missing"]}, failures)

    def test_wrong_topic(self):
        answers = perfect_answers(self.corpus, 1)
        answers[self.qid]["topic"] = "mat-sabiranje-do-10"
        self.assertIn({"id": self.qid, "reasons": ["topic"]}, classify.diff(self.corpus, 1, answers))

    def test_allowed_neighbor_pair_suppresses_only_topic_difference(self):
        answers = perfect_answers(self.corpus, 1)
        topic = self.corpus.questions[self.qid]["topic"]
        neighbor = next(topic_id for topic_id in self.corpus.topics if topic_id != topic)
        answers[self.qid]["topic"] = neighbor
        allowed = {tuple(sorted((topic, neighbor)))}
        self.assertEqual(classify.diff(self.corpus, 1, answers, allowed_neighbors=allowed), [])
        answers[self.qid]["level"] = "standard" if answers[self.qid]["level"] == "basic" else "basic"
        answers[self.qid]["grade"] = 2
        self.assertEqual(
            classify.diff(self.corpus, 1, answers, allowed_neighbors=allowed),
            [{"id": self.qid, "reasons": ["level", "grade"]}],
        )

    def test_unlisted_topic_pair_still_fails(self):
        answers = perfect_answers(self.corpus, 1)
        answers[self.qid]["topic"] = "mat-sabiranje-do-10"
        self.assertIn({"id": self.qid, "reasons": ["topic"]}, classify.diff(self.corpus, 1, answers, allowed_neighbors=set()))

    def test_neighbor_config_rejects_unknown_topics_and_empty_evidence(self):
        topic_pair = ["mat-brojevi-do-10", "mat-sabiranje-do-10"]
        valid_outcome = next(iter(next(iter(self.corpus.editions.values())).outcomes))
        invalid_records = (
            {"topics": [*topic_pair[:1], "mat-nepoznata-tema"], "reason": "Razlog.", "curriculum_outcomes": [valid_outcome]},
            {"topics": topic_pair, "reason": "  ", "curriculum_outcomes": [valid_outcome]},
            {"topics": topic_pair, "reason": "Razlog.", "curriculum_outcomes": []},
        )
        with tempfile.TemporaryDirectory() as temp:
            config_path = Path(temp) / "classify-neighbors.json"
            for record in invalid_records:
                with self.subTest(record=record):
                    jsonio.dump([record], config_path)
                    with self.assertRaises(ValueError):
                        classify.load_allowed_neighbors(self.corpus, config_path)

    def test_nonexistent_topic_id_is_reported_as_topic(self):
        answers = perfect_answers(self.corpus, 1)
        answers[self.qid]["topic"] = "mat-nema-je"
        self.assertEqual(classify.diff(self.corpus, 1, answers), [{"id": self.qid, "reasons": ["topic"]}])

    def test_level_swapped(self):
        answers = perfect_answers(self.corpus, 1)
        answers[self.qid]["level"] = "standard" if self.first[0]["level"] == "basic" else "basic"
        self.assertEqual(classify.diff(self.corpus, 1, answers), [{"id": self.qid, "reasons": ["level"]}])

    def test_grade_too_high(self):
        answers = perfect_answers(self.corpus, 1)
        answers[self.qid]["grade"] = 2  # the topic is of grade 1: a classifier that needs grade 2 misreads it
        self.assertEqual(classify.diff(self.corpus, 1, answers), [{"id": self.qid, "reasons": ["grade"]}])

    def test_grade_as_text(self):
        answers = perfect_answers(self.corpus, 1)
        answers[self.qid]["grade"] = "1"
        self.assertEqual(classify.diff(self.corpus, 1, answers), [{"id": self.qid, "reasons": ["grade"]}])

    def test_grade_out_of_range(self):
        for bad in (0, 9, -1, None, True):
            answers = perfect_answers(self.corpus, 1)
            answers[self.qid]["grade"] = bad
            self.assertEqual(classify.diff(self.corpus, 1, answers), [{"id": self.qid, "reasons": ["grade"]}], bad)

    def test_lower_grade_is_fine(self):
        answers = perfect_answers(self.corpus, 1)
        answers[self.qid]["grade"] = 1
        self.assertEqual(classify.diff(self.corpus, 1, answers), [])

    def test_reasons_come_in_order_and_unknown_is_last(self):
        answers = perfect_answers(self.corpus, 1)
        answers[self.qid] = {"topic": "mat-nema-je", "level": "napredni", "grade": 9}
        answers["mat-nema-q9"] = {"topic": "mat-brojevi-do-10", "level": "basic", "grade": 1}
        failures = classify.diff(self.corpus, 1, answers)
        self.assertEqual(failures[0], {"id": self.qid, "reasons": ["topic", "level", "grade"]})
        self.assertIn({"id": "mat-nema-q9", "reasons": ["unknown"]}, failures)

    def test_failures_follow_file_order(self):
        answers = perfect_answers(self.corpus, 1)
        for question in self.first:
            answers[question["id"]]["level"] = "standard" if question["level"] == "basic" else "basic"
        self.assertEqual([failure["id"] for failure in classify.diff(self.corpus, 1, answers)], [q["id"] for q in self.first])


class SheetTest(unittest.TestCase):
    def setUp(self):
        self.corpus = helpers.fixture_corpus()

    def test_latin_sheet_hides_every_label(self):
        sheet = classify.make_sheet(self.corpus, 1, script="lat", seed=1)
        self.assertEqual(set(sheet), {"grade", "script", "catalog", "items"})
        self.assertEqual((sheet["grade"], sheet["script"]), (1, "lat"))
        self.assertEqual(len(sheet["items"]), 16)
        forbidden = {"answer", "check", "explanation", "level", "topic", "points_to", "round_to", "grade", "mastery", "curriculum", "root_reason"}
        self.assertFalse(all_keys(sheet["items"]) & forbidden, all_keys(sheet["items"]) & forbidden)
        self.assertEqual(all_keys(sheet["items"]), {"id", "prompt", "figure", "choices", "text"})
        self.assertEqual([item["id"] for item in sheet["items"]], [f"q{i:03d}" for i in range(1, 17)])  # opaque: the id never names the topic
        self.assertFalse(any("mat-" in json.dumps(item) for item in sheet["items"]))

    def test_key_matches_the_sheet_it_was_made_with_without_a_seed(self):
        # seed=None seeds from entropy: a key made in a second call would follow another shuffle.
        sheet, key = classify.make_sheet_and_key(self.corpus, 1, script="lat")
        self.assertEqual(classify.make_sheet(self.corpus, 1, script="lat", seed=1)["items"][0]["id"], "q001")
        self.assertEqual(set(key), {item["id"] for item in sheet["items"]})
        inverse = {real: opaque for opaque, real in key.items()}
        for item in sheet["items"]:
            question = self.corpus.questions[key[item["id"]]]
            self.assertEqual((item["prompt"], [c["text"] for c in item["choices"]]), (question["prompt"], [c["text"] for c in question.get("choices", [])]))
        again, key_again = classify.make_sheet_and_key(self.corpus, 1, script="lat", seed=2)
        self.assertEqual(sorted(key_again.values()), sorted(key.values()))
        self.assertEqual({key_again[i["id"]] for i in again["items"]}, set(inverse))
        self.assertEqual(sorted(key_again.values()), sorted(q["id"] for q in grade_questions(self.corpus, 1)))

    def test_diff_translates_opaque_answers_through_the_key(self):
        key = classify.make_sheet_and_key(self.corpus, 1, seed=1)[1]
        real = perfect_answers(self.corpus, 1)
        inverse = {real_id: opaque for opaque, real_id in key.items()}
        opaque = {inverse[rid]: entry for rid, entry in real.items()}
        self.assertTrue(all(rid.startswith("q") for rid in opaque))
        self.assertEqual(classify.diff(self.corpus, 1, opaque, key=key), [])
        opaque["q999"] = {"topic": "mat-brojevi-do-10", "level": "basic", "grade": 1}
        self.assertIn({"id": "q999", "reasons": ["unknown"]}, classify.diff(self.corpus, 1, opaque, key=key))
        # without the key every real question is missing and every opaque id is unknown: the tool must not guess
        failures = classify.diff(self.corpus, 1, opaque)
        self.assertEqual(len(failures), 33)
        self.assertEqual(sorted({r for f in failures for r in f["reasons"]}), ["missing", "unknown"])

    def test_catalog_holds_every_topic_up_to_the_grade(self):
        sheet = classify.make_sheet(self.corpus, 2, script="lat", seed=1)
        self.assertEqual([topic["id"] for topic in sheet["catalog"]], [topic["id"] for topic in self.corpus.topic_list])
        self.assertTrue(all(set(topic) == {"id", "grade", "name", "summary"} for topic in sheet["catalog"]))
        grade_one = classify.make_sheet(self.corpus, 1, script="lat", seed=1)["catalog"]
        self.assertEqual({topic["grade"] for topic in grade_one}, {1})
        self.assertEqual(len(grade_one), 4)

    def test_seed_decides_the_order(self):
        one = classify.make_sheet(self.corpus, 1, script="lat", seed=1)["items"]
        again = classify.make_sheet(self.corpus, 1, script="lat", seed=1)["items"]
        other = classify.make_sheet(self.corpus, 1, script="lat", seed=2)["items"]
        self.assertEqual(one, again)
        self.assertEqual({item["id"] for item in one}, {item["id"] for item in other})

    def test_unknown_script(self):
        with self.assertRaises(ValueError):
            classify.make_sheet(self.corpus, 1, script="arabic")

    @unittest.skipUnless(translit_available(), "zg.translit nije dostupan")
    def test_cyrillic_is_the_default(self):
        sheet = classify.make_sheet(self.corpus, 1, seed=1)
        self.assertEqual(sheet["script"], "cyr")
        text = json.dumps(sheet, ensure_ascii=False)
        self.assertNotIn("чitanje", text)
        self.assertIn("Бројеви до 10", text)


class CliTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = helpers.write_corpus(Path(self.tmp.name), helpers.fixture_raw())
        import contextlib
        import io
        from zg import __main__ as cli
        self.cli, self.redirect, self.io = cli, contextlib, io

    def run_cli(self, *argv):
        out = self.io.StringIO()
        with self.redirect.redirect_stdout(out):
            return self.cli.main(list(argv)), out.getvalue()

    def test_sheet_then_diff_round_trip(self):
        sheet = self.root / "sheet.json"
        code, out = self.run_cli("--root", str(self.root), "classify", "sheet", "--grade", "1", "--script", "lat", "--out", str(sheet))  # no seed: the key must still fit
        self.assertEqual(code, 0, out)
        loaded = json.loads(sheet.read_text(encoding="utf-8"))
        self.assertEqual(len(loaded["items"]), 16)
        self.assertEqual(len(loaded["catalog"]), 4)
        self.assertTrue(all(item["id"].startswith("q") for item in loaded["items"]))
        key_file = self.root / "sheet.key.json"
        self.assertTrue(key_file.exists(), out)
        self.assertIn("sheet.key.json", out)
        key = json.loads(key_file.read_text(encoding="utf-8"))
        self.assertEqual(len(key), 16)
        corpus = helpers.fixture_corpus()
        real = perfect_answers(corpus, 1)
        inverse = {rid: opaque for opaque, rid in key.items()}
        answers = {inverse[rid]: entry for rid, entry in real.items()}
        file = self.root / "answers.json"
        file.write_text(json.dumps(answers), encoding="utf-8")
        code, out = self.run_cli("--root", str(self.root), "classify", "diff", "--grade", "1", "--answers", str(file), "--key", str(key_file))
        self.assertEqual(code, 0, out)
        self.assertTrue(out.endswith("OK\n"), out)
        # opaque answers without the key: every id is unknown and the tool says why
        code, out = self.run_cli("--root", str(self.root), "classify", "diff", "--grade", "1", "--answers", str(file))
        self.assertEqual(code, 1)
        self.assertIn("šifrovane", out)
        self.assertIn("--key", out)

    def test_stale_sheet_holds_only_the_unmarked_or_changed_questions(self):
        root = self.root
        corpus = helpers.fixture_corpus()
        ids = [q["id"] for q in grade_questions(corpus, 1)]
        passed = root / "passed.json"
        jsonio.dump(ids[:-1], passed)
        self.assertEqual(self.run_cli("--root", str(root), "ledger", "mark", "--gate", "classify", "--grade", "1", "--only-ids", str(passed))[0], 0)
        sheet = root / "stale.json"
        code, out = self.run_cli("--root", str(root), "classify", "sheet", "--grade", "1", "--script", "lat", "--stale", "--out", str(sheet))
        self.assertEqual(code, 0, out)
        loaded = json.loads(sheet.read_text(encoding="utf-8"))
        key = json.loads((root / "stale.key.json").read_text(encoding="utf-8"))
        self.assertEqual([key[i["id"]] for i in loaded["items"]], [ids[-1]])
        self.assertEqual(len(loaded["catalog"]), 4)  # the catalog always covers the whole grade
        # nothing stale: a message, exit 0, no file
        jsonio.dump(ids, passed)
        self.run_cli("--root", str(root), "ledger", "mark", "--gate", "classify", "--grade", "1", "--only-ids", str(passed))
        (root / "stale.json").unlink()
        code, out = self.run_cli("--root", str(root), "classify", "sheet", "--grade", "1", "--script", "lat", "--stale", "--out", str(sheet))
        self.assertEqual(code, 0)
        self.assertIn("nema zastarelih zadataka", out)
        self.assertFalse(sheet.exists())

    def test_stale_diff_checks_only_the_stale_questions(self):
        root = self.root
        corpus = helpers.fixture_corpus()
        ids = [q["id"] for q in grade_questions(corpus, 1)]
        passed = root / "passed.json"
        jsonio.dump(ids[:-1], passed)
        self.run_cli("--root", str(root), "ledger", "mark", "--gate", "classify", "--grade", "1", "--only-ids", str(passed))
        sheet = root / "stale.json"
        self.run_cli("--root", str(root), "classify", "sheet", "--grade", "1", "--script", "lat", "--stale", "--out", str(sheet))
        key = json.loads((root / "stale.key.json").read_text(encoding="utf-8"))
        opaque = next(o for o, real in key.items() if real == ids[-1])
        answers = root / "answers.json"
        level = corpus.questions[ids[-1]]["level"]
        jsonio.dump({opaque: {"topic": "mat-brojevi-do-10", "level": level, "grade": 1}}, answers)  # wrong topic on purpose
        code, out = self.run_cli("--root", str(root), "classify", "diff", "--grade", "1", "--stale", "--key", str(root / "stale.key.json"), "--answers", str(answers))
        self.assertEqual(code, 1)
        self.assertEqual([line for line in out.splitlines() if line.startswith("mat-")], [f"{ids[-1]}: topic"])
        # without --stale every other question of the grade is missing
        code, out = self.run_cli("--root", str(root), "classify", "diff", "--grade", "1", "--key", str(root / "stale.key.json"), "--answers", str(answers))
        self.assertEqual(code, 1)
        self.assertIn("missing", out)

    def test_diff_reports_every_reason_and_exits_one(self):
        answers = perfect_answers(helpers.fixture_corpus(), 1)
        answers["mat-brojevi-do-10-q1"]["topic"] = "mat-sabiranje-do-10"
        answers["mat-brojevi-do-10-q2"]["level"] = "standard"
        answers["mat-brojevi-do-10-q4"]["grade"] = 3
        del answers["mat-brojevi-do-10-q3"]
        answers["mat-nema-q9"] = {"topic": "mat-brojevi-do-10", "level": "basic", "grade": 1}
        file = self.root / "answers.json"
        file.write_text(json.dumps(answers), encoding="utf-8")
        code, out = self.run_cli("--root", str(self.root), "classify", "diff", "--grade", "1", "--answers", str(file))
        self.assertEqual(code, 1)
        for line in (
            "mat-brojevi-do-10-q1: topic",
            "mat-brojevi-do-10-q2: level",
            "mat-brojevi-do-10-q3: missing",
            "mat-brojevi-do-10-q4: grade",
            "mat-nema-q9: unknown",
        ):
            self.assertIn(line, out)
        self.assertIn("5 grešaka", out)

    def test_diff_loads_allowed_neighbors_from_selected_root(self):
        corpus = Corpus.load("math", root=self.root)
        answers = perfect_answers(corpus, 1)
        question_id = "mat-brojevi-do-10-q1"
        answers[question_id]["topic"] = "mat-sabiranje-do-10"
        answer_file = self.root / "answers.json"
        jsonio.dump(answers, answer_file)
        jsonio.dump(
            [
                {
                    "topics": ["mat-brojevi-do-10", "mat-sabiranje-do-10"],
                    "reason": "Kratak zadatak o sabiranju može se čitati kao računanje broja ili kao sabiranje.",
                    "curriculum_outcomes": ["g1-2026-002"],
                }
            ],
            paths.classify_neighbors_file(self.root),
        )
        code, out = self.run_cli(
            "--root", str(self.root), "classify", "diff", "--grade", "1", "--answers", str(answer_file)
        )
        self.assertEqual(code, 0, out)
        self.assertTrue(out.endswith("OK\n"), out)

    def test_diff_fails_closed_on_invalid_neighbor_config(self):
        corpus = Corpus.load("math", root=self.root)
        answers = perfect_answers(corpus, 1)
        answer_file = self.root / "answers.json"
        jsonio.dump(answers, answer_file)
        jsonio.dump(
            [
                {
                    "topics": ["mat-brojevi-do-10", "mat-sabiranje-do-10"],
                    "reason": "Par tema.",
                    "curriculum_outcomes": ["g1-2026-999"],
                }
            ],
            paths.classify_neighbors_file(self.root),
        )
        code, out = self.run_cli(
            "--root", str(self.root), "classify", "diff", "--grade", "1", "--answers", str(answer_file)
        )
        self.assertEqual(code, 1)
        self.assertIn("nepoznat ishod programa", out)

    def test_diff_merges_several_answer_files_in_order(self):
        answers = perfect_answers(helpers.fixture_corpus(), 1)
        first, second = self.root / "a.json", self.root / "b.json"
        first.write_text(json.dumps(dict(list(answers.items())[:8])), encoding="utf-8")
        second.write_text(json.dumps(dict(list(answers.items())[8:])), encoding="utf-8")
        code, out = self.run_cli("--root", str(self.root), "classify", "diff", "--grade", "1", "--answers", str(first), str(second))
        self.assertEqual(code, 0, out)
        # a later file wins for the same id
        first.write_text(json.dumps({"mat-brojevi-do-10-q1": dict(answers["mat-brojevi-do-10-q1"])}), encoding="utf-8")
        second.write_text(json.dumps({"mat-brojevi-do-10-q1": dict(answers["mat-brojevi-do-10-q1"], level="standard")}), encoding="utf-8")
        code, out = self.run_cli("--root", str(self.root), "classify", "diff", "--grade", "1", "--answers", str(first), str(second))
        self.assertEqual(code, 1)
        self.assertIn("mat-brojevi-do-10-q1: level", out)

    def test_diff_rejects_a_file_that_is_not_an_object(self):
        file = self.root / "answers.json"
        file.write_text(json.dumps([1, 2]), encoding="utf-8")
        code, out = self.run_cli("--root", str(self.root), "classify", "diff", "--grade", "1", "--answers", str(file))
        self.assertEqual(code, 1)
        self.assertIn("mora biti objekat", out)


if __name__ == "__main__":
    unittest.main()
