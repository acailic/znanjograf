"""Rules V1–V4, V10 and V11: break the fixture in one way and expect exactly the code of that rule."""

import copy
import json
import tempfile
import unittest
from pathlib import Path

from zg.checks import schema
from zg.corpus import Corpus
from zg.issues import Issues
from tests import helpers
from tests.fixtures import raw as fixture_data

ROOT = "mat-brojevi-do-10"  # grade 1; carries `root_reason` and two curriculum references


def run_schema(raw) -> Issues:
    """The gate over a corpus built from ``raw``."""
    issues = Issues()
    schema.run(Corpus.from_raw("math", raw), issues)
    return issues


def examples() -> dict[str, dict]:
    """A valid record of every kind, with every field present, taken from the fixture."""
    raw = helpers.fixture_raw()
    question = helpers.question(raw, "mat-poredjenje-do-100-q3")
    question.update(figure={"kind": "numberline", "alt": "Brojevna prava od 0 do 100."}, round_to=2)
    outcome = dict(raw.editions["g1-2026"]["outcomes"][0], code="M1", level="basic", unit="Brojevi", kind="cycle",
                   sub_outcomes=["čitaju i zapisuju brojeve", "porede ih po veličini"])
    return {
        "topic": helpers.topic(raw, ROOT),
        "edge": raw.edges[1][0],
        "question": question,
        "choice": question["choices"][0],
        "outcome": outcome,
        "theme": raw.editions["g1-2026"]["themes"][0],
        "curriculum_ref": helpers.topic(raw, ROOT)["curriculum"][0],
        "exam_source": dict(fixture_data.EXAM_SOURCES[0]),
        "exam_task": dict(fixture_data.EXAM_TASKS["zavrsni-2026"]["tasks"][0]),
    }


# Where an issue about a record is reported: (path, where) for one record of every kind.
LOCATIONS = {
    "topic": ("data/math/g1/topics.json", "mat-brojevi-do-10"),
    "edge": ("data/math/g1/edges.json", "mat-sabiranje-do-10>mat-brojevi-do-10"),
    "question": ("data/math/g1/questions.json", "mat-sabiranje-do-10-q1"),
    "choice": ("data/math/g1/questions.json", "mat-geometrijski-oblici-q1.choices[0]"),
    "curriculum_ref": ("data/math/g1/topics.json", "mat-brojevi-do-10.curriculum[0]"),
    "outcome": ("data/curriculum/math/g1-2026.json", "g1-2026-001"),
    "theme": ("data/curriculum/math/g1-2026.json", "themes[0]"),
    "exam_source": ("data/curriculum/sources.json", "exam_sources[0]"),
    "exam_task": ("data/math/exam-tasks/zavrsni-2026.json", "tasks[0]"),
}


def breakers() -> dict[str, dict]:
    """For every record kind: one call that adds an unknown field, one that removes a required field."""
    def topic(raw):
        return helpers.topic(raw, ROOT)

    def question(raw, question_id):
        return helpers.question(raw, question_id)

    unknown = {
        "topic": lambda raw: topic(raw).update(boja="plava"),
        "edge": lambda raw: raw.edges[1][0].update(dodatno="x"),
        "question": lambda raw: question(raw, "mat-sabiranje-do-10-q1").update(hint="pomoglicu"),
        "choice": lambda raw: question(raw, "mat-geometrijski-oblici-q1")["choices"][0].update(tacno=True),
        "curriculum_ref": lambda raw: topic(raw)["curriculum"][0].update(napomena="x"),
        "outcome": lambda raw: raw.editions["g1-2026"]["outcomes"][0].update(opis="x"),
        "theme": lambda raw: raw.editions["g1-2026"]["themes"][0].update(boja="x"),
        "exam_source": lambda raw: raw.sources["exam_sources"][0].update(napomena="x"),
        "exam_task": lambda raw: raw.exam_tasks["zavrsni-2026"]["tasks"][0].update(tekst="x"),
    }
    missing = {
        "topic": lambda raw: topic(raw).pop("mastery"),
        "edge": lambda raw: raw.edges[1][0].pop("reason"),
        "question": lambda raw: question(raw, "mat-sabiranje-do-10-q1").pop("prompt"),
        "choice": lambda raw: question(raw, "mat-geometrijski-oblici-q1")["choices"][0].pop("text"),
        "curriculum_ref": lambda raw: topic(raw)["curriculum"][0].pop("match"),
        "outcome": lambda raw: raw.editions["g1-2026"]["outcomes"][0].pop("page"),
        "theme": lambda raw: raw.editions["g1-2026"]["themes"][0].pop("name"),
        "exam_source": lambda raw: raw.sources["exam_sources"][0].pop("url"),
        "exam_task": lambda raw: raw.exam_tasks["zavrsni-2026"]["tasks"][0].pop("level"),
    }
    return {"unknown": unknown, "missing": missing}


