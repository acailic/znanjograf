import copy
import json
import tempfile
import unittest
from pathlib import Path

from zg import ledger, report
from zg.corpus import Corpus
from tests import helpers

NEVER = {"verified": 0, "stale": [], "never_run": True}


def grade_questions(corpus, grade):
    return [q["id"] for q in corpus.question_list if corpus.topics[q["topic"]]["grade"] == grade]


def grade_edges(corpus, grade):
    return [ledger.edge_id(e) for e in corpus.edge_list if corpus.topics[e["topic"]]["grade"] == grade]


class StatsTest(unittest.TestCase):
    def setUp(self):
        self.corpus = helpers.fixture_corpus()

    def test_fixture_counts(self):
        self.assertEqual(
            report.stats(self.corpus),
            {
                "topics": 8,
                "edges": 8,
                "hard": 6,
                "soft": 2,
                "questions": 32,
                "outcomes": 11,
                "by_grade": {
                    "1": {"topics": 4, "edges": 2, "hard": 2, "soft": 0, "questions": 16, "outcomes": 5},
                    "2": {"topics": 4, "edges": 6, "hard": 4, "soft": 2, "questions": 16, "outcomes": 6},
                },
            },
        )

    def test_counts_follow_the_records(self):
        raw = helpers.fixture_raw()
        raw.edges[2].pop(0)  # a hard edge of grade 2
        raw.questions[1].pop(0)
        stats = report.stats(Corpus.from_raw("math", raw))
        self.assertEqual((stats["edges"], stats["hard"], stats["soft"]), (7, 5, 2))
        self.assertEqual(stats["by_grade"]["2"]["edges"], 5)
        self.assertEqual((stats["by_grade"]["2"]["hard"], stats["by_grade"]["2"]["soft"]), (3, 2))
        self.assertEqual((stats["questions"], stats["by_grade"]["1"]["questions"]), (31, 15))

    def test_outcomes_are_counted_per_grade_of_their_edition(self):
        raw = helpers.fixture_raw()
        raw.editions["g2-2027"] = {
            "edition": "g2-2027", "grade": 2, "applies_from": "2027/28",
            "outcomes": [{"id": "g2-2027-001", "text": "novi ishod", "page": 3}],
        }
        stats = report.stats(Corpus.from_raw("math", raw))
        self.assertEqual(stats["outcomes"], 12)
        self.assertEqual(stats["by_grade"]["2"]["outcomes"], 7)
        self.assertEqual(stats["by_grade"]["1"]["outcomes"], 5)

    def test_stats_change_nothing(self):
        before = copy.deepcopy((self.corpus.topic_list, self.corpus.edge_list, self.corpus.question_list))
        report.stats(self.corpus)
        self.assertEqual((self.corpus.topic_list, self.corpus.edge_list, self.corpus.question_list), before)


