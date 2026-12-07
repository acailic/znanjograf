import json
import tempfile
import unittest
from pathlib import Path

from zg import jsonio, ledger
from zg.corpus import Corpus
from tests import helpers

FIRST = "mat-brojevi-do-10-q1"
SECOND = "mat-brojevi-do-10-q2"
THIRD = "mat-brojevi-do-10-q3"
FOURTH = "mat-brojevi-do-10-q4"
FIRST_EDGE = "mat-sabiranje-do-10>mat-brojevi-do-10"


def hashes(corpus, ids):
    return {record_id: ledger.content_hash(corpus.questions[record_id]) for record_id in ids}


class LedgerTest(unittest.TestCase):
    def setUp(self):
        self.corpus = helpers.fixture_corpus()

    def test_hash_is_the_canonical_record_hash_and_ignores_key_order(self):
        self.assertEqual(ledger.content_hash({"b": [2, 3], "a": 1}), jsonio.sha256_obj({"a": 1, "b": [2, 3]}))
        self.assertEqual(ledger.content_hash({"b": [2, 3], "a": 1}), ledger.content_hash({"a": 1, "b": [2, 3]}))
        self.assertNotEqual(ledger.content_hash({"a": 1}), ledger.content_hash({"a": 2}))

    def test_gates_and_file(self):
        self.assertEqual(ledger.GATES, ("verify", "blind-solve", "classify", "cueing", "edges"))
        self.assertEqual(ledger.LEDGER.name, "ledger.json")
        self.assertEqual(ledger.LEDGER.parent.name, "data")

    def test_missing_file_and_missing_directory_load_empty(self):
        with tempfile.TemporaryDirectory() as tmp:
            self.assertEqual(ledger.load_ledger(Path(tmp) / "ledger.json"), {})
            self.assertEqual(ledger.load_ledger(Path(tmp) / "nema" / "data" / "ledger.json"), {})

    def test_broken_ledger_is_an_error_not_an_empty_one(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            for text in ("{nije json", "[]", '{"verify": []}'):
                path.write_text(text, encoding="utf-8")
                with self.assertRaises(jsonio.JsonError, msg=text):
                    ledger.load_ledger(path)

    def test_mark_then_load_round_trips_through_a_temp_directory(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "repo" / "data" / "ledger.json"
            ledger.mark("verify", [FIRST, SECOND], self.corpus.questions, path)
            expected = hashes(self.corpus, (FIRST, SECOND))
            self.assertEqual(ledger.load_ledger(path), {"verify": expected})
            self.assertEqual(json.loads(path.read_text(encoding="utf-8")), {"verify": expected})

    def test_mark_keeps_the_other_gates_and_the_old_entries(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            ledger.mark("verify", [FIRST], self.corpus.questions, path)
            ledger.mark("cueing", [SECOND], self.corpus.questions, path)
            ledger.mark("verify", [SECOND], self.corpus.questions, path)
            self.assertEqual(
                ledger.load_ledger(path),
                {"verify": hashes(self.corpus, (FIRST, SECOND)), "cueing": hashes(self.corpus, (SECOND,))},
            )

    def test_file_bytes_do_not_depend_on_the_order_of_marking(self):
        with tempfile.TemporaryDirectory() as tmp:
            one, two = Path(tmp) / "one.json", Path(tmp) / "two.json"
            everything = list(self.corpus.questions)
            ledger.mark("verify", everything, self.corpus.questions, one)
            ledger.mark("cueing", everything, self.corpus.questions, one)
            ledger.mark("cueing", list(reversed(everything)), self.corpus.questions, two)
            ledger.mark("verify", list(reversed(everything)), self.corpus.questions, two)
            self.assertEqual(one.read_bytes(), two.read_bytes())

    def test_nothing_is_stale_while_the_gate_never_ran(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            self.assertEqual(ledger.stale("verify", self.corpus, path), [])
            ledger.mark("cueing", [FIRST], self.corpus.questions, path)  # another gate ran, not this one
            self.assertEqual(ledger.stale("verify", self.corpus, path), [])

    def test_nothing_is_stale_right_after_marking(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            ledger.mark("verify", list(self.corpus.questions), self.corpus.questions, path)
            self.assertEqual(ledger.stale("verify", self.corpus, path), [])

    def test_stale_reports_the_changed_record_and_the_unmarked_ones(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            ledger.mark("verify", [FIRST, SECOND], self.corpus.questions, path)
            unmarked = [qid for qid in self.corpus.questions if qid not in (FIRST, SECOND)]
            self.assertEqual(ledger.stale("verify", self.corpus, path), unmarked)
            self.corpus.questions[FIRST]["answer"] = "10"
            stale = ledger.stale("verify", self.corpus, path)
            self.assertEqual([qid for qid in stale if qid.startswith("mat-brojevi-do-10-")], [FIRST, THIRD, FOURTH])
            self.assertEqual(len(stale), 31)

    def test_stale_is_exactly_the_edited_record_once_everything_is_marked(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            ledger.mark("verify", list(self.corpus.questions), self.corpus.questions, path)
            prompt = self.corpus.questions[THIRD]["prompt"]
            self.corpus.questions[THIRD]["prompt"] = prompt + " Odgovori!"
            self.assertEqual(ledger.stale("verify", self.corpus, path), [THIRD])
            self.corpus.questions[THIRD]["prompt"] = prompt
            self.assertEqual(ledger.stale("verify", self.corpus, path), [])

    def test_key_order_does_not_make_a_record_stale(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            ledger.mark("verify", list(self.corpus.questions), self.corpus.questions, path)
            record = self.corpus.questions[FIRST]
            self.corpus.questions[FIRST] = {key: record[key] for key in reversed(list(record))}
            self.assertEqual(ledger.stale("verify", self.corpus, path), [])

    def marked_edges(self, tmp):
        path = Path(tmp) / "ledger.json"
        records = ledger.gate_records(self.corpus, "edges")
        ledger.mark("edges", list(records), records, path)
        self.assertEqual(ledger.edge_id(self.corpus.edge_list[0]), FIRST_EDGE)
        self.assertEqual(ledger.stale("edges", self.corpus, path), [])
        return path

    def test_an_edge_goes_stale_when_the_edge_changes(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = self.marked_edges(tmp)
            self.corpus.edge_list[0]["reason"] = "Izmenjen razlog."
            self.assertEqual(ledger.stale("edges", self.corpus, path), [FIRST_EDGE])
            self.assertEqual(ledger.stale("verify", self.corpus, path), [])

    def test_an_edge_goes_stale_when_what_its_reviewer_read_changes(self):
        # FIRST_EDGE: mat-sabiranje-do-10 (q3, q4 standard) requires mat-brojevi-do-10 (all four read).
        changes = [
            lambda c: c.questions[FIRST].__setitem__("answer", "10"),  # a basic question of the prerequisite
            lambda c: c.questions["mat-sabiranje-do-10-q3"].__setitem__("prompt", "Novi tekst."),  # a standard one of the dependent
            lambda c: c.topics["mat-brojevi-do-10"].__setitem__("summary", "Novi sažetak."),
        ]
        for change in changes:
            self.corpus = helpers.fixture_corpus()
            with tempfile.TemporaryDirectory() as tmp:
                path = self.marked_edges(tmp)
                change(self.corpus)
                self.assertIn(FIRST_EDGE, ledger.stale("edges", self.corpus, path))

    def test_what_the_packet_hides_does_not_make_an_edge_stale(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = self.marked_edges(tmp)
            self.corpus.questions["mat-sabiranje-do-10-q1"]["prompt"] = "Novi tekst."  # a basic one of the dependent
            self.corpus.questions[FIRST]["explanation"] = "Novo objašnjenje."
            self.assertNotIn(FIRST_EDGE, ledger.stale("edges", self.corpus, path))

    def test_unknown_gate_is_refused(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            with self.assertRaises(ValueError):
                ledger.mark("Verify", [FIRST], self.corpus.questions, path)
            with self.assertRaises(ValueError):
                ledger.stale("edge", self.corpus, path)
            self.assertFalse(path.exists())

    def test_record_missing_from_records_is_a_plain_key_error(self):
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaises(KeyError):
                ledger.mark("verify", [FIRST], {}, Path(tmp) / "ledger.json")

    def test_a_record_deleted_from_the_corpus_is_not_stale(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            ledger.mark("verify", list(self.corpus.questions), self.corpus.questions, path)
            del self.corpus.questions[THIRD]
            self.assertEqual(ledger.stale("verify", self.corpus, path), [])

    def test_an_exception_with_the_current_hash_is_passed_without_a_mark(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            ledger.except_records("classify", {FIRST: "Čitalac je hteo drugi nivo; etiketa ostaje."}, self.corpus.questions, path)
            # the gate has no section, so nothing can be stale, yet the exception is a verdict of its own
            self.assertEqual(ledger.stale("classify", self.corpus, path), [])
            self.assertEqual(ledger.passed("classify", self.corpus, path), {FIRST})

    def test_an_exception_holds_the_record_after_its_content_changed(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            ledger.mark("classify", list(self.corpus.questions), self.corpus.questions, path)
            self.corpus.questions[FIRST]["answer"] = "10"
            self.assertEqual(ledger.stale("classify", self.corpus, path), [FIRST])
            ledger.except_records("classify", {FIRST: "Etiketa stoji uz zapisan razlog."}, self.corpus.questions, path)
            self.assertEqual(ledger.stale("classify", self.corpus, path), [])
            self.assertIn(FIRST, ledger.passed("classify", self.corpus, path))
            self.assertIn(SECOND, ledger.passed("classify", self.corpus, path))

    def test_a_content_change_after_the_exception_stales_the_record_again(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            ledger.mark("classify", list(self.corpus.questions), self.corpus.questions, path)
            ledger.except_records("classify", {FIRST: "Etiketa stoji uz zapisan razlog."}, self.corpus.questions, path)
            stored = ledger.load_ledger(path)["exceptions"]["classify"][FIRST]
            self.corpus.questions[FIRST]["answer"] = "10"
            self.assertEqual(ledger.stale("classify", self.corpus, path), [FIRST])
            self.assertNotIn(FIRST, ledger.passed("classify", self.corpus, path))
            # reading the ledger never refreshes an exception: only a fresh judgment may renew it
            self.assertEqual(ledger.load_ledger(path)["exceptions"]["classify"][FIRST], stored)

    def test_mark_does_not_touch_the_exceptions(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            ledger.except_records("classify", {FIRST: "Etiketa stoji uz zapisan razlog."}, self.corpus.questions, path)
            ledger.mark("classify", [FIRST], self.corpus.questions, path)
            ledger.mark("verify", [SECOND], self.corpus.questions, path)
            self.assertEqual(
                ledger.load_ledger(path),
                {
                    "verify": hashes(self.corpus, (SECOND,)),
                    "classify": hashes(self.corpus, (FIRST,)),
                    "exceptions": {"classify": {FIRST: {"hash": hashes(self.corpus, (FIRST,))[FIRST], "reason": "Etiketa stoji uz zapisan razlog."}}},
                },
            )

    def test_a_new_exception_for_the_same_id_replaces_the_previous_one(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            ledger.except_records("classify", {FIRST: "stari razlog"}, self.corpus.questions, path)
            ledger.except_records("classify", {FIRST: "novi razlog"}, self.corpus.questions, path)
            section = ledger.load_ledger(path)["exceptions"]["classify"]
            self.assertEqual(section, {FIRST: {"hash": hashes(self.corpus, (FIRST,))[FIRST], "reason": "novi razlog"}})

    def test_file_bytes_do_not_depend_on_the_order_of_excepting(self):
        with tempfile.TemporaryDirectory() as tmp:
            one, two = Path(tmp) / "one.json", Path(tmp) / "two.json"
            ids = [FIRST, SECOND, THIRD, FOURTH]
            records = self.corpus.questions
            reasons = {record_id: f"razlog za {record_id}" for record_id in ids[:2]}
            ledger.mark("classify", ids, records, one)
            ledger.except_records("classify", reasons, records, one)
            ledger.mark("classify", list(reversed(ids)), records, two)
            ledger.except_records("classify", {key: reasons[key] for key in reversed(ids[:2])}, records, two)
            self.assertEqual(one.read_bytes(), two.read_bytes())
            saved = json.loads(one.read_text(encoding="utf-8"))
            self.assertEqual(list(saved), ["classify", "exceptions"])
            self.assertEqual(list(saved["exceptions"]), ["classify"])
            self.assertEqual(list(saved["exceptions"]["classify"]), ids[:2])
            self.assertEqual(list(saved["exceptions"]["classify"][FIRST]), ["hash", "reason"])

    def test_load_ledger_accepts_the_exceptions_section(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            saved = {"exceptions": {"classify": {FIRST: {"hash": "ab12", "reason": "razlog"}}}, "verify": {SECOND: "cd34"}}
            jsonio.dump(saved, path)
            self.assertEqual(ledger.load_ledger(path), saved)

    def test_except_records_refuses_an_unknown_gate(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            with self.assertRaises(ValueError):
                ledger.except_records("Verify", {FIRST: "razlog"}, self.corpus.questions, path)
            self.assertFalse(path.exists())

    def test_an_exception_for_a_record_that_left_the_corpus_is_not_reported(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.json"
            ledger.mark("classify", list(self.corpus.questions), self.corpus.questions, path)
            ledger.except_records("classify", {FIRST: "Etiketa stoji uz zapisan razlog."}, self.corpus.questions, path)
            del self.corpus.questions[FIRST]
            self.assertEqual(ledger.stale("classify", self.corpus, path), [])
            self.assertNotIn(FIRST, ledger.passed("classify", self.corpus, path))
            self.assertIn(SECOND, ledger.passed("classify", self.corpus, path))


class LedgerOnDiskTest(unittest.TestCase):
    """What a real tree loads is what was hashed in memory: the file round trip loses nothing."""

    def test_hashes_survive_a_round_trip_through_disk(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = helpers.write_corpus(Path(tmp), helpers.fixture_raw())
            memory = helpers.fixture_corpus()
            path = root / "data" / "ledger.json"
            ledger.mark("verify", list(memory.questions), memory.questions, path)
            loaded = Corpus.load("math", root=root)
            self.assertEqual(ledger.stale("verify", loaded, path), [])
            loaded.questions[THIRD]["prompt"] += " Odgovori!"
            self.assertEqual(ledger.stale("verify", loaded, path), [THIRD])
