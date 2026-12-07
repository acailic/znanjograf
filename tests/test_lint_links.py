"""Lint L9: no tracked markdown file links a path that ``.gitignore`` keeps out of the repository.

A link that works only on the machine of whoever wrote it (a local plan, a scratch folder) 404s
for every other reader. The fixtures here build small repository trees in temporary directories
and call ``links.run_on_root`` directly; one test walks the whole gate through ``links.run``.
"""

import tempfile
import unittest
from pathlib import Path

from zg import __main__ as cli
from zg.corpus import Corpus
from zg.issues import Issues
from zg.lint import links
from tests import helpers

CODE = "L9-ignored-link"


def write(root: Path, rel: str, text: str) -> Path:
    path = root / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
    return path


def lint(root: Path) -> Issues:
    issues = Issues()
    links.run_on_root(root, issues)
    return issues


def only(issues: Issues, code: str = CODE) -> list:
    return [issue for issue in issues if issue.code == code]


class IgnoredLocationsTest(unittest.TestCase):
    def test_directory_entry_is_a_prefix_and_file_entry_is_exact(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            write(root, ".gitignore", "docs/superpowers/plans/\ndocs/superpowers/specs/stari.md\n")
            entries = links.ignored_locations(root)
            self.assertTrue(links.is_ignored("docs/superpowers/plans/2026-11-30-x.md", entries))
            self.assertTrue(links.is_ignored("docs/superpowers/specs/stari.md", entries))
            self.assertFalse(links.is_ignored("docs/superpowers/specs/drugi.md", entries))
            self.assertFalse(links.is_ignored("docs/format-podataka.md", entries))

    def test_entry_without_slash_matches_at_any_depth(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            write(root, ".gitignore", "_work/\n.DS_Store\n")
            entries = links.ignored_locations(root)
            self.assertTrue(links.is_ignored("_work/list.json", entries))
            self.assertTrue(links.is_ignored("docs/notes/_work/list.json", entries))
            self.assertTrue(links.is_ignored("negde/.DS_Store", entries))
            self.assertFalse(links.is_ignored("worker.md", entries))

    def test_comments_negations_and_globs_are_skipped(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            write(root, ".gitignore", "# build output\n*.log\n!keep.log\n_a?b/\nsite/**/tmp\n")
            self.assertEqual(links.ignored_locations(root), [])

    def test_missing_gitignore_ignores_nothing(self):
        with tempfile.TemporaryDirectory() as tmp:
            self.assertEqual(links.ignored_locations(Path(tmp)), [])


class IgnoredLinkTest(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.root = Path(self._tmp.name)
        write(self.root, ".gitignore", "docs/superpowers/plans/\n")

    def tearDown(self):
        self._tmp.cleanup()

    def test_link_into_an_ignored_directory_is_reported(self):
        write(self.root, "CHANGELOG.md", "Tekst.\n\n- [plan](docs/superpowers/plans/2026-11-30-x.md) (odeljak 7).\n")
        issues = only(lint(self.root))
        self.assertEqual(len(issues), 1)
        self.assertEqual((issues[0].path, issues[0].where), ("CHANGELOG.md", "red 3"))
        self.assertIn("docs/superpowers/plans/2026-11-30-x.md", issues[0].message)
        self.assertIn("gitignore", issues[0].message)

    def test_anchor_after_the_path_is_stripped_before_resolving(self):
        write(self.root, "CHANGELOG.md", "Vidi [plan](docs/superpowers/plans/x.md#odeljak-7).\n")
        self.assertEqual(len(only(lint(self.root))), 1)

    def test_links_to_tracked_files_pass(self):
        write(self.root, "docs/format-podataka.md", "Referenca šeme.\n")
        write(self.root, "CHANGELOG.md", "- [format](docs/format-podataka.md), [dnevnik](README.md), [gore](../README.md).\n")
        self.assertEqual(only(lint(self.root)), [])

    def test_urls_anchors_and_site_root_paths_are_not_repository_paths(self):
        text = "[sajt](https://primer.rs/plan.md), [pošta](mailto:a@b.rs), [deo](#odeljak-7), [koren](/_work/x.md).\n"
        write(self.root, "CHANGELOG.md", text)
        self.assertEqual(only(lint(self.root)), [])

    def test_relative_path_from_a_subdirectory_resolves_against_the_file(self):
        write(self.root, "docs/notes/ogranicenja.md", "Spisak čuva [plan](../superpowers/plans/x.md).\n")
        issues = only(lint(self.root))
        self.assertEqual([(i.path, i.where) for i in issues], [("docs/notes/ogranicenja.md", "red 1")])

    def test_markdown_inside_the_ignored_location_is_not_scanned(self):
        write(self.root, "docs/superpowers/plans/2026-11-30-x.md", "- [sam na sebe](2026-12-07-drugi.md).\n")
        self.assertEqual(only(lint(self.root)), [])

    def test_hidden_directories_are_not_scanned(self):
        write(self.root, ".superpowers/sdd/beleska.md", "- [plan](../../docs/superpowers/plans/x.md).\n")
        self.assertEqual(only(lint(self.root)), [])

    def test_exact_ignored_file_is_reported(self):
        write(self.root, ".gitignore", "docs/superpowers/specs/stari.md\n")
        write(self.root, "README.md", "Vidi [stari zapis](docs/superpowers/specs/stari.md).\n")
        issues = only(lint(self.root))
        self.assertEqual(len(issues), 1)
        self.assertIn("docs/superpowers/specs/stari.md", issues[0].message)

    def test_message_is_serbian_latin(self):
        write(self.root, "CHANGELOG.md", "[plan](docs/superpowers/plans/x.md)\n")
        for issue in only(lint(self.root)):
            self.assertNotRegex(issue.message, "[Ѐ-ӿ]", issue)
            self.assertEqual(issue.message.encode("ascii", "replace").decode().count("??"), 0)

    def test_same_target_on_two_lines_is_reported_twice(self):
        write(self.root, "CHANGELOG.md", "[prvi](docs/superpowers/plans/x.md)\n[drugi](docs/superpowers/plans/x.md)\n")
        self.assertEqual(len(only(lint(self.root))), 2)


class GateWiringTest(unittest.TestCase):
    def test_lint_gate_runs_the_links_rule(self):
        self.assertIn("zg.lint.links", cli.GATES["lint"])

    def test_run_walks_the_repository_the_gate_is_given(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = helpers.write_corpus(Path(tmp), helpers.fixture_raw())
            write(root, ".gitignore", "docs/superpowers/plans/\n")
            write(root, "CHANGELOG.md", "[plan](docs/superpowers/plans/x.md)\n")
            issues = Issues()
            links.run(Corpus.load("math", root=root), issues)
            self.assertEqual([i.code for i in issues], [CODE])
            self.assertEqual(issues[0].path, "CHANGELOG.md")


if __name__ == "__main__":
    unittest.main()