class RecordTest(unittest.TestCase):
    """``check_record`` is the V2 part alone: fields of one record of a known kind."""

    def test_valid_records_raise_nothing(self):
        for kind, record in examples().items():
            with self.subTest(kind=kind):
                issues = Issues()
                schema.check_record(record, kind, "gde", "putanja", issues)
                self.assertEqual(issues, [])

    def test_every_field_rejects_a_value_of_wrong_type(self):
        for kind, valid in examples().items():
            for field in schema.FIELDS[kind]:
                with self.subTest(kind=kind, field=field):
                    record = copy.deepcopy(valid)
                    record[field] = object()
                    issues = Issues()
                    schema.check_record(record, kind, "gde", "putanja", issues)
                    self.assertEqual(issues.codes(), {"V2-type"}, issues)

    def test_unknown_and_missing_field_name_the_field(self):
        issues = Issues()
        schema.check_record({"id": ROOT, "boja": "plava"}, "topic", "gde", "putanja", issues)
        self.assertEqual(issues[0].code, "V2-unknown-field")
        self.assertIn("boja", issues[0].message)
        missing = [issue.message for issue in issues if issue.code == "V2-missing-field"]
        self.assertTrue(any("grade" in message for message in missing), missing)

    def test_record_that_is_not_an_object(self):
        for value in ("tekst", 7, None, ["id"]):
            with self.subTest(value=value):
                issues = Issues()
                schema.check_record(value, "topic", "gde", "putanja", issues)
                self.assertEqual(issues.codes(), {"V2-type"})

    def test_ids_and_enumerations_are_left_to_run(self):
        issues = Issues()
        schema.check_record(dict(examples()["topic"], id="Nevalja", area="algebra", grade=99), "topic", "gde", "putanja", issues)
        self.assertEqual(issues, [])

    def test_nested_records_are_named_by_their_parent(self):
        question = examples()["question"]
        question["choices"][1]["tacno"] = True
        issues = Issues()
        schema.check_record(question, "question", "pitanje", "putanja", issues)
        self.assertEqual([issue.where for issue in issues], ["pitanje.choices[1]"])

    def test_iter_strings_walks_values_not_keys(self):
        record = {"a": "prvi", "b": ["drugi", {"c": "treći"}], "d": 5, "kljuc": None}
        self.assertEqual(list(schema.iter_strings(record)), ["prvi", "drugi", "treći"])
        self.assertEqual(list(schema.iter_strings("samo")), ["samo"])
        self.assertEqual(list(schema.iter_strings(5)), [])


