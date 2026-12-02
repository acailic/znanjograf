import tempfile
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

from zg import build, meta, paths
from tests import helpers

ORIGIN = paths.SITE_ORIGIN
SITEMAP_NS = "http://www.sitemaps.org/schemas/sitemap/0.9"
XHTML_NS = "http://www.w3.org/1999/xhtml"


class SitemapUrlsTest(unittest.TestCase):
    def test_every_page_in_both_trees_once(self):
        pages = meta.sitemap_urls(helpers.fixture_corpus(), ORIGIN)
        wanted = [page["path"] for page in pages]
        self.assertEqual(len(wanted), 11 + 1 + 8, "eleven shells, the hub and eight fixture topics")
        self.assertIn("", wanted)
        self.assertIn("tema/", wanted)
        self.assertIn("tema/mat-brojevi-do-10/", wanted)
        self.assertNotIn("tema/mat-brojevi/", wanted, "an alias is not indexed")

    def test_robots_points_at_the_sitemap(self):
        self.assertIn(f"Sitemap: {ORIGIN}/sitemap.xml", meta.robots_txt(ORIGIN))
        self.assertIn("Allow: /", meta.robots_txt(ORIGIN))


class BuiltSitemapTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        helpers.write_corpus(self.root, helpers.fixture_raw())
        self.out = self.root / "_site"
        build.build_site(self.root, self.out, paths.SITE_SRC)

    def resolve(self, url):
        relative = url[len(ORIGIN):].lstrip("/")
        if relative == "" or relative.endswith("/"):
            relative += "index.html"
        return self.out / relative

    def test_every_loc_and_alternate_resolves_to_a_built_file(self):
        tree = ET.parse(self.out / "sitemap.xml")
        urls = list(tree.iter(f"{{{SITEMAP_NS}}}url"))
        self.assertEqual(len(urls), 2 * (11 + 1 + 8), "each indexed page in both trees")
        for url in urls:
            loc = url.find(f"{{{SITEMAP_NS}}}loc").text
            self.assertTrue(self.resolve(loc).is_file(), loc)
            alternates = {link.get("hreflang"): link.get("href") for link in url.findall(f"{{{XHTML_NS}}}link")}
            self.assertEqual(set(alternates), {"sr-Latn", "sr-Cyrl", "x-default"})
            for href in alternates.values():
                self.assertTrue(self.resolve(href).is_file(), href)
            self.assertIn("/cir/", alternates["sr-Cyrl"])
            self.assertNotIn("/cir/", alternates["sr-Latn"])
            self.assertIn("/cir/", alternates["x-default"], "the default fallback is Cyrillic")

    def test_aliases_stay_out_of_the_sitemap(self):
        text = (self.out / "sitemap.xml").read_text(encoding="utf-8")
        self.assertNotIn(f"{ORIGIN}/tema/mat-brojevi/", text)
        self.assertNotIn(f"{ORIGIN}/cir/tema/mat-brojevi/", text)

    def test_robots_is_written_next_to_the_sitemap(self):
        robots = (self.out / "robots.txt").read_text(encoding="utf-8")
        self.assertIn(f"Sitemap: {ORIGIN}/sitemap.xml", robots)

    def test_two_builds_are_byte_identical(self):
        self.assertEqual(build.check_site(self.root, self.out, paths.SITE_SRC), [])

    def test_the_share_card_reaches_both_trees_byte_for_byte(self):
        source = (paths.SITE_SRC / "assets" / "og-card.jpg").read_bytes()
        for tree in ("", "cir/"):
            self.assertEqual((self.out / tree / "assets" / "og-card.jpg").read_bytes(), source, tree)


if __name__ == "__main__":
    unittest.main()