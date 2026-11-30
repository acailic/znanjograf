"""Adding a teacher review records a current topic and a real review date."""

import contextlib
import io
import json
import tempfile
import unittest
from pathlib import Path

from zg import __main__ as cli
from zg import jsonio, review
from zg.checks import schema
from zg.corpus import Corpus
from zg.issues import Issues
from tests import helpers


TOPIC = "mat-brojevi-do-10"
OLD_TOPIC = "mat-brojevi"


class AddReviewTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = helpers.write_corpus(Path(self.tmp.name), helpers.fixture_raw())
        self.corpus = Corpus.load(root=self.root)
        self.path = self.root / "data" / "review" / "teachers.json"

    def add(self, **changes):
        fields = {
            "topic_id": TOPIC,
            "name": "Ana",
            "role": "nastavnica",
            "date": "2026-02-28",
        }
        fields.update(changes)
        return review.add_review(self.corpus, self.path, **fields)

    def test_adds_record_and_omits_note_when_none_was_given(self):
        self.add()

        self.assertEqual(jsonio.load(self.path), {
            TOPIC: {"date": "2026-02-28", "name": "Ana", "role": "nastavnica"},
        })
        saved = self.path.read_text(encoding="utf-8")
        self.assertLess(saved.index('"date"'), saved.index('"name"'))
        self.assertNotIn('"note"', saved)

    def test_adds_note_only_when_given(self):
        self.add(note="Pregledano na času.")
        self.assertEqual(jsonio.load(self.path)[TOPIC]["note"], "Pregledano na času.")

    def test_unknown_topic_names_the_id(self):
        with self.assertRaisesRegex(ValueError, "mat-nepostojeca"):
            self.add(topic_id="mat-nepostojeca")
        self.assertFalse(self.path.exists())

    def test_alias_is_refused_and_error_names_the_current_id(self):
        with self.assertRaisesRegex(ValueError, "mat-brojevi-do-10"):
            self.add(topic_id=OLD_TOPIC)
        self.assertFalse(self.path.exists())

    def test_name_and_role_must_not_be_empty(self):
        for field in ("name", "role"):
            with self.subTest(field=field), self.assertRaises(ValueError):
                self.add(**{field: " \t "})
        self.assertFalse(self.path.exists())

    def test_date_must_be_a_real_iso_date(self):
        for value in ("2026-02-30", "2026-2-3"):
            with self.subTest(value=value), self.assertRaises(ValueError):
                self.add(date=value)
        self.assertFalse(self.path.exists())

    def test_existing_record_requires_replace(self):
        self.add()
        with self.assertRaises(ValueError):
            self.add(name="Mila")
        self.assertEqual(jsonio.load(self.path)[TOPIC]["name"], "Ana")

        self.add(name="Mila", replace=True)
        self.assertEqual(jsonio.load(self.path)[TOPIC]["name"], "Mila")

    def test_successful_record_passes_review_schema(self):
        self.add(note="Pregledano na času.")
        corpus = Corpus.load(root=self.root)
        issues = Issues()
        schema.run(corpus, issues)
        self.assertEqual([issue for issue in issues if issue.path == "data/review/teachers.json"], [])

    def test_cli_add_prints_the_topic_id(self):
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            code = cli.main([
                "--root", str(self.root), "review", "add",
                "--topic", TOPIC,
                "--name", "Ana",
                "--role", "nastavnica",
                "--date", "2026-02-28",
            ])

        self.assertEqual(code, 0)
        self.assertEqual(output.getvalue(), f"upisano: {TOPIC}\n")
        self.assertEqual(json.loads(self.path.read_text(encoding="utf-8"))[TOPIC]["name"], "Ana")

    def test_cli_reports_a_refused_alias(self):
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            code = cli.main([
                "--root", str(self.root), "review", "add",
                "--topic", OLD_TOPIC,
                "--name", "Ana",
                "--role", "nastavnica",
                "--date", "2026-02-28",
            ])

        self.assertEqual(code, 1)
        self.assertIn("mat-brojevi-do-10", output.getvalue())

    def test_cli_replace_flag_overwrites_only_when_requested(self):
        def invoke(name, replace=False):
            output = io.StringIO()
            arguments = [
                "--root", str(self.root), "review", "add",
                "--topic", TOPIC,
                "--name", name,
                "--role", "nastavnica",
                "--date", "2026-02-28",
            ]
            if replace:
                arguments.append("--replace")
            with contextlib.redirect_stdout(output):
                code = cli.main(arguments)
            return code, output.getvalue()

        self.assertEqual(invoke("Ana")[0], 0)
        refused, message = invoke("Mila")
        self.assertEqual(refused, 1)
        self.assertIn("--replace", message)

        replaced, output = invoke("Mila", replace=True)
        self.assertEqual(replaced, 0, output)
        self.assertEqual(jsonio.load(self.path)[TOPIC]["name"], "Mila")