class SchemaTest(unittest.TestCase):
    def setUp(self):
        self.raw = helpers.fixture_raw()

    def codes(self) -> set[str]:
        return run_schema(self.raw).codes()

    def parts(self) -> dict:
        """The records the type tests break."""
        raw = self.raw
        return {
            "topic": helpers.topic(raw, ROOT),
            "edge": raw.edges[1][0],
            "question": helpers.question(raw, "mat-poredjenje-do-100-q3"),
            "outcome": raw.editions["g1-2026"]["outcomes"][0],
            "theme": raw.editions["g1-2026"]["themes"][0],
        }

    # ----- the yardstick ------------------------------------------------------------

    def test_fixture_has_no_structural_issue(self):
        issues = run_schema(self.raw)
        self.assertEqual(issues, [])
        self.assertFalse({code for code in issues.codes() if code.startswith(("V2", "V3", "V4", "V10", "V11"))})

    def test_optional_fields_may_be_present(self):
        helpers.question(self.raw, "mat-sabiranje-do-100-q1").update(figure={"kind": "numberline"}, round_to=2)
        self.raw.editions["g2-2026"]["outcomes"][0].update(code="M2", level="medium", area="numbers", unit="Brojevi")
        self.assertEqual(self.codes(), set())

    def test_outcome_needs_a_page(self):
        """Every outcome points at the page of the act it stands on: neither left out nor ``null``."""
        outcome = self.raw.editions["g1-2026"]["outcomes"][0]
        outcome.pop("page")
        self.assertEqual(self.codes(), {"V2-missing-field"})
        outcome["page"] = None
        self.assertEqual(self.codes(), {"V2-type"})

    def test_outcome_kind_names_the_cycle_or_the_grade(self):
        outcome = self.raw.editions["g1-2026"]["outcomes"][0]
        for kind in ("cycle", "grade"):
            with self.subTest(kind=kind):
                self.raw = helpers.fixture_raw()
                self.raw.editions["g1-2026"]["outcomes"][0].update(kind=kind)
                self.assertEqual(self.codes(), set())

    def test_outcome_without_kind_is_fine(self):
        """``kind`` says whether an outcome ends a grade or a cycle; where the program has no codes it may be left out."""
        self.assertEqual(self.codes(), set())

    def test_second_edition_of_the_same_grade(self):
        """The 2027/28 programs add a second edition of grades 1 and 5; nothing here assumes one edition per grade."""
        edition = copy.deepcopy(self.raw.editions["g1-2026"])
        edition["edition"], edition["applies_from"] = "g1-2027", "2027/28"
        edition["outcomes"][0]["id"] = "g1-2027-001"
        self.raw.editions["g1-2027"] = edition
        self.assertEqual(self.codes(), set())

    # ----- V2: fields ---------------------------------------------------------------

    def test_unknown_field_on_every_kind(self):
        for kind, break_fixture in breakers()["unknown"].items():
            with self.subTest(kind=kind):
                self.raw = helpers.fixture_raw()
                break_fixture(self.raw)
                issues = run_schema(self.raw)
                self.assertEqual(issues.codes(), {"V2-unknown-field"}, issues)
                self.assertEqual([(issue.path, issue.where) for issue in issues], [LOCATIONS[kind]])

    def test_missing_field_on_every_kind(self):
        for kind, break_fixture in breakers()["missing"].items():
            with self.subTest(kind=kind):
                self.raw = helpers.fixture_raw()
                break_fixture(self.raw)
                issues = run_schema(self.raw)
                self.assertEqual(issues.codes(), {"V2-missing-field"}, issues)
                self.assertEqual({(issue.path, issue.where) for issue in issues}, {LOCATIONS[kind]})

    def test_wrong_type(self):
        cases = {
            "mastery is not a list": lambda p: p["topic"].update(mastery="sve nabroji"),
            "one criterion only": lambda p: p["topic"].update(mastery=["samo jedan"]),
            "four criteria": lambda p: p["topic"].update(mastery=["a", "b", "c", "d"]),
            "blank criterion": lambda p: p["topic"].update(mastery=["dobar", " "]),
            "criterion that is not text": lambda p: p["topic"].update(mastery=["dobar", 5]),
            "grade as text": lambda p: p["topic"].update(grade="1"),
            "grade as decimal": lambda p: p["topic"].update(grade=1.0),
            "grade as truth value": lambda p: p["topic"].update(grade=True),
            "root_reason as number": lambda p: p["topic"].update(root_reason=5),
            "blank name": lambda p: p["topic"].update(name="  "),
            "curriculum as text": lambda p: p["topic"].update(curriculum="g1-2026-001"),
            "curriculum of strings": lambda p: p["topic"].update(curriculum=["g1-2026-001"]),
            "choices as text": lambda p: p["question"].update(choices="a, b, c"),
            "choices of strings": lambda p: p["question"].update(choices=["a", "b"]),
            "points_to as list": lambda p: p["question"].update(points_to=["mat-brojevi-do-10"]),
            "points_to with an empty target": lambda p: p["question"].update(points_to={"a": ""}),
            "figure as text": lambda p: p["question"].update(figure="slika.png"),
            "round_to as text": lambda p: p["question"].update(round_to="2"),
            "edge reason as number": lambda p: p["edge"].update(reason=7),
            "edge strength as number": lambda p: p["edge"].update(strength=1),
            "outcome page as text": lambda p: p["outcome"].update(page="12"),
            "outcome kind as number": lambda p: p["outcome"].update(kind=7),
            "sub_outcomes as text": lambda p: p["outcome"].update(sub_outcomes="jedan ishod"),
            "blank sub_outcome": lambda p: p["outcome"].update(sub_outcomes=["dobar ishod", " "]),
            "theme hours as text": lambda p: p["theme"].update(hours="27"),
            "theme content as text": lambda p: p["theme"].update(content="Brojevi do 10"),
        }
        for label, break_fixture in cases.items():
            with self.subTest(label=label):
                self.raw = helpers.fixture_raw()
                break_fixture(self.parts())
                self.assertEqual(self.codes(), {"V2-type"})

    def test_record_that_is_not_an_object(self):
        # Read from disk: Corpus.load keeps such a record for the gates to see.
        self.raw.edges[1].append(None)
        with tempfile.TemporaryDirectory() as tmp:
            base = helpers.write_corpus(Path(tmp), self.raw) / "data" / "math"
            (base / "g1" / "topics.json").write_text(json.dumps(self.raw.topics[1] + ["nije zapis"], ensure_ascii=False), encoding="utf-8")
            (base / "g2" / "questions.json").write_text(json.dumps(self.raw.questions[2] + [7]), encoding="utf-8")
            issues = Issues()
            schema.run(Corpus.load("math", root=tmp), issues)
        self.assertEqual(issues.codes(), {"V2-type"})
        self.assertEqual(
            {(issue.path, issue.where) for issue in issues},
            {("data/math/g1/topics.json", "topics[4]"), ("data/math/g2/questions.json", "questions[16]"),
             ("data/math/g1/edges.json", "edges[2]")},
        )

    def test_record_without_id_is_named_by_its_position(self):
        self.raw.topics[2].append({"grade": 2})
        self.raw.questions[1].append({"topic": ROOT, "nepoznato": 1})
        issues = run_schema(self.raw)
        self.assertEqual(issues.codes(), {"V2-missing-field", "V2-unknown-field"})
        self.assertEqual(
            {(issue.path, issue.where) for issue in issues},
            {("data/math/g2/topics.json", "topics[4]"), ("data/math/g1/questions.json", "questions[16]")},
        )

    # ----- V3: ids ------------------------------------------------------------------

    def test_topic_id_with_uppercase_letter(self):
        helpers.topic(self.raw, ROOT)["id"] = "Mat-Brojevi"
        issues = run_schema(self.raw)
        self.assertIn("V3-id-format", issues.codes())
        issue = next(i for i in issues if i.code == "V3-id-format")
        self.assertEqual((issue.path, issue.where), ("data/math/g1/topics.json", "Mat-Brojevi"))

    def test_malformed_topic_ids(self):
        too_long = "mat-" + "a" * 45
        self.assertEqual(len(too_long), 49)
        for bad in ("mat_brojevi", "mat-", "brojevi", "mat-brojevi ", "mat-бројеви", too_long):
            with self.subTest(bad=bad):
                self.raw = helpers.fixture_raw()
                helpers.topic(self.raw, ROOT)["id"] = bad
                self.assertIn("V3-id-format", self.codes())

    def test_longest_topic_id_is_accepted(self):
        longest = "mat-" + "a" * 44
        self.assertEqual(len(longest), 48)
        helpers.topic(self.raw, ROOT)["id"] = longest
        self.assertNotIn("V3-id-format", self.codes())

    def test_registry_id_must_be_a_topic_id(self):
        self.raw.registry.append("mat_loš id")
        issues = run_schema(self.raw)
        self.assertEqual(issues.codes(), {"V3-id-format"})
        self.assertEqual((issues[0].path, issues[0].where), ("data/registry.json", "mat_loš id"))

    def test_outcome_id_and_edition_id_formats(self):
        self.raw.editions["g1-2026"]["outcomes"][0]["id"] = "g1-26-001"
        self.raw.editions["g2-26"] = self.raw.editions.pop("g2-2026")
        issues = run_schema(self.raw)
        self.assertEqual(issues.codes(), {"V3-id-format"})
        self.assertEqual(
            {(issue.path, issue.where) for issue in issues},
            {("data/curriculum/math/g1-2026.json", "g1-26-001"), ("data/curriculum/math/g2-26.json", "g2-26")},
        )

    def test_curriculum_reference_ids(self):
        for field, bad in (("edition", "g1-26"), ("outcome", "ishod-1"), ("outcome", "g1-2026-1")):
            with self.subTest(field=field, bad=bad):
                self.raw = helpers.fixture_raw()
                helpers.topic(self.raw, ROOT)["curriculum"][0][field] = bad
                issues = run_schema(self.raw)
                self.assertEqual(issues.codes(), {"V3-id-format"}, issues)
                self.assertEqual((issues[0].path, issues[0].where), LOCATIONS["curriculum_ref"])

    def test_duplicate_topic_id(self):
        self.raw.topics[2].append(dict(helpers.topic(self.raw, ROOT)))
        self.assertEqual(self.codes(), {"V3-id-duplicate"})

    def test_duplicate_question_id(self):
        self.raw.questions[2].append(dict(helpers.question(self.raw, "mat-sabiranje-do-100-q1")))
        self.assertEqual(self.codes(), {"V3-id-duplicate"})

    def test_outcome_id_twice_in_one_edition(self):
        self.raw.editions["g2-2026"]["outcomes"].append(dict(self.raw.editions["g2-2026"]["outcomes"][0]))
        self.assertEqual(self.codes(), {"V3-id-duplicate"})

    def test_topic_absent_from_registry(self):
        self.raw.registry.remove(ROOT)
        issues = run_schema(self.raw)
        self.assertEqual(issues.codes(), {"V3-id-unregistered"})
        self.assertEqual((issues[0].path, issues[0].where), LOCATIONS["topic"])

    def test_question_id_must_follow_its_topic(self):
        for bad in ("mat-sabiranje-do-10-p1", "mat-sabiranje-do-10-q", "mat-sabiranje-do-10-Q1", "pitanje-1",
                    "mat-sabiranje-do-20-q9"):
            with self.subTest(bad=bad):
                self.raw = helpers.fixture_raw()
                helpers.question(self.raw, "mat-sabiranje-do-10-q1")["id"] = bad
                self.assertEqual(self.codes(), {"V3-qid-format"})

    def test_question_id_may_have_several_digits(self):
        helpers.question(self.raw, "mat-sabiranje-do-10-q1")["id"] = "mat-sabiranje-do-10-q12"
        self.assertEqual(self.codes(), set())

    def test_question_on_unknown_topic(self):
        question = helpers.question(self.raw, "mat-sabiranje-do-10-q1")
        question["id"] = "mat-nepostojeca-q1"
        question["topic"] = "mat-nepostojeca"
        issues = run_schema(self.raw)
        self.assertEqual(issues.codes(), {"V3-id-unknown"})

    def test_points_to_unknown_topic(self):
        helpers.question(self.raw, "mat-poredjenje-do-100-q3")["points_to"] = {"a": "mat-nepostojeca"}
        issues = run_schema(self.raw)
        self.assertEqual(issues.codes(), {"V3-id-unknown"})
        self.assertEqual(issues[0].where, "mat-poredjenje-do-100-q3")

    # ----- V4: enumerations and grades ----------------------------------------------

    def test_value_outside_enumeration(self):
        cases = {
            "topic area": lambda p: p["topic"].update(area="algebra"),
            "topic kind": lambda p: p["topic"].update(kind="veština"),
            "edge strength": lambda p: p["edge"].update(strength="medium"),
            "question level": lambda p: p["question"].update(level="napredni"),
            "question type": lambda p: p["question"].update(type="tekst"),
            "curriculum match": lambda p: p["topic"]["curriculum"][0].update(match="lose"),
            "outcome level": lambda p: p["outcome"].update(level="težak"),
            "outcome kind": lambda p: p["outcome"].update(kind="ishod"),
            "outcome area": lambda p: p["outcome"].update(area="logika"),
            "theme area": lambda p: p["theme"].update(area="logika"),
        }
        for label, break_fixture in cases.items():
            with self.subTest(label=label):
                self.raw = helpers.fixture_raw()
                break_fixture(self.parts())
                self.assertEqual(self.codes(), {"V4-enum"})

    def test_grade_outside_primary_school(self):
        for grade in (0, 9, -1):
            with self.subTest(grade=grade):
                self.raw = helpers.fixture_raw()
                helpers.topic(self.raw, ROOT)["grade"] = grade
                self.assertEqual(self.codes(), {"V4-grade"})

    def test_every_grade_of_primary_school_is_accepted(self):
        for grade in range(1, 9):
            with self.subTest(grade=grade):
                self.raw = helpers.fixture_raw()
                helpers.topic(self.raw, ROOT)["grade"] = grade
                self.assertNotIn("V4-grade", self.codes())

    # ----- V10: formulas ------------------------------------------------------------

    def test_unbalanced_dollar_sign(self):
        helpers.topic(self.raw, ROOT)["summary"] += " Košta $5."
        issues = run_schema(self.raw)
        self.assertEqual(issues.codes(), {"V10-dollar"})
        self.assertEqual((issues[0].path, issues[0].where), LOCATIONS["topic"])

    def test_empty_formula(self):
        for text in ("Ima $$ ovde.", "Prazno $ $ ovde.", "$$$$"):
            with self.subTest(text=text):
                self.raw = helpers.fixture_raw()
                helpers.topic(self.raw, ROOT)["summary"] = text
                self.assertEqual(self.codes(), {"V10-dollar"})

    def test_dollar_sign_in_a_nested_string(self):
        def mastery_item(raw):
            helpers.topic(raw, ROOT)["mastery"][1] = "broji do $10"

        cases = {
            "choice text": lambda raw: helpers.question(raw, "mat-geometrijski-oblici-q1")["choices"][0].update(text="$$"),
            "mastery item": mastery_item,
            "edge reason": lambda raw: raw.edges[1][0].update(reason="Zbog $"),
            "outcome text": lambda raw: raw.editions["g2-2026"]["outcomes"][4].update(text="koristi znak $"),
            "theme content": lambda raw: raw.editions["g1-2026"]["themes"][0].update(content=["Brojevi do $10"]),
        }
        for label, break_fixture in cases.items():
            with self.subTest(label=label):
                self.raw = helpers.fixture_raw()
                break_fixture(self.raw)
                self.assertEqual(self.codes(), {"V10-dollar"})

    def test_balanced_formulas_pass(self):
        topic = helpers.topic(self.raw, ROOT)
        topic["summary"] = "Za $3{,}5$ cm i $15\\,\\%$ važi $a < b$."
        helpers.question(self.raw, "mat-geometrijski-oblici-q3")["choices"][0]["text"] = "Neki $x$ i $y$"
        self.assertEqual(self.codes(), set())

    # ----- V11: aliases -------------------------------------------------------------

    def test_alias_target_must_be_existing_topics(self):
        for value in (["mat-nepostojeci"], [], "mat-brojevi-do-10", ["mat-brojevi-do-10", 7], None):
            with self.subTest(value=value):
                self.raw = helpers.fixture_raw()
                self.raw.aliases["mat-stari"] = value
                issues = run_schema(self.raw)
                self.assertEqual(issues.codes(), {"V11-alias-target"}, issues)
                self.assertEqual((issues[0].path, issues[0].where), ("data/aliases.json", "mat-stari"))

    def test_alias_chain(self):
        self.raw.aliases["mat-brojevi-do-10"] = ["mat-sabiranje-do-10"]  # target of „mat-brojevi“, itself an alias
        issues = run_schema(self.raw)
        self.assertEqual(issues.codes(), {"V11-alias-chain"})
        self.assertEqual((issues[0].path, issues[0].where), ("data/aliases.json", "mat-brojevi-do-10"))

    def test_alias_key_must_be_a_topic_id(self):
        self.raw.aliases["Stari_ID"] = ["mat-brojevi-do-10"]
        issues = run_schema(self.raw)
        self.assertEqual(issues.codes(), {"V3-id-format"})
        self.assertEqual((issues[0].path, issues[0].where), ("data/aliases.json", "Stari_ID"))

    def test_alias_table_that_is_not_an_object(self):
        self.raw.aliases = ["mat-brojevi"]
        issues = run_schema(self.raw)
        self.assertEqual([(issue.code, issue.path, issue.where) for issue in issues], [("V2-type", "data/aliases.json", "-")])

    # ----- V1: files that failed to load --------------------------------------------

    def test_load_errors_are_reported_first(self):
        helpers.topic(self.raw, ROOT)["boja"] = "plava"
        corpus = Corpus.from_raw("math", self.raw)
        corpus.load_errors.append(("data/math/g1/topics.json", "nevaljan JSON"))
        issues = Issues()
        schema.run(corpus, issues)
        self.assertEqual([issue.code for issue in issues], ["V1-json", "V2-unknown-field"])
        self.assertEqual((issues[0].path, issues[0].where, issues[0].message), ("data/math/g1/topics.json", "-", "nevaljan JSON"))

    def test_broken_file_on_disk(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = helpers.write_corpus(Path(tmp), helpers.fixture_raw())
            (root / "data" / "math" / "g1" / "topics.json").write_text("[{", encoding="utf-8")
            corpus = Corpus.load("math", root=root)
        issues = Issues()
        schema.run(corpus, issues)
        self.assertEqual([issue.code for issue in issues][:1], ["V1-json"])
        self.assertEqual([issue.path for issue in issues if issue.code == "V1-json"], ["data/math/g1/topics.json"])


class SchemaContractTest(unittest.TestCase):
    """Names and shapes the other gates import."""

    def test_record_kinds_and_required_fields(self):
        self.assertEqual(set(schema.FIELDS), {"topic", "edge", "question", "choice", "outcome", "theme", "curriculum_ref",
                                              "publisher", "textbook_mapping", "textbook_source", "exam_area",
                                              "exam_source", "exam_task"})
        self.assertEqual({kind: fields - schema.REQUIRED[kind] for kind, fields in schema.FIELDS.items()}, {
            "topic": {"root_reason"},
            "edge": set(),
            "question": {"figure", "choices", "points_to", "round_to"},
            "choice": set(),
            "outcome": {"code", "level", "area", "unit", "kind", "sub_outcomes"},
            "theme": {"area", "hours", "content", "page"},
            "curriculum_ref": set(),
            "publisher": set(),
            "textbook_mapping": {"edition", "page"},
            "textbook_source": set(),
            "exam_area": set(),
            "exam_source": set(),
            "exam_task": set(),
        })
        for kind in schema.FIELDS:
            self.assertLessEqual(schema.REQUIRED[kind], schema.FIELDS[kind])

    def test_enums(self):
        self.assertEqual(set(schema.ENUMS), {"area", "kind", "level", "type", "strength", "match", "outcome_level",
                                             "outcome_kind", "source_kind", "exam_level", "exam_rule"})
        self.assertEqual(schema.ENUMS["area"], {"numbers", "geometry", "data"})
        self.assertEqual(schema.ENUMS["kind"], {"concept", "procedure", "problem", "reasoning"})
        self.assertEqual(schema.ENUMS["level"], {"basic", "standard"})
        self.assertEqual(schema.ENUMS["type"], {"numeric", "choice"})
        self.assertEqual(schema.ENUMS["strength"], {"hard", "soft"})
        self.assertEqual(schema.ENUMS["match"], {"exact", "partial"})
        self.assertEqual(schema.ENUMS["outcome_level"], {"basic", "medium", "advanced"})
        self.assertEqual(schema.ENUMS["outcome_kind"], {"cycle", "grade"})
        self.assertEqual(schema.ENUMS["source_kind"], {"book", "toc"})

    def test_id_patterns(self):
        self.assertRegex("mat-sabiranje-do-20", schema.TOPIC_ID)
        self.assertNotRegex("Mat-sabiranje-do-20", schema.TOPIC_ID)
        self.assertRegex("g1-2026-012", schema.OUTCOME_ID)
        self.assertNotRegex("g1-26-012", schema.OUTCOME_ID)
        self.assertNotRegex("g9-2026-012", schema.OUTCOME_ID)
        self.assertRegex("g1-2026", schema.EDITION_ID)
        self.assertNotRegex("g1-2026-012", schema.EDITION_ID)
        match = schema.QUESTION_ID.match("mat-foo-q5-q12")
        self.assertEqual((match["topic"], match["number"]), ("mat-foo-q5", "12"))
        self.assertIsNone(schema.QUESTION_ID.match("mat-foo-bar"))

    def test_id_patterns_take_the_whole_id(self):
        for pattern, text in ((schema.TOPIC_ID, "mat-brojevi\n"), (schema.OUTCOME_ID, "g1-2026-00１")):
            with self.subTest(pattern=pattern.pattern):
                self.assertIsNone(pattern.match(text))


if __name__ == "__main__":
    unittest.main()


class EditionHeaderTest(unittest.TestCase):
    def codes_after(self, mutate):
        raw = helpers.fixture_raw()
        mutate(raw)
        issues = Issues()
        schema.run(Corpus.from_raw("math", raw), issues)
        return issues

    def test_an_unknown_top_level_field_is_reported(self):
        issues = self.codes_after(lambda raw: raw.editions["g1-2026"].update({"nesto": 1}))
        self.assertIn("V2-unknown-field", issues.codes())
        self.assertTrue(any(i.where == "nesto" for i in issues))

    def test_applies_from_must_be_text(self):
        issues = self.codes_after(lambda raw: raw.editions["g1-2026"].update({"applies_from": 2026}))
        self.assertIn("V2-type", issues.codes())

    def test_the_fixture_header_is_clean(self):
        self.assertEqual(self.codes_after(lambda raw: None).codes(), set())

    def test_an_edition_may_carry_notes(self):
        """The 2027 editions record the quirks of their acts in ``notes``; the header allows it."""
        self.assertEqual(self.codes_after(lambda raw: raw.editions["g1-2026"].update({"notes": "Napomena."})).codes(), set())


class ExamMapTest(unittest.TestCase):
    """Rule V13 and the V2 fields of the exam-area map (``data/math/exam/*.json``)."""

    EXAM_ID = "zavrsni-2027"
    PATH = "data/math/exam/zavrsni-2027.json"

    @staticmethod
    def exam_map() -> dict:
        return {
            "exam": "zavrsni-2027",
            "areas": [
                {"id": "brojevi", "name": "Brojevi i operacije sa njima",
                 "topics": ["mat-brojevi-do-10", "mat-sabiranje-do-10"]},
                {"id": "geometrija", "name": "Geometrija", "topics": ["mat-geometrijski-oblici"]},
            ],
        }

    def codes_after(self, mutate=None) -> Issues:
        raw = helpers.fixture_raw()
        raw.exams = {self.EXAM_ID: self.exam_map()}
        if mutate is not None:
            mutate(raw.exams[self.EXAM_ID])
        issues = Issues()
        schema.run(Corpus.from_raw("math", raw), issues)
        return issues

    def test_the_fixture_with_a_clean_map_reports_nothing(self):
        self.assertEqual(self.codes_after().codes(), set())

    def test_unknown_topic_is_reported_with_the_area_that_lists_it(self):
        issues = self.codes_after(lambda exam: exam["areas"][0]["topics"].append("mat-nepostoji"))
        self.assertEqual(issues.codes(), {"V13-topic-unknown"}, issues)
        self.assertEqual((issues[0].path, issues[0].where), (self.PATH, "areas[0]"))

    def test_empty_area_is_reported(self):
        issues = self.codes_after(lambda exam: exam["areas"][1].update(topics=[]))
        self.assertEqual(issues.codes(), {"V13-area-empty"}, issues)
        self.assertEqual((issues[0].path, issues[0].where), (self.PATH, "areas[1]"))

    def test_area_without_topics_field_is_a_missing_field(self):
        issues = self.codes_after(lambda exam: exam["areas"][1].pop("topics"))
        self.assertEqual(issues.codes(), {"V2-missing-field"}, issues)

    def test_duplicate_area_id_is_reported(self):
        issues = self.codes_after(lambda exam: exam["areas"].append(dict(exam["areas"][0], topics=["mat-brojevi-do-10"])))
        self.assertEqual(issues.codes(), {"V13-id-duplicate"}, issues)
        self.assertEqual(issues[0].where, "areas[2]")

    def test_topic_listed_twice_in_one_area_is_reported(self):
        issues = self.codes_after(lambda exam: exam["areas"][0]["topics"].append("mat-brojevi-do-10"))
        self.assertEqual(issues.codes(), {"V13-topic-duplicate"}, issues)

    def test_the_same_topic_in_two_areas_is_allowed(self):
        issues = self.codes_after(lambda exam: exam["areas"][1]["topics"].append("mat-brojevi-do-10"))
        self.assertEqual(issues.codes(), set(), issues)

    def test_blank_or_non_text_name_is_a_type_issue(self):
        for name in ("  ", 5, None):
            with self.subTest(name=name):
                issues = self.codes_after(lambda exam: exam["areas"][0].update(name=name))
                self.assertEqual(issues.codes(), {"V2-type"}, issues)

    def test_topics_of_wrong_shape_is_a_type_issue(self):
        for topics in ("mat-brojevi-do-10", [7], {"id": "x"}):
            with self.subTest(topics=topics):
                issues = self.codes_after(lambda exam: exam["areas"][0].update(topics=topics))
                self.assertEqual(issues.codes(), {"V2-type"}, issues)

    def test_unknown_top_level_field_is_reported_by_name(self):
        issues = self.codes_after(lambda exam: exam.update(godina=2027))
        self.assertEqual(issues.codes(), {"V2-unknown-field"}, issues)
        self.assertEqual((issues[0].path, issues[0].where), (self.PATH, "godina"))

    def test_missing_top_level_field_is_reported(self):
        issues = self.codes_after(lambda exam: exam.pop("exam"))
        self.assertEqual(issues.codes(), {"V2-missing-field"}, issues)

    def test_exam_header_that_is_not_text_is_a_type_issue(self):
        issues = self.codes_after(lambda exam: exam.update(exam=2027))
        self.assertEqual(issues.codes(), {"V2-type"}, issues)

    def test_areas_that_is_not_a_list_is_a_type_issue(self):
        issues = self.codes_after(lambda exam: exam.update(areas={"id": "brojevi"}))
        self.assertEqual(issues.codes(), {"V2-type"}, issues)

    def test_an_area_that_is_not_an_object_is_a_type_issue(self):
        issues = self.codes_after(lambda exam: exam["areas"].insert(0, "brojevi"))
        self.assertEqual(issues.codes(), {"V2-type"}, issues)
        self.assertEqual(issues[0].where, "areas[0]")

    def test_dates_may_name_the_days_of_the_test(self):
        issues = self.codes_after(lambda exam: exam.update(dates={"probni": "2027-03-19", "ispit": "2027-06-15"}))
        self.assertEqual(issues.codes(), set(), issues)

    def test_dates_of_wrong_shape_are_a_type_issue(self):
        for dates in ("2027-03-19", {"probni": 7}, {"probni": "19. 3. 2027."}, {"probni": ""}):
            with self.subTest(dates=dates):
                issues = self.codes_after(lambda exam: exam.update(dates=dates))
                self.assertEqual(issues.codes(), {"V2-type"}, issues)
                self.assertEqual(issues[0].where, "dates")

    def test_load_errors_come_first_and_exams_load_from_disk(self):
        import json as json_module
        import tempfile
        raw = helpers.fixture_raw()
        raw.exams = {self.EXAM_ID: self.exam_map()}
        with tempfile.TemporaryDirectory() as tmp:
            root = helpers.write_corpus(Path(tmp), raw)
            (root / "data" / "math" / "exam").mkdir(exist_ok=True)
            (root / "data" / "math" / "exam" / f"{self.EXAM_ID}.json").write_text(
                json_module.dumps(self.exam_map(), ensure_ascii=False), encoding="utf-8")
            (root / "data" / "math" / "exam" / "polomljen.json").write_text("[{", encoding="utf-8")
            issues = Issues()
            schema.run(Corpus.load("math", root=root), issues)
        self.assertEqual(issues.codes(), {"V1-json"}, issues)
        self.assertEqual(
            [(issue.code, issue.path) for issue in issues],
            [("V1-json", "data/math/exam/polomljen.json")],
        )


class ExamTasksTest(unittest.TestCase):
    """Rule V14 and the V2 fields of the exam-task files (``data/math/exam-tasks/*.json``)."""

    FILE_ID = "zavrsni-2026"
    PATH = "data/math/exam-tasks/zavrsni-2026.json"

    def codes_after(self, mutate=None):
        raw = helpers.fixture_raw()
        if mutate is not None:
            mutate(raw.exam_tasks[self.FILE_ID])
        issues = Issues()
        schema.run(Corpus.from_raw("math", raw), issues)
        return issues

    def test_the_fixture_file_is_clean(self):
        self.assertEqual(self.codes_after().codes(), set())

    def test_a_year_before_2011_is_reported(self):
        issues = self.codes_after(lambda record: record.update(year=2010))
        self.assertEqual(issues.codes(), {"V14-year"}, issues)
        self.assertEqual((issues[0].path, issues[0].where), (self.PATH, "year"))

    def test_year_that_is_not_an_integer_is_a_type_issue(self):
        for year in ("2026", 2026.0, None):
            with self.subTest(year=year):
                issues = self.codes_after(lambda record: record.update(year=year))
                self.assertEqual(issues.codes(), {"V2-type"}, issues)

    def test_a_source_that_is_not_https_is_reported(self):
        issues = self.codes_after(lambda record: record.update(source="http://ceo.edu.rs/test.pdf"))
        self.assertEqual(issues.codes(), {"V14-source-shape"}, issues)
        self.assertEqual(issues[0].where, "source")

    def test_a_source_missing_from_exam_sources_is_reported(self):
        issues = self.codes_after(lambda record: record.update(source="https://ceo.edu.rs/wp-content/uploads/2023/06/drugi-test.pdf"))
        self.assertEqual(issues.codes(), {"V14-source-unknown"}, issues)
        self.assertEqual(issues[0].where, "source")

    def test_a_source_that_matches_year_and_test_is_accepted(self):
        raw = helpers.fixture_raw()
        raw.sources["exam_sources"].append(
            {"exam": "zavrsni", "year": 2025, "test": "redovni", "url": "https://ceo.edu.rs/wp-content/uploads/2025/06/2025_Matematika_Srpski.pdf",
             "retrieved": "2026-12-07", "rule": "pointer", "evidence": "Zabrana umnožavanja na svakoj strani testa."}
        )
        raw.exam_tasks["zavrsni-2025"] = dict(fixture_data.EXAM_TASKS[self.FILE_ID], year=2025,
                                              source="https://ceo.edu.rs/wp-content/uploads/2025/06/2025_Matematika_Srpski.pdf")
        issues = Issues()
        schema.run(Corpus.from_raw("math", raw), issues)
        self.assertEqual(issues.codes(), set(), issues)

    def test_an_exam_source_must_say_why_only_a_pointer_is_kept(self):
        """O3: the legal basis of the pointer rule is recorded with every exam source, not only in _work/."""
        raw = helpers.fixture_raw()
        raw.sources["exam_sources"][0].pop("evidence")
        issues = Issues()
        schema.run(Corpus.from_raw("math", raw), issues)
        self.assertEqual(issues.codes(), {"V2-missing-field"}, issues)

    def test_an_exam_that_no_map_names_is_reported(self):
        issues = self.codes_after(lambda record: record.update(exam="zavrsni-2020"))
        self.assertEqual(issues.codes(), {"V14-exam-unknown"}, issues)
        self.assertEqual(issues[0].where, "exam")

    def test_an_area_outside_the_exam_map_is_reported(self):
        issues = self.codes_after(lambda record: record["tasks"][0].update(area="algebra"))
        self.assertEqual(issues.codes(), {"V14-area-unknown"}, issues)
        self.assertEqual((issues[0].where), "tasks[0]")

    def test_a_main_topic_outside_the_area_of_its_task_is_reported(self):
        issues = self.codes_after(lambda record: record["tasks"][1].update(topics=["mat-sabiranje-do-100", "mat-geometrijski-oblici"]))
        self.assertEqual(issues.codes(), {"V14-main-topic-area"}, issues)
        self.assertEqual(issues[0].where, "tasks[1]")

    def test_a_side_topic_may_come_from_another_area(self):
        issues = self.codes_after(lambda record: record["tasks"][0].update(topics=["mat-sabiranje-do-10", "mat-geometrijski-oblici"]))
        self.assertEqual(issues.codes(), set(), issues)

    def test_a_task_number_out_of_range_is_reported(self):
        for number in (0, 21):
            with self.subTest(number=number):
                issues = self.codes_after(lambda record: record["tasks"][0].update(task=number))
                self.assertEqual(issues.codes(), {"V14-task-range"}, issues)

    def test_the_same_test_mapped_in_two_files_is_reported(self):
        raw = helpers.fixture_raw()
        raw.exam_tasks["zavrsni-2026-kopija"] = copy.deepcopy(raw.exam_tasks[self.FILE_ID])
        issues = Issues()
        schema.run(Corpus.from_raw("math", raw), issues)
        self.assertEqual(issues.codes(), {"V14-test-duplicate"}, issues)
        self.assertEqual(issues[0].where, "zavrsni-2026-kopija", "the later file in id order is the copy")

    def test_the_same_year_in_another_variant_is_not_a_duplicate(self):
        raw = helpers.fixture_raw()
        raw.exam_tasks["zavrsni-2026-probni"] = dict(copy.deepcopy(raw.exam_tasks[self.FILE_ID]), test="probni")
        issues = Issues()
        schema.run(Corpus.from_raw("math", raw), issues)
        self.assertEqual(issues.codes(), set(), issues)

    def test_a_task_number_used_twice_is_reported(self):
        issues = self.codes_after(lambda record: record["tasks"][1].update(task=1))
        self.assertEqual(issues.codes(), {"V14-task-duplicate"}, issues)
        self.assertEqual(issues[0].where, "tasks[1]")

    def test_a_task_topic_that_does_not_exist_is_reported(self):
        issues = self.codes_after(lambda record: record["tasks"][0].update(topics=["mat-nepostoji"]))
        self.assertEqual(issues.codes(), {"V14-topic-unknown"}, issues)
        self.assertEqual(issues[0].where, "tasks[0]")

    def test_a_topic_listed_twice_in_one_task_is_reported(self):
        issues = self.codes_after(lambda record: record["tasks"][1].update(topics=["mat-geometrijski-oblici", "mat-geometrijski-oblici"]))
        self.assertEqual(issues.codes(), {"V14-topic-duplicate"}, issues)

    def test_topics_must_be_one_to_three_texts(self):
        for topics in ([], ["a", "b", "c", "d"], ["mat-sabiranje-do-10", 5]):
            with self.subTest(topics=topics):
                issues = self.codes_after(lambda record: record["tasks"][0].update(topics=topics))
                self.assertEqual(issues.codes(), {"V2-type"}, issues)

    def test_an_unknown_header_field_is_reported_by_name(self):
        issues = self.codes_after(lambda record: record.update(godina=2026))
        self.assertEqual(issues.codes(), {"V2-unknown-field"}, issues)
        self.assertEqual(issues[0].where, "godina")

    def test_a_missing_header_field_is_reported(self):
        issues = self.codes_after(lambda record: record.pop("test"))
        self.assertEqual(issues.codes(), {"V2-missing-field"}, issues)
        self.assertEqual(issues[0].where, self.FILE_ID)

    def test_tasks_that_is_not_a_list_is_a_type_issue(self):
        issues = self.codes_after(lambda record: record.update(tasks={"task": 1}))
        self.assertEqual(issues.codes(), {"V2-type"}, issues)

    def test_levels_come_from_the_official_scale(self):
        issues = self.codes_after(lambda record: record["tasks"][0].update(level="srednji"))
        self.assertEqual(issues.codes(), {"V4-enum"}, issues)
        issues = self.codes_after(lambda record: record["tasks"][0].update(level="medium"))
        self.assertEqual(issues.codes(), set(), issues)

    def test_a_task_that_is_not_an_object_is_a_type_issue(self):
        issues = self.codes_after(lambda record: record["tasks"].insert(0, 7))
        self.assertEqual(issues.codes(), {"V2-type"}, issues)
        self.assertEqual(issues[0].where, "tasks[0]")

    def test_exam_tasks_load_from_disk(self):
        import tempfile
        with tempfile.TemporaryDirectory() as tmp:
            root = helpers.write_corpus(Path(tmp), helpers.fixture_raw())
            corpus = Corpus.load("math", root=root)
        self.assertEqual(set(corpus.exam_tasks), {self.FILE_ID})
        self.assertEqual(corpus.exam_task_file[self.FILE_ID], self.PATH)


class ExamSourcesTest(unittest.TestCase):
    """The ``exam_sources`` list of ``data/curriculum/sources.json``: one pointer per exam test."""

    PATH = "data/curriculum/sources.json"

    def codes_after(self, mutate=None):
        raw = helpers.fixture_raw()
        if mutate is not None:
            mutate(raw.sources)
        issues = Issues()
        schema.run(Corpus.from_raw("math", raw), issues)
        return issues

    def test_the_fixture_sources_are_clean(self):
        self.assertEqual(self.codes_after().codes(), set())

    def test_an_url_that_is_not_https_is_reported(self):
        issues = self.codes_after(lambda sources: sources["exam_sources"][0].update(url="http://ceo.edu.rs/test.pdf"))
        self.assertEqual(issues.codes(), {"V14-url-shape"}, issues)
        self.assertEqual((issues[0].path, issues[0].where), (self.PATH, "exam_sources[0]"))

    def test_exam_sources_that_is_not_a_list_is_a_type_issue(self):
        issues = self.codes_after(lambda sources: sources.update(exam_sources={"url": "x"}))
        self.assertEqual(issues.codes(), {"V2-type"}, issues)
        self.assertEqual(issues[0].where, "exam_sources")

    def test_an_entry_that_is_not_an_object_is_a_type_issue(self):
        issues = self.codes_after(lambda sources: sources["exam_sources"].append("https://ceo.edu.rs/test.pdf"))
        self.assertEqual(issues.codes(), {"V2-type"}, issues)
        self.assertEqual(issues[0].where, "exam_sources[1]")

    def test_the_rule_names_the_pointer_only_basis(self):
        issues = self.codes_after(lambda sources: sources["exam_sources"][0].update(rule="verbatim"))
        self.assertEqual(issues.codes(), {"V4-enum"}, issues)
        issues = self.codes_after(lambda sources: sources["exam_sources"][0].update(rule="pointer"))
        self.assertEqual(issues.codes(), set(), issues)

    def test_without_exam_sources_a_pointer_cannot_be_verified(self):
        """Provenance is the point: an exam-task file whose pointer is not in the book is unknown."""
        issues = self.codes_after(lambda sources: sources.pop("exam_sources"))
        self.assertIn("V14-source-unknown", issues.codes())
        self.assertNotIn("V2-type", issues.codes(), issues)
