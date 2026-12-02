import tempfile
import unittest
from pathlib import Path

from zg import corpus as corpus_module
from zg.checks import textbooks
from zg.issues import Issues
from tests import helpers


class TextbookChecksTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.raw = helpers.fixture_raw()

    def run_checks(self, mappings=None, publishers=None):
        if mappings is not None:
            self.raw.textbooks = {"rule": "pointer", "evidence": "Probni red.", "mappings": mappings}
        if publishers is not None:
            self.raw.publishers = publishers
        helpers.write_corpus(self.root, self.raw)
        corpus = corpus_module.Corpus.load("math", self.root)
        issues = Issues()
        textbooks.run(corpus, issues)
        return issues

    def row(self, **changes):
        row = {
            "topic": "mat-brojevi-do-10",
            "publisher": "klett",
            "grade": 1,
            "chapter": "Brojevi do 10",
            "source": {"kind": "book", "pointer": "str. 12", "retrieved": "2026-12-02"},
        }
        row.update(changes)
        return row

    def codes(self, issues):
        return {issue.code for issue in issues}

    def test_an_empty_mapping_list_is_valid(self):
        self.assertEqual(list(self.run_checks()), [])

    def test_missing_files_are_valid(self):
        self.raw.publishers = None
        self.raw.textbooks = None
        self.assertEqual(list(self.run_checks()), [])

    def test_a_row_with_a_source_pointer_is_valid(self):
        self.assertEqual(list(self.run_checks([self.row()])), [])

    def test_an_unknown_publisher_is_rejected(self):
        self.assertIn("V12-publisher-unknown", self.codes(self.run_checks([self.row(publisher="nepoznati")])))

    def test_a_mapping_must_name_an_existing_topic(self):
        self.assertIn("V12-topic-missing", self.codes(self.run_checks([self.row(topic="mat-nema-je")])))

    def test_the_row_grade_must_match_the_topic(self):
        self.assertIn("V12-grade-mismatch", self.codes(self.run_checks([self.row(grade=2)])))

    def test_a_row_without_a_pointer_is_rejected(self):
        source = {"kind": "book", "pointer": "  ", "retrieved": "2026-12-02"}
        self.assertIn("V12-source-pointer", self.codes(self.run_checks([self.row(source=source)])))
        source = {"kind": "book", "retrieved": "2026-12-02"}
        self.assertIn("V12-source-pointer", self.codes(self.run_checks([self.row(source=source)])))

    def test_the_retrieval_date_must_be_a_real_date(self):
        source = {"kind": "toc", "pointer": "sadržaj", "retrieved": "2026-02-30"}
        self.assertIn("V12-source-pointer", self.codes(self.run_checks([self.row(source=source)])))

    def test_the_chapter_is_a_short_factual_title(self):
        self.assertIn("V12-chapter-shape", self.codes(self.run_checks([self.row(chapter="x" * 81)])))
        self.assertIn("V12-chapter-shape", self.codes(self.run_checks([self.row(chapter="Cena $x$")])))

    def test_the_same_row_twice_is_rejected(self):
        self.assertIn("V12-duplicate", self.codes(self.run_checks([self.row(), self.row()])))

    def test_publisher_ids_are_slugs_and_unique(self):
        publishers = {"publishers": [
            {"id": "klett", "name": "Klett"},
            {"id": "Klett", "name": "Klett opet"},
        ]}
        self.assertIn("V12-publishers-shape", self.codes(self.run_checks([], publishers=publishers)))
        publishers = {"publishers": [{"id": "klett", "name": "Klett"}, {"id": "klett", "name": "Klett"}]}
        self.assertIn("V12-publishers-shape", self.codes(self.run_checks([], publishers=publishers)))

    def test_a_malformed_file_is_a_load_error(self):
        helpers.write_corpus(self.root, self.raw)
        (self.root / "data" / "textbooks" / "publishers.json").write_text("{nije json", encoding="utf-8")
        corpus = corpus_module.Corpus.load("math", self.root)
        self.assertTrue(any("publishers.json" in path for path, _ in corpus.load_errors))


if __name__ == "__main__":
    unittest.main()