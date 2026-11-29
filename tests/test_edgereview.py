import contextlib
import copy
import io
import sys
import tempfile
import types
import unittest
from pathlib import Path
from unittest import mock

from zg import edgereview
from zg import __main__ as cli
from zg import jsonio
from zg.corpus import Corpus
from tests import helpers
from tests.test_blind import all_keys, letters, translit_available

TRANSLIT = "zg.translit.rules"
FORBIDDEN = {"explanation", "check", "level", "points_to"}
GRADE = 2
FIRST_EDGE = "mat-sabiranje-do-100>mat-sabiranje-do-20"  # the first edge of grade 2 in file order


def edges_of_grade(corpus, grade):
    return [e for e in corpus.edge_list if corpus.topics[e["topic"]]["grade"] == grade]


def edge_ids(edges):
    return [f"{e['topic']}>{e['requires']}" for e in edges]


def flat_items(parts):
    return [item for part in parts for item in part]


class PacketsTest(unittest.TestCase):
    def setUp(self):
        self.corpus = helpers.fixture_corpus()
        self.edges = edges_of_grade(self.corpus, GRADE)

    def packets(self, **kwargs):
        return edgereview.packets(self.corpus, GRADE, **kwargs)

    def test_edges_are_split_into_packets_of_at_most_size(self):
        parts = self.packets(size=4, script="lat")
        self.assertEqual([len(part) for part in parts], [4, 2])  # ceil(6/4) packets: 4 and 2
        self.assertEqual([item["edge"] for item in flat_items(parts)], edge_ids(self.edges))
        self.assertEqual([len(part) for part in self.packets(script="lat")], [6])  # default size 24

    def test_every_item_is_one_edge_with_its_two_ends(self):
        item = self.packets(script="lat")[0][0]
        edge = self.edges[0]
        self.assertEqual(
            set(item), {"edge", "strength", "reason", "topic", "requires", "topic_questions", "requires_questions"}
        )
        self.assertEqual(item["edge"], FIRST_EDGE)
        self.assertEqual(item["strength"], edge["strength"])
        self.assertEqual(item["reason"], edge["reason"])
        self.assertEqual(set(item["topic"]), {"id", "name", "summary", "mastery"})
        self.assertEqual(set(item["requires"]), {"id", "name", "summary", "mastery"})
        self.assertEqual(item["topic"]["id"], "mat-sabiranje-do-100")
        self.assertEqual(item["topic"]["name"], "Sabiranje do 100")
        self.assertEqual(item["topic"]["summary"], "Sabiranje dvocifrenih brojeva u okviru prve stotine.")
        self.assertEqual(item["topic"]["mastery"], self.corpus.topics["mat-sabiranje-do-100"]["mastery"])
        self.assertEqual(item["requires"]["id"], "mat-sabiranje-do-20")
        self.assertEqual(item["requires"]["mastery"], self.corpus.topics["mat-sabiranje-do-20"]["mastery"])

    def test_topic_questions_are_only_the_standard_questions_of_the_topic(self):
        for item in flat_items(self.packets(script="lat")):
            standard = [q["id"] for q in self.corpus.bank(item["topic"]["id"]) if q["level"] == "standard"]
            self.assertEqual([q["id"] for q in item["topic_questions"]], standard)
            for question in item["topic_questions"]:
                self.assertEqual(self.corpus.questions[question["id"]]["level"], "standard")

    def test_requires_questions_are_every_question_of_the_prerequisite(self):
        for item in flat_items(self.packets(script="lat")):
            bank = self.corpus.bank(item["requires"]["id"])
            self.assertEqual([q["id"] for q in item["requires_questions"]], [q["id"] for q in bank])

    def test_question_items_carry_the_text_and_the_answer(self):
        items = {item["edge"]: item for item in flat_items(self.packets(script="lat"))}
        item = items["mat-poredjenje-do-100>mat-brojevi-do-10"]
        for question in item["topic_questions"] + item["requires_questions"]:
            self.assertEqual(set(question), {"id", "prompt", "figure", "choices", "answer"})
            bank = self.corpus.questions[question["id"]]
            self.assertEqual(question["prompt"], bank["prompt"])
            self.assertEqual(question["answer"], bank["answer"])
            self.assertEqual(question["choices"], [{"id": c["id"], "text": c["text"]} for c in bank.get("choices", [])])
            self.assertIsNone(question["figure"])
        question = next(q for q in item["topic_questions"] if q["id"] == "mat-poredjenje-do-100-q3")
        self.assertEqual(question["answer"], "b")
        self.assertEqual(question["choices"], [{"id": "a", "text": "$>$"}, {"id": "b", "text": "$<$"}, {"id": "c", "text": "$=$"}])
        self.assertEqual(set(q["id"] for q in item["requires_questions"]), {"mat-brojevi-do-10-q1", "mat-brojevi-do-10-q2", "mat-brojevi-do-10-q3", "mat-brojevi-do-10-q4"})

    def test_no_item_carries_what_the_reviewer_must_judge(self):
        self.assertEqual(all_keys(self.packets(script="lat")) & FORBIDDEN, set())
        self.assertEqual(all_keys(self.packets()) & FORBIDDEN, set())

    def test_only_keeps_just_those_edges(self):
        parts = self.packets(size=4, only={FIRST_EDGE}, script="lat")
        self.assertEqual([[item["edge"] for item in part] for part in parts], [[FIRST_EDGE]])

    def test_only_ignores_edges_of_other_grades(self):
        self.assertEqual(self.packets(only={"mat-sabiranje-do-10>mat-brojevi-do-10"}, script="lat"), [])

    def test_order_is_area_then_file(self):
        raw = helpers.fixture_raw()
        helpers.topic(raw, "mat-zadaci-sa-sabiranjem")["area"] = "geometry"
        helpers.topic(raw, "mat-oduzimanje-do-100")["area"] = "data"
        corpus = Corpus.from_raw("math", raw)
        ids = [item["edge"] for item in flat_items(edgereview.packets(corpus, GRADE, script="lat"))]
        # numbers first, in file order…
        self.assertEqual(
            ids[:3],
            ["mat-sabiranje-do-100>mat-sabiranje-do-20", "mat-poredjenje-do-100>mat-brojevi-do-10", "mat-poredjenje-do-100>mat-sabiranje-do-10"],
        )
        # …then geometry, then data, each in file order
        self.assertEqual(ids[3:5], ["mat-zadaci-sa-sabiranjem>mat-sabiranje-do-100", "mat-zadaci-sa-sabiranjem>mat-poredjenje-do-100"])
        self.assertEqual(ids[5:], ["mat-oduzimanje-do-100>mat-sabiranje-do-100"])

    def test_unknown_script_is_refused(self):
        with self.assertRaises(ValueError):
            self.packets(script="cir")

    def test_size_below_one_is_refused(self):
        with self.assertRaises(ValueError):
            self.packets(size=0, script="lat")

    def test_packets_change_nothing(self):
        before = copy.deepcopy((self.corpus.edge_list, self.corpus.question_list, self.corpus.topic_list))
        self.packets()
        self.assertEqual((self.corpus.edge_list, self.corpus.question_list, self.corpus.topic_list), before)

    def test_texts_and_figures_follow_the_script(self):
        fake = types.ModuleType(TRANSLIT)
        figure = {"kind": "pictogram", "alt": "Prava od 0 do 10", "symbol": "ab", "items": [{"label": "polovina", "count": 1}]}
        self.corpus.questions["mat-sabiranje-do-100-q3"]["figure"] = figure
        before = copy.deepcopy((self.corpus.edge_list, self.corpus.question_list))
        fake.to_cyrillic = lambda text, lexicon=None: text.upper()
        with mock.patch.dict(sys.modules, {TRANSLIT: fake}):
            parts = self.packets()
        item = parts[0][0]
        self.assertEqual(item["reason"], self.edges[0]["reason"].upper())
        question = next(q for q in item["topic_questions"] if q["id"] == "mat-sabiranje-do-100-q3")
        # what code reads (kind, the pictogram symbol) stays as written, every text a reader reads goes to the script
        self.assertEqual(
            question["figure"],
            {"kind": "pictogram", "alt": "PRAVA OD 0 DO 10", "symbol": "ab", "items": [{"label": "POLOVINA", "count": 1}]},
        )
        self.assertEqual(question["answer"], self.corpus.questions["mat-sabiranje-do-100-q3"]["answer"])  # a value, not a text
        self.assertEqual((self.corpus.edge_list, self.corpus.question_list), before)

    @unittest.skipUnless(translit_available(), "zg.translit nije dostupan")
    def test_cyrillic_is_the_default_and_ids_stay_latin(self):
        from zg.translit import rules

        parts = self.packets()  # no script: Cyrillic, as the other sheets are
        item = parts[0][0]
        bank = self.corpus.topics["mat-sabiranje-do-100"]
        self.assertEqual(item["topic"]["name"], rules.to_cyrillic(bank["name"], self.corpus.lexicon))
        self.assertEqual(item["topic"]["summary"], rules.to_cyrillic(bank["summary"], self.corpus.lexicon))
        self.assertEqual(item["topic"]["mastery"], [rules.to_cyrillic(m, self.corpus.lexicon) for m in bank["mastery"]])
        self.assertEqual(item["reason"], rules.to_cyrillic(self.edges[0]["reason"], self.corpus.lexicon))
        self.assertEqual(letters(item["topic"]["name"], "LATIN"), set())
        # ids, machine values and answers stay exactly as written
        self.assertEqual(item["edge"], FIRST_EDGE)
        self.assertEqual(item["strength"], "hard")
        question = item["topic_questions"][0]
        self.assertEqual(question["id"], "mat-sabiranje-do-100-q3")
        self.assertEqual(question["answer"], self.corpus.questions["mat-sabiranje-do-100-q3"]["answer"])
        self.assertEqual(letters(question["prompt"], "LATIN"), set())


class CliTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = helpers.write_corpus(Path(self.tmp.name), helpers.fixture_raw())
        self.out = Path(self.tmp.name) / "paketi"

    def run_cli(self, *argv):
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            return cli.main(list(argv)), out.getvalue()

    def read_packet(self, name):
        return jsonio.load(self.out / name)

    def test_packet_round_trip(self):
        code, out = self.run_cli(
            "--root", str(self.root), "edges", "packet", "--grade", "2", "--size", "4", "--script", "lat", "--out-dir", str(self.out)
        )
        self.assertEqual(code, 0, out)
        self.assertEqual(sorted(path.name for path in self.out.glob("*.json")), ["g2-edges-1.json", "g2-edges-2.json"])
        first, second = self.read_packet("g2-edges-1.json"), self.read_packet("g2-edges-2.json")
        self.assertEqual((first["grade"], first["script"], first["packet"], first["of"]), (2, "lat", 1, 2))
        self.assertEqual((second["packet"], second["of"]), (2, 2))
        self.assertEqual(len(first["items"]), 4)
        self.assertEqual(len(second["items"]), 2)
        corpus = helpers.fixture_corpus()
        expected = edge_ids(edges_of_grade(corpus, 2))
        self.assertEqual([item["edge"] for item in first["items"] + second["items"]], expected)
        self.assertEqual(all_keys([first, second]) & FORBIDDEN, set())
        self.assertIn("g2-edges-1.json", out)  # every written path is printed
        self.assertIn("g2-edges-2.json", out)

    def test_out_dir_is_created_when_missing(self):
        deep = Path(self.tmp.name) / "duboko" / "u" / "novom"
        code, out = self.run_cli("--root", str(self.root), "edges", "packet", "--grade", "2", "--out-dir", str(deep))
        self.assertEqual(code, 0, out)
        self.assertTrue((deep / "g2-edges-1.json").exists())

    def test_stale_with_nothing_stale_writes_nothing(self):
        self.run_cli("--root", str(self.root), "ledger", "mark", "--gate", "edges", "--grade", "2")
        code, out = self.run_cli("--root", str(self.root), "edges", "packet", "--grade", "2", "--stale", "--out-dir", str(self.out))
        self.assertEqual(code, 0, out)
        self.assertIn("nema zastarelih grana", out)
        self.assertFalse(self.out.exists())

    def test_stale_without_a_ledger_says_so(self):
        code, out = self.run_cli("--root", str(self.root), "edges", "packet", "--grade", "2", "--stale", "--out-dir", str(self.out))
        self.assertEqual(code, 0, out)
        self.assertIn("nema zastarelih grana", out)
        self.assertFalse(self.out.exists())

    def test_stale_writes_only_the_changed_edges(self):
        self.run_cli("--root", str(self.root), "ledger", "mark", "--gate", "edges", "--grade", "2")
        file = self.root / "data" / "math" / "g2" / "edges.json"
        edges = jsonio.load(file)
        edges[0]["reason"] = "Novi razlog za proveru."
        jsonio.dump(edges, file)
        code, out = self.run_cli(
            "--root", str(self.root), "edges", "packet", "--grade", "2", "--stale", "--script", "lat", "--out-dir", str(self.out)
        )
        self.assertEqual(code, 0, out)
        self.assertEqual(sorted(path.name for path in self.out.glob("*.json")), ["g2-edges-1.json"])
        packet = self.read_packet("g2-edges-1.json")
        self.assertEqual([item["edge"] for item in packet["items"]], [FIRST_EDGE])
        self.assertEqual(packet["items"][0]["reason"], "Novi razlog za proveru.")

    def test_size_below_one_is_refused(self):
        code, out = self.run_cli("--root", str(self.root), "edges", "packet", "--grade", "2", "--size", "0", "--out-dir", str(self.out))
        self.assertEqual(code, 1)
        self.assertFalse(self.out.exists())

    def test_a_grade_without_edges_says_so(self):
        code, out = self.run_cli("--root", str(self.root), "edges", "packet", "--grade", "3", "--out-dir", str(self.out))
        self.assertEqual(code, 0, out)
        self.assertIn("nema grana", out)
        self.assertFalse(self.out.exists())


if __name__ == "__main__":
    unittest.main()
