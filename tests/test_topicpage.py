import re
import tempfile
import unittest
from pathlib import Path

from zg import build, paths, topicpage
from tests import helpers

LAT = lambda value: value
NO_PROSE_ATTRIBUTES = re.compile(r'\b(?:aria-label|alt|title)="')


def labels_for(script="lat", corpus=None):
    """The real labels, as the build would scrape them from that tree's strings.js."""
    source = (paths.SITE_SRC / "js" / "strings.js").read_text(encoding="utf-8")
    if script == "cyr":
        source = build._translit_js_strings(source, corpus.lexicon)
    keys = topicpage.TOPIC_KEYS + ("topic.hub.description", "topic.alias.description", "site.name", "site.description")
    return build._string_values(source, keys)


class RecordsTest(unittest.TestCase):
    def setUp(self):
        self.corpus = helpers.fixture_corpus()
        self.records = topicpage.records(self.corpus, {})

    def test_every_topic_gets_one_record_in_learning_order(self):
        expected = sorted(self.corpus.topics, key=lambda topic_id: (self.corpus.topics[topic_id]["grade"], topic_id))
        self.assertEqual(list(self.records), expected)
        self.assertEqual(len(self.records), 8)

    def test_counts_split_choice_questions_for_cueing(self):
        record = self.records["mat-brojevi-do-10"]
        self.assertEqual(record["checks"]["verify"], (0, 4))
        self.assertEqual(record["checks"]["cueing"], (0, 1), "only the one choice question is a cueing candidate")
        self.assertGreater(record["checks"]["edges"][1], 0, "a root still has dependent edges")
        self.assertFalse(record["has_ledger"])

    def test_a_passed_hash_moves_only_its_gate(self):
        passed = {"verify": {"mat-brojevi-do-10-q1"}, "edges": set()}
        records = topicpage.records(self.corpus, passed)
        self.assertEqual(records["mat-brojevi-do-10"]["checks"]["verify"], (1, 4))
        self.assertEqual(records["mat-brojevi-do-10"]["checks"]["blind-solve"], (0, 4))
        self.assertTrue(records["mat-brojevi-do-10"]["has_ledger"])

    def test_edges_and_outcomes_are_carried(self):
        record = self.records["mat-sabiranje-do-10"]
        self.assertIn("mat-brojevi-do-10", [edge["id"] for edge in record["prereqs"]])
        self.assertEqual(record["outcomes"][0]["id"], "g1-2026-002")
        self.assertIsNone(record["review"])


