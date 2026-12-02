import tempfile
import unittest
from pathlib import Path

from zg import build, jsonio, ledger
from zg.corpus import Corpus
from zg.issues import Issues
from zg.lint import text
from tests import helpers

PAGE = """<!doctype html>
<html lang="sr-Latn">
<head><meta charset="utf-8"><title>Znanjograf — mapa znanja</title>
<link rel="stylesheet" href="../css/zg.css">
<script type="module" src="../js/pages/map.js"></script>
</head>
<body data-pismo="lat" data-podaci="../podaci/">
<main><p class="zg-noscript" id="zg-fallback" hidden><!--zg:static:common.fallback.file--></p></main>
<noscript><!--zg:static:common.noscript--></noscript>
</body></html>
"""
PAGE_JS = 'import { strings } from "../strings.js";\nexport const label = strings.title;\n'
STRINGS_JS = (
    "export const strings = {\n"
    '  "common.fallback.file": "Znanjograf radi samo kad je otvoren sa servera.",\n'
    '  "common.noscript": "Znanjograf radi samo sa uključenim JavaScriptom.",\n'
    '  "page.map.description": "Mapa znanja za probu.",\n'
    "};\n"
)
EDGE = "mat-sabiranje-do-10>mat-brojevi-do-10"
ROOT = "mat-brojevi-do-10"
EDITED = "mat-sabiranje-do-10-q1"


class SiteCase(unittest.TestCase):
    """A tiny site around the fixture corpus, built into a temporary directory."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.raw = helpers.fixture_raw()
        helpers.write_corpus(self.root, self.raw)
        self.site = self.root / "site-src"
        (self.site / "mapa").mkdir(parents=True)
        (self.site / "mapa" / "index.html").write_text(PAGE, encoding="utf-8")
        (self.site / "js" / "pages").mkdir(parents=True)
        (self.site / "js" / "strings.js").write_text(STRINGS_JS, encoding="utf-8")
        (self.site / "js" / "pages" / "map.js").write_text(PAGE_JS, encoding="utf-8")
        self.out = self.root / "_site"

    def tearDown(self):
        self.tmp.cleanup()

    def build(self):
        build.build_site(self.root, self.out, self.site)

    def load(self, *parts):
        return jsonio.load(self.out.joinpath(*parts))


class EdgeNotesTest(SiteCase):
    """What the map shows next to an edge and next to a topic without prerequisites."""

    def setUp(self):
        super().setUp()
        self.build()

    def test_index_carries_every_edge_reason_keyed_as_the_ledger(self):
        index = self.load("podaci", "index.lat.json")
        self.assertEqual(len(index["edgeReasons"]), len(index["edges"]))
        self.assertEqual(index["edgeReasons"][EDGE], "Sabiranje brojeva do 10 zahteva poznavanje samih brojeva do 10.")
        self.assertEqual(index["edges"][0][:2], EDGE.split(">"))

    def test_cyrillic_edge_reasons_keep_the_keys_and_change_the_text(self):
        latin = self.load("podaci", "index.lat.json")["edgeReasons"]
        cyrillic = self.load("cir", "podaci", "index.cyr.json")["edgeReasons"]
        self.assertEqual(set(cyrillic), set(latin))
        self.assertTrue(cyrillic[EDGE].startswith("Сабирање бројева до 10"))
        self.assertNotEqual(cyrillic[EDGE], latin[EDGE])

    def test_grade_bundle_carries_root_reason_only_where_the_topic_has_one(self):
        topics = self.load("podaci", "g1.lat.json")["topics"]
        self.assertEqual(topics[ROOT]["root_reason"], "Ovo je pojam od koga polaze svi ostali: bez brojeva do 10 nema sabiranja.")
        self.assertNotIn("root_reason", topics["mat-sabiranje-do-10"])
        mirrored = self.load("cir", "podaci", "g1.cyr.json")["topics"]
        self.assertTrue(mirrored[ROOT]["root_reason"].startswith("Ово је појам"))
        self.assertNotIn("root_reason", mirrored["mat-sabiranje-do-10"])

    def test_without_a_ledger_the_bundles_say_nothing_about_checks(self):
        self.assertIsNone(self.load("podaci", "index.lat.json")["passedEdges"])
        self.assertNotIn("passed", self.load("podaci", "g1.lat.json"))


class ChecksExportTest(SiteCase):
    """The counts the site shows next to a topic: what passed which gate and is unchanged since."""

    def setUp(self):
        super().setUp()
        corpus = Corpus.from_raw("math", self.raw)
        path = self.root / "data" / "ledger.json"
        grade1 = [q["id"] for q in corpus.question_list if corpus.topics[q["topic"]]["grade"] == 1]
        ledger.mark("verify", grade1, dict(corpus.questions), path)
        ledger.mark("blind-solve", ["mat-brojevi-do-10-q1"], dict(corpus.questions), path)
        ledger.mark("edges", [EDGE], ledger.gate_records(corpus, "edges"), path)
        helpers.question(self.raw, EDITED)["explanation"] = "Pojašnjenje izmenjeno posle provere."
        helpers.write_corpus(self.root, self.raw)
        self.grade1 = grade1
        self.build()

    def test_grade_bundle_lists_what_passed_each_question_gate_and_is_unchanged(self):
        passed = self.load("podaci", "g1.lat.json")["passed"]
        self.assertEqual(sorted(passed), sorted(ledger.GATES[:-1]))
        self.assertEqual(passed["verify"], [question_id for question_id in self.grade1 if question_id != EDITED])
        self.assertEqual(passed["blind-solve"], ["mat-brojevi-do-10-q1"])
        self.assertEqual(passed["classify"], [])
        self.assertEqual(passed["cueing"], [])

    def test_mirrored_bundle_carries_the_same_ids(self):
        self.assertEqual(self.load("cir", "podaci", "g1.cyr.json")["passed"], self.load("podaci", "g1.lat.json")["passed"])

    def test_other_grades_carry_their_own_questions_only(self):
        passed = self.load("podaci", "g2.lat.json")["passed"]
        self.assertTrue(all(question_id not in passed["verify"] for question_id in self.grade1))

    def test_index_lists_the_edges_that_passed(self):
        self.assertEqual(self.load("podaci", "index.lat.json")["passedEdges"], [EDGE])
        self.assertEqual(self.load("cir", "podaci", "index.cyr.json")["passedEdges"], [EDGE])

    def test_the_mirror_lint_does_not_read_the_ids_as_serbian_text(self):
        issues = Issues()
        self.assertGreater(text.run_built(issues, self.out), 0)
        self.assertEqual(list(issues), [])


if __name__ == "__main__":
    unittest.main()
