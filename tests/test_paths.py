import json
import tempfile
import unittest
from pathlib import Path
from urllib.parse import urlparse

from zg import paths


class SiteOriginTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)

    def write(self, text):
        (self.root / "site.json").write_text(text, encoding="utf-8")

    def test_the_site_lives_on_its_own_domain(self):
        self.assertEqual(paths.SITE_ORIGIN, "https://znanjograf.com")

    def test_the_cname_names_the_same_domain_the_origin_does(self):
        cname = (paths.SITE_SRC / "CNAME").read_text(encoding="utf-8").strip()
        self.assertEqual(urlparse(paths.SITE_ORIGIN).hostname, cname)

    def test_default(self):
        self.assertEqual(paths.site_origin(self.root), paths.SITE_ORIGIN)

    def test_override(self):
        self.write(json.dumps({"origin": "https://example.org"}))
        self.assertEqual(paths.site_origin(self.root), "https://example.org")

    def test_trailing_slash_stripped(self):
        self.write(json.dumps({"origin": "https://example.org/"}))
        self.assertEqual(paths.site_origin(self.root), "https://example.org")

    def test_malformed_file_falls_back(self):
        self.write("{nije json")
        self.assertEqual(paths.site_origin(self.root), paths.SITE_ORIGIN)

    def test_wrong_shape_falls_back(self):
        self.write(json.dumps({"origin": 3}))
        self.assertEqual(paths.site_origin(self.root), paths.SITE_ORIGIN)


if __name__ == "__main__":
    unittest.main()