class StatusTest(unittest.TestCase):
    def setUp(self):
        self.corpus = helpers.fixture_corpus()
        self.first, self.second = (grade_questions(self.corpus, grade) for grade in (1, 2))
        self.edges = ledger.gate_records(self.corpus, "edges")
        self.edges1, self.edges2 = (grade_edges(self.corpus, grade) for grade in (1, 2))

    def test_nothing_was_ever_marked(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            status = report.status(self.corpus, path)
            self.assertFalse(path.exists())
        self.assertEqual(set(status), {"grades"})
        self.assertEqual(list(status["grades"]), ["1", "2"])
        for grade, counts in (("1", (4, 2, 16)), ("2", (4, 6, 16))):
            row = status["grades"][grade]
            self.assertEqual((row["topics"], row["edges"], row["questions"]), counts)
            self.assertEqual(list(row["gates"]), list(ledger.GATES))
            for gate in ledger.GATES:
                self.assertEqual(row["gates"][gate], NEVER, gate)

    def test_status_counts_what_is_verified_and_what_is_stale(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            ledger.mark("verify", self.first + self.second[:1], self.corpus.questions, path)
            self.corpus.questions[self.first[0]]["prompt"] += " Odgovori!"
            grades = report.status(self.corpus, path)["grades"]
            self.assertEqual(grades["1"]["gates"]["verify"], {"verified": 15, "stale": [self.first[0]], "exceptions": 0})
            self.assertEqual(grades["2"]["gates"]["verify"], {"verified": 1, "stale": self.second[1:], "exceptions": 0})
            self.assertEqual(grades["1"]["gates"]["cueing"], NEVER)  # that gate never ran at all

            ledger.mark("cueing", self.second[:1], self.corpus.questions, path)
            grades = report.status(self.corpus, path)["grades"]
            # the gate ran, but never on this grade: every question here is unverified
            self.assertEqual(grades["1"]["gates"]["cueing"], {"verified": 0, "stale": self.first, "exceptions": 0})
            self.assertEqual(grades["1"]["gates"]["blind-solve"], NEVER)

    def test_status_splits_the_edges_gate_by_grade(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            ledger.mark("edges", self.edges1, self.edges, path)
            grades = report.status(self.corpus, path)["grades"]
            self.assertEqual(grades["1"]["gates"]["edges"], {"verified": 2, "stale": [], "exceptions": 0})
            self.assertEqual(grades["2"]["gates"]["edges"], {"verified": 0, "stale": self.edges2, "exceptions": 0})
            self.assertEqual(grades["1"]["gates"]["verify"], NEVER)

            ledger.mark("verify", self.first, self.corpus.questions, path)
            self.corpus.edge_list[0]["reason"] = "Izmenjen razlog."
            self.corpus.questions[self.first[3]]["answer"] = "0"
            grades = report.status(self.corpus, path)["grades"]
            self.assertEqual(grades["1"]["gates"]["edges"], {"verified": 1, "stale": [self.edges1[0]], "exceptions": 0})
            self.assertEqual(grades["1"]["gates"]["verify"], {"verified": 15, "stale": [self.first[3]], "exceptions": 0})

    def test_status_counts_the_exceptions_per_grade_and_unstales_the_current_ones(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            ledger.mark("classify", self.first + self.second[:1], self.corpus.questions, path)
            self.corpus.questions[self.first[0]]["prompt"] += " Odgovori!"
            ledger.except_records("classify", {self.first[0]: "Etiketa stoji uz zapisan razlog."}, self.corpus.questions, path)
            grades = report.status(self.corpus, path)["grades"]
            # the exception holds the edited question out of the stale list, and is counted where it belongs
            self.assertEqual(grades["1"]["gates"]["classify"], {"verified": 16, "stale": [], "exceptions": 1})
            self.assertEqual(grades["2"]["gates"]["classify"], {"verified": 1, "stale": self.second[1:], "exceptions": 0})

    def test_status_reads_the_ledger_and_never_writes_it(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            ledger.mark("verify", self.first, self.corpus.questions, path)
            before = path.read_bytes()
            report.status(self.corpus, path)
            report.dumps_status(self.corpus, path)
            self.assertEqual(path.read_bytes(), before)

    def test_without_a_path_the_ledger_is_the_one_in_the_corpus_root(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = helpers.write_corpus(Path(tmp), helpers.fixture_raw())
            loaded = Corpus.load("math", root=root)
            self.assertEqual(report.status(loaded)["grades"]["1"]["gates"]["verify"], NEVER)
            ledger.mark("verify", grade_questions(loaded, 1), loaded.questions, root / "data" / "ledger.json")
            self.assertEqual(report.status(loaded)["grades"]["1"]["gates"]["verify"], {"verified": 16, "stale": [], "exceptions": 0})
            # the gate ran, but nothing of grade 2 was marked
            second = json.loads(report.dumps_status(loaded))["grades"]["2"]["gates"]["verify"]
            self.assertEqual(second, {"verified": 0, "stale": grade_questions(loaded, 2), "exceptions": 0})


class ReadmeTest(unittest.TestCase):
    def setUp(self):
        self.corpus = helpers.fixture_corpus()
        self.block = report.readme_block(self.corpus)

    def test_block_is_a_table_with_a_row_per_grade_and_a_total_row(self):
        lines = self.block.split("\n")
        self.assertEqual(lines[0], "| Razred | Ishodi programa | Teme | Grane | Čvrste | Meke | Zadaci |")
        self.assertEqual(lines[1], "|---|---|---|---|---|---|---|")
        self.assertEqual(lines[2:], [
            "| 1. razred | 5 | 4 | 2 | 2 | 0 | 16 |",
            "| 2. razred | 6 | 4 | 6 | 4 | 2 | 16 |",
            "| Ukupno | 11 | 8 | 8 | 6 | 2 | 32 |",
        ])

    def test_block_follows_the_records(self):
        raw = helpers.fixture_raw()
        raw.questions[1].pop(0)
        self.assertIn("| 1. razred | 5 | 4 | 2 | 2 | 0 | 15 |", report.readme_block(Corpus.from_raw("math", raw)))
        self.assertIn("| Ukupno | 11 | 8 | 8 | 6 | 2 | 31 |", report.readme_block(Corpus.from_raw("math", raw)))
        del raw.editions["g2-2026"]
        self.assertIn("| 2. razred | 0 | 4 | 6 | 4 | 2 | 16 |", report.readme_block(Corpus.from_raw("math", raw)))

    def test_block_round_trips_through_check_readme(self):
        start, end = report.START, report.END
        for text in (
            f"# Znanjograf\n\n{start}\n{self.block}\n{end}\n\nOstalo teksta.",
            f"{start}\n{self.block}\n{end}",
            f"{start}\r\n{self.block}\r\n{end}\r\n",
        ):
            self.assertTrue(report.check_readme(text, self.corpus), text)

    def test_edited_number_fails(self):
        start, end = report.START, report.END
        edited = self.block.replace("| Ukupno | 11 | 8 | 8 | 6 | 2 | 32 |", "| Ukupno | 11 | 8 | 8 | 6 | 2 | 33 |")
        self.assertNotEqual(edited, self.block)
        self.assertFalse(report.check_readme(f"{start}\n{edited}\n{end}", self.corpus))
        one_row = self.block.replace("| 2. razred | 6 | 4 | 6 | 4 | 2 | 16 |", "| 2. razred | 6 | 4 | 5 | 4 | 2 | 16 |")
        self.assertFalse(report.check_readme(f"{start}\n{one_row}\n{end}", self.corpus))

    def test_missing_markers_fail(self):
        start, end = report.START, report.END
        for text in (self.block, f"{start}\n{self.block}\n", f"{self.block}\n{end}", f"{end}\n{self.block}\n{start}", ""):
            self.assertFalse(report.check_readme(text, self.corpus), text)


class BlocksTest(unittest.TestCase):
    def setUp(self):
        self.corpus = helpers.fixture_corpus()

    def test_content_sentence_on_fixture(self):
        self.assertEqual(report.content_sentence(self.corpus),
                         "U podacima: 8 tema, 8 grana i 32 zadatka; teme su upisane za sve razrede.")

    def test_content_sentence_names_grades_without_questions(self):
        raw = helpers.fixture_raw()
        raw.questions[2] = []
        sentence = report.content_sentence(Corpus.from_raw("math", raw))
        self.assertIn("U podacima: 8 tema, 8 grana i 16 zadataka", sentence)
        self.assertTrue(sentence.endswith("; zadataka još nema za 2. razred."), sentence)

    def test_fill_replaces_every_known_block(self):
        text = "a\n<!-- zg:content -->\nstaro\n<!-- /zg:content -->\nb\n<!-- zg:content -->\n\n<!-- /zg:content -->\n"
        filled = report.fill_blocks(text, self.corpus)
        self.assertEqual(filled.count(report.content_sentence(self.corpus)), 2)
        self.assertEqual(report.stale_blocks(filled, self.corpus), [])

    def test_unknown_block_fails(self):
        with self.assertRaisesRegex(ValueError, "zg:stat"):
            report.fill_blocks("<!-- zg:stat -->\nx\n<!-- /zg:stat -->\n", self.corpus)
        self.assertEqual(report.stale_blocks("<!-- zg:stat -->\nx\n<!-- /zg:stat -->\n", self.corpus), ["?stat"])

    def test_unclosed_marker_fails(self):
        with self.assertRaisesRegex(ValueError, "zatvara"):
            report.fill_blocks("<!-- zg:content -->\nx\n", self.corpus)

    def test_crlf_kept(self):
        text = "<!-- zg:content -->\r\nx\r\n<!-- /zg:content -->\r\n"
        self.assertIn("\r\n", report.fill_blocks(text, self.corpus))

    def test_text_without_markers_unchanged(self):
        self.assertEqual(report.fill_blocks("nema oznaka\n", self.corpus), "nema oznaka\n")

    def test_doc_files_are_the_readme_and_docs_with_markers(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "README.md").write_text("x\n", encoding="utf-8")
            docs = root / "docs"
            docs.mkdir()
            (docs / "a.md").write_text("nema oznaka\n", encoding="utf-8")
            (docs / "b.md").write_text("prije\n<!-- zg:content -->\nstaro\n<!-- /zg:content -->\n", encoding="utf-8")
            self.assertEqual(report.doc_files(root), [root / "README.md", root / "docs" / "b.md"])


class DumpsTest(unittest.TestCase):
    def test_dumps_are_the_json_text_of_stats_and_status(self):
        corpus = helpers.fixture_corpus()
        self.assertEqual(report.dumps_stats(corpus), json.dumps(report.stats(corpus), ensure_ascii=False, indent=2))
        self.assertEqual(json.loads(report.dumps_stats(corpus)), report.stats(corpus))
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            ledger.mark("verify", grade_questions(corpus, 1)[:2], corpus.questions, path)
            text = report.dumps_status(corpus, path)
            self.assertEqual(text, json.dumps(report.status(corpus, path), ensure_ascii=False, indent=2))
            self.assertEqual(
                json.loads(text)["grades"]["1"]["gates"]["verify"],
                {"verified": 2, "stale": grade_questions(corpus, 1)[2:], "exceptions": 0},
            )


class ExamTasksLineTest(unittest.TestCase):
    """The „Ispitni zadaci“ line of ``zg report``: years and mapped tasks, from the tool."""

    def test_the_line_counts_years_and_tasks(self):
        corpus = helpers.fixture_corpus()
        self.assertEqual(report.exam_tasks_line(corpus), "Ispitni zadaci: 1 godina, 2 zadatka mapirano")
        raw = helpers.fixture_raw()
        raw.exam_tasks["zavrsni-2025"] = dict(copy.deepcopy(raw.exam_tasks["zavrsni-2026"]), year=2025)
        raw.exam_tasks["zavrsni-2024"] = dict(copy.deepcopy(raw.exam_tasks["zavrsni-2026"]), year=2024)
        self.assertEqual(
            report.exam_tasks_line(Corpus.from_raw("math", raw)),
            "Ispitni zadaci: 3 godine, 6 zadataka mapirano",
        )

    def test_without_exam_tasks_the_line_is_empty(self):
        raw = helpers.fixture_raw()
        raw.exam_tasks = {}
        self.assertEqual(report.exam_tasks_line(Corpus.from_raw("math", raw)), "")

    def test_a_parallel_form_counts_as_its_year_and_apart_from_the_regular_tasks(self):
        # A second form of the same year's test is mapped, but only the regular test is weighed on the site.
        raw = helpers.fixture_raw()
        raw.exam_tasks["zavrsni-2025"] = dict(copy.deepcopy(raw.exam_tasks["zavrsni-2026"]), year=2025)
        raw.exam_tasks["zavrsni-2025-2"] = dict(copy.deepcopy(raw.exam_tasks["zavrsni-2026"]), year=2025, test="redovni-2")
        self.assertEqual(
            report.exam_tasks_line(Corpus.from_raw("math", raw)),
            "Ispitni zadaci: 2 godine, 4 zadatka mapirano, uz 2 zadatka paralelnih formi 2025",
        )

    def test_parallel_forms_of_several_years_are_named_by_their_span(self):
        raw = helpers.fixture_raw()
        for year in (2013, 2011, 2012):
            raw.exam_tasks[f"zavrsni-{year}"] = dict(copy.deepcopy(raw.exam_tasks["zavrsni-2026"]), year=year)
            raw.exam_tasks[f"zavrsni-{year}-2"] = dict(copy.deepcopy(raw.exam_tasks["zavrsni-2026"]), year=year, test="redovni-2")
        self.assertEqual(
            report.exam_tasks_line(Corpus.from_raw("math", raw)),
            "Ispitni zadaci: 4 godine, 8 zadataka mapirano, uz 6 zadataka paralelnih formi 2011–2013",
        )

    def test_a_year_mapped_only_by_a_parallel_form_counts_as_a_year_without_a_weighed_task(self):
        # The year is named, but its tasks sit in the clause about forms: nothing of it is weighed.
        raw = helpers.fixture_raw()
        raw.exam_tasks["zavrsni-2025-2"] = dict(copy.deepcopy(raw.exam_tasks["zavrsni-2026"]), year=2025, test="redovni-2")
        self.assertEqual(
            report.exam_tasks_line(Corpus.from_raw("math", raw)),
            "Ispitni zadaci: 2 godine, 2 zadatka mapirano, uz 2 zadatka paralelnih formi 2025",
        )


class YearSpanTest(unittest.TestCase):
    """``_year_span`` names the years parallel forms came from: one year alone, several by their span."""

    def test_no_year_gives_no_span(self):
        self.assertEqual(report._year_span([]), "")

    def test_one_year_stands_alone_even_when_repeated(self):
        self.assertEqual(report._year_span([2013, 2013]), "2013")

    def test_several_years_are_named_by_the_first_and_the_last(self):
        self.assertEqual(report._year_span([2013, 2011, 2013]), "2011–2013")
