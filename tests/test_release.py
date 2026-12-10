import copy
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest import mock

from zg import build, release
from zg.corpus import Corpus
from tests import helpers

TOP = "znanjograf-podaci-v2026.11.28/"


class VersionTest(unittest.TestCase):
    def test_bad_versions(self):
        for bad in ("2026.11.28", "v2026.1.28", "v2026.02.30", "v2026.11.28-rc", "v2026.13.01"):
            with self.assertRaises(ValueError):
                release.check_version(bad)

    def test_good_versions(self):
        release.check_version("v2026.11.28")
        release.check_version("v2026.11.28.1")


class PackageTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name) / "repo"
        helpers.write_corpus(self.root, helpers.fixture_raw())
        (self.root / "LICENSE-DATA").write_text("CC BY 4.0\n", encoding="utf-8")
        self.site = Path(self.tmp.name) / "_site"
        build.build_site(self.root, self.site, Path(self.tmp.name) / "no-site")
        self.out = Path(self.tmp.name) / "_release"
        self.corpus = Corpus.load("math", self.root)

    def names(self, path=None):
        return zipfile.ZipFile(path or release.package(self.root, self.site, "v2026.11.28", self.out, force=True)).namelist()

    def test_layout(self):
        names = self.names()
        self.assertTrue(all(name.startswith(TOP) for name in names), names)
        self.assertIn(TOP + "PODACI.md", names)
        self.assertIn(TOP + "LICENSE-DATA", names)
        self.assertIn(TOP + "izvor/data/math/g1/topics.json", names)
        self.assertIn(TOP + "lat/podaci/index.lat.json", names)
        self.assertIn(TOP + "cir/podaci/index.cyr.json", names)
        self.assertEqual(names, sorted(names))

    def test_citation_rides_along_when_present(self):
        (self.root / "CITATION.cff").write_text("cff-version: 1.2.0\n", encoding="utf-8")
        self.assertIn(TOP + "CITATION.cff", self.names())

    def test_junk_is_not_packaged(self):
        (self.root / "data" / ".DS_Store").write_bytes(b"x")
        (self.root / "data" / "__pycache__").mkdir()
        (self.root / "data" / "__pycache__" / "x.json").write_text("[]", encoding="utf-8")
        names = self.names()
        self.assertFalse(any(name.endswith(".DS_Store") for name in names))
        self.assertFalse(any("__pycache__" in name for name in names))

    def test_deterministic(self):
        first = release.package(self.root, self.site, "v2026.11.28", self.out).read_bytes()
        second = release.package(self.root, self.site, "v2026.11.28", self.out, force=True).read_bytes()
        self.assertEqual(first, second)

    def test_an_existing_zip_is_refused_without_force(self):
        release.package(self.root, self.site, "v2026.11.28", self.out)
        with self.assertRaises(FileExistsError):
            release.package(self.root, self.site, "v2026.11.28", self.out)

    def test_the_package_leaves_no_partial_file(self):
        path = release.package(self.root, self.site, "v2026.11.28", self.out)
        self.assertEqual(list(path.parent.glob("*.tmp")), [])

    def test_a_failed_write_leaves_neither_zip_nor_partial(self):
        with mock.patch.object(release, "entries", side_effect=OSError("disk pun")):
            with self.assertRaises(OSError):
                release.package(self.root, self.site, "v2026.11.28", self.out)
        self.assertEqual(list(self.out.glob("*")), [])

    def test_bad_version_is_refused_before_writing(self):
        with self.assertRaises(ValueError):
            release.package(self.root, self.site, "v2026.02.30", self.out)
        self.assertFalse(any(self.out.glob("*.zip")) if self.out.exists() else False)

    def test_readme_counts_come_from_the_data(self):
        text = release.data_readme(self.corpus, "v2026.11.28")
        self.assertIn("v2026.11.28", text)
        self.assertIn("| Ukupno | 11 | 8 | 8 |", text)
        self.assertIn("CC BY 4.0", text)
        self.assertIn("Znanjograf, v2026.11.28, https://github.com/acailic/znanjograf", text)
        self.assertIn("AI agenti", text)
        self.assertIn("Kapije", text)  # the gate column of the status table

    def test_readme_names_the_mapped_exam_tests(self):
        # The package carries data/math/exam-tasks/, so its README says how many exam tests are mapped.
        line = "Ispitni zadaci: 3 godine, 60 zadataka mapirano"
        with mock.patch.object(release.report, "exam_tasks_line", return_value=line):
            text = release.data_readme(self.corpus, "v2026.11.28")
        self.assertIn(line, text)
        self.assertIn("exam-tasks", text)
        self.assertIn("bez teksta zadatka", text)
        with mock.patch.object(release.report, "exam_tasks_line", return_value=""):
            text = release.data_readme(self.corpus, "v2026.11.28")
        self.assertNotIn("Ispitni zadaci", text)
        self.assertNotIn("exam-tasks", text)

    def test_readme_says_parallel_forms_do_not_weigh(self):
        # The package carries the parallel forms too, so its README says they stay out of the site's counts.
        line = "Ispitni zadaci: 3 godine, 60 zadataka mapirano"
        raw = helpers.fixture_raw()
        raw.exam_tasks["zavrsni-2025"] = dict(copy.deepcopy(raw.exam_tasks["zavrsni-2026"]), year=2025, test="redovni-2")
        with mock.patch.object(release.report, "exam_tasks_line", return_value=line):
            with_forms = release.exam_paragraph(Corpus.from_raw("math", raw))
            without_forms = release.exam_paragraph(self.corpus)
        self.assertIn(line, with_forms[0])
        self.assertTrue(any("paraleln" in sentence for sentence in with_forms))
        self.assertFalse(any("paraleln" in sentence for sentence in without_forms))


if __name__ == "__main__":
    unittest.main()