class PageTest(unittest.TestCase):
    def setUp(self):
        self.corpus = helpers.fixture_corpus()
        self.records = topicpage.records(self.corpus, {})
        self.labels = labels_for()

    def html(self, topic_id, script="lat", labels=None):
        text = LAT if script == "lat" else build._text_factory("cyr", self.corpus.lexicon)
        return topicpage.page_html(self.records[topic_id], self.records, labels or self.labels, script, text)

    def test_a_page_links_to_its_prereqs_as_real_pages(self):
        html = self.html("mat-sabiranje-do-10")
        self.assertIn("<h1>Sabiranje do 10</h1>", html)
        self.assertIn('href="../mat-brojevi-do-10/"', html)
        self.assertIn('href="../../mapa/#mat-sabiranje-do-10"', html)
        self.assertIn('href="../../dijagnostika/#mat-sabiranje-do-10"', html)
        self.assertIn("<!--zg:draft-->", html)
        self.assertEqual(NO_PROSE_ATTRIBUTES.findall(html), [], "no Serbian prose in attributes")

    def test_the_meta_line_shows_the_area_when_it_adds_something(self):
        record = dict(self.records["mat-brojevi-do-10"], unit="Merenje i mere", area="geometry")
        html = topicpage.page_html(record, self.records, self.labels, "lat", LAT)
        self.assertIn("Merenje i mere · Geometrija i merenje", html)

    def test_the_meta_line_keeps_one_label_when_unit_and_area_agree(self):
        html = self.html("mat-brojevi-do-10")
        self.assertNotIn("Brojevi · Brojevi", html)

    def test_without_a_ledger_the_page_says_so_instead_of_chips(self):
        html = self.html("mat-brojevi-do-10")
        self.assertIn(self.labels["topic.checks.none"], html)
        self.assertNotIn('class="zg-checks"', html)
        self.assertNotIn("zg-note-ok", html, "no teacher-review claim without teachers.json")

    def test_with_a_ledger_every_gate_shows_done_and_total(self):
        records = topicpage.records(self.corpus, {"verify": {"mat-brojevi-do-10-q1"}, "edges": set()})
        html = topicpage.page_html(records["mat-brojevi-do-10"], records, self.labels, "lat", LAT)
        self.assertIn("Odgovor proveren računom: 1 od 4", html)
        self.assertIn("Rešeno bez pogleda u odgovor: 0 od 4", html)
        self.assertIn("Ponude ne odaju odgovor: 0 od 1", html)

    def test_the_cyrillic_page_is_written_in_cyrillic(self):
        html = self.html("mat-brojevi-do-10", script="cyr", labels=labels_for("cyr", self.corpus))
        self.assertIn("<h1>Бројеви до 10</h1>", html)
        self.assertIn('lang="sr-Cyrl"', html)
        self.assertIn('data-pismo="cyr"', html)
        self.assertNotIn("Brojevi", html)

    def test_a_review_is_shown_in_the_script_of_the_page(self):
        self.corpus.review = {"mat-brojevi-do-10": {
            "name": "Ana Anić", "role": "nastavnik matematike",
            "date": "2026-11-30", "note": "Objašnjenje je jasno.",
        }}
        records = topicpage.records(self.corpus, {})
        html = topicpage.page_html(records["mat-brojevi-do-10"], records,
                                   labels_for("cyr", self.corpus), "cyr", build._text_factory("cyr", self.corpus.lexicon))
        self.assertIn("Ана Анић", html)
        self.assertIn("наставник математике", html)
        self.assertIn("Објашњење је јасно.", html)
        self.assertNotIn("Ana", html)
        self.assertNotIn("nastavnik", html)

    def test_a_review_without_a_name_is_not_shown(self):
        self.corpus.review = {"mat-brojevi-do-10": {"name": "", "role": "nastavnik matematike", "date": "2026-11-30"}}
        records = topicpage.records(self.corpus, {})
        html = topicpage.page_html(records["mat-brojevi-do-10"], records, self.labels, "lat", LAT)
        self.assertNotIn("zg-note-ok", html)

    def test_an_alias_with_one_target_refreshes_to_it_without_noindex(self):
        html = topicpage.alias_html("mat-brojevi", ["mat-brojevi-do-10"], self.records, self.labels, "lat", LAT)
        self.assertIn('<meta http-equiv="refresh" content="0; url=../mat-brojevi-do-10/">', html)
        self.assertNotIn('name="robots"', html)
        self.assertIn('href="../mat-brojevi-do-10/"', html)

    def test_an_alias_with_two_targets_stays_out_of_the_index(self):
        html = topicpage.alias_html("mat-staro", ["mat-brojevi-do-10", "mat-sabiranje-do-10"], self.records, self.labels, "lat", LAT)
        self.assertNotIn("http-equiv=\"refresh\"", html)
        self.assertIn('<meta name="robots" content="noindex,follow">', html)
        self.assertIn('href="../mat-sabiranje-do-10/"', html)

    def test_the_hub_lists_every_topic(self):
        html = topicpage.hub_html(self.records, self.labels, "lat", LAT)
        for record in self.records.values():
            self.assertIn(f'href="{record["id"]}/"', html)
            self.assertIn(record["name"], html)
        self.assertIn("<title>Stranice tema — Znanjograf</title>", html)
        self.assertEqual(NO_PROSE_ATTRIBUTES.findall(html), [])

    def test_the_topic_jsonld_points_at_the_same_tree(self):
        payload = topicpage.jsonld_topic(self.corpus.topics["mat-brojevi-do-10"], "https://acailic.github.io/znanjograf", "cyr", "Странице тема")
        crumb = payload["@graph"][0]["itemListElement"]
        self.assertEqual(crumb[0]["item"], "https://acailic.github.io/znanjograf/cir/")
        self.assertEqual(crumb[1]["item"], "https://acailic.github.io/znanjograf/cir/tema/")
        self.assertEqual(crumb[2]["item"], "https://acailic.github.io/znanjograf/cir/tema/mat-brojevi-do-10/")
        self.assertEqual(payload["@graph"][1]["isPartOf"]["url"], "https://acailic.github.io/znanjograf/cir/")

    def test_fill_template_leaves_unknown_placeholders(self):
        self.assertEqual(topicpage.fill_template("a ${x} b ${y}", {"x": "1"}), "a 1 b ${y}")


class BuiltSiteTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        helpers.write_corpus(self.root, helpers.fixture_raw())
        self.site = self.root / "site-src"
        (self.site / "js").mkdir(parents=True)
        (self.site / "js" / "strings.js").write_text(self.strings_source(), encoding="utf-8")
        self.out = self.root / "_site"

    def strings_source(self):
        source = (paths.SITE_SRC / "js" / "strings.js").read_text(encoding="utf-8")
        keys = topicpage.TOPIC_KEYS + ("topic.hub.description", "topic.alias.description", "topic.meta.description", "topic.hub.title")
        lines = [f'  "{key}": "{build._string_values(source, (key,))[key]}",' for key in keys]
        return "export const strings = {\n" + "\n".join(lines) + "\n};\n"

    def build(self):
        return build.build_site(self.root, self.out, self.site)

    def test_every_topic_and_alias_gets_a_page_in_both_trees(self):
        self.build()
        for topic_id in helpers.fixture_corpus().topics:
            for tree in ("", "cir/"):
                self.assertTrue((self.out / tree / "tema" / topic_id / "index.html").is_file(), topic_id)
        for tree in ("", "cir/"):
            self.assertTrue((self.out / tree / "tema" / "index.html").is_file())
        self.assertTrue((self.out / "tema" / "mat-brojevi" / "index.html").is_file(), "the fixture alias")

    def test_the_head_is_filled_and_the_marker_is_gone(self):
        self.build()
        latin = (self.out / "tema" / "mat-brojevi-do-10" / "index.html").read_text(encoding="utf-8")
        self.assertIn('<link rel="canonical" href="https://acailic.github.io/znanjograf/tema/mat-brojevi-do-10/">', latin)
        self.assertIn('<link rel="alternate" hreflang="sr-Cyrl" href="https://acailic.github.io/znanjograf/cir/tema/mat-brojevi-do-10/">', latin)
        self.assertIn('"@type":"BreadcrumbList"', latin)
        self.assertNotIn("<!--zg:head-->", latin)
        cyrillic = (self.out / "cir" / "tema" / "mat-brojevi-do-10" / "index.html").read_text(encoding="utf-8")
        self.assertIn('<link rel="canonical" href="https://acailic.github.io/znanjograf/cir/tema/mat-brojevi-do-10/">', cyrillic)
        self.assertIn("Бројеви до 10", cyrillic)
        self.assertNotIn("<!--zg:head-->", cyrillic)

    def test_a_single_target_alias_canonicalises_to_its_target(self):
        self.build()
        latin = (self.out / "tema" / "mat-brojevi" / "index.html").read_text(encoding="utf-8")
        self.assertIn('<link rel="canonical" href="https://acailic.github.io/znanjograf/tema/mat-brojevi-do-10/">', latin)
        self.assertNotIn('rel="alternate"', latin)
        self.assertNotIn('name="robots"', latin)
        cyrillic = (self.out / "cir" / "tema" / "mat-brojevi" / "index.html").read_text(encoding="utf-8")
        self.assertIn('<link rel="canonical" href="https://acailic.github.io/znanjograf/cir/tema/mat-brojevi-do-10/">', cyrillic)
        self.assertNotIn('name="robots"', cyrillic)

    def test_an_alias_with_two_targets_leaves_canonical_and_alternates_out(self):
        raw = helpers.fixture_raw()
        raw.aliases["mat-staro"] = ["mat-brojevi-do-10", "mat-sabiranje-do-10"]
        helpers.write_corpus(self.root, raw)
        self.build()
        html = (self.out / "tema" / "mat-staro" / "index.html").read_text(encoding="utf-8")
        self.assertNotIn('rel="canonical"', html)
        self.assertNotIn("hreflang", html)
        self.assertNotIn('http-equiv="refresh"', html)
        self.assertIn('<meta name="robots" content="noindex,follow">', html)

    def test_a_name_with_an_ampersand_is_escaped_once_in_og_title(self):
        raw = helpers.fixture_raw()
        for topic in raw.topics[1]:
            if topic["id"] == "mat-brojevi-do-10":
                topic["name"] = "Brojevi & cifre"
        helpers.write_corpus(self.root, raw)
        self.build()
        html = (self.out / "tema" / "mat-brojevi-do-10" / "index.html").read_text(encoding="utf-8")
        self.assertIn('<meta property="og:title" content="Brojevi &amp; cifre — Znanjograf">', html)
        self.assertNotIn("&amp;amp;", html)

    def test_the_build_is_deterministic(self):
        self.build()
        self.assertEqual(build.check_site(self.root, self.out, self.site), [])


if __name__ == "__main__":
    unittest.main()