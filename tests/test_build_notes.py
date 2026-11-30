import tempfile
import unittest
from pathlib import Path

from zg import build, jsonio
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
    "};\n"
)
EDGE = "mat-sabiranje-do-10>mat-brojevi-do-10"
ROOT = "mat-brojevi-do-10"


class EdgeNotesTest(unittest.TestCase):
    """What the map shows next to an edge and next to a topic without prerequisites."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        helpers.write_corpus(self.root, helpers.fixture_raw())
        self.site = self.root / "site-src"
        (self.site / "mapa").mkdir(parents=True)
        (self.site / "mapa" / "index.html").write_text(PAGE, encoding="utf-8")
        (self.site / "js" / "pages").mkdir(parents=True)
        (self.site / "js" / "strings.js").write_text(STRINGS_JS, encoding="utf-8")
        (self.site / "js" / "pages" / "map.js").write_text(PAGE_JS, encoding="utf-8")
        self.out = self.root / "_site"
        build.build_site(self.root, self.out, self.site)

    def tearDown(self):
        self.tmp.cleanup()

    def load(self, *parts):
        return jsonio.load(self.out.joinpath(*parts))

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


if __name__ == "__main__":
    unittest.main()
