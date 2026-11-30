import copy
import importlib.util
import sys
import types
import unittest
import unicodedata
from unittest import mock

from zg import blind
from zg.corpus import Corpus
from tests import helpers

TRANSLIT = "zg.translit.rules"
FORBIDDEN = {"answer", "check", "explanation", "level", "topic", "points_to", "round_to"}
NUMERIC = "mat-sabiranje-do-20-q3"
CHOICE = "mat-geometrijski-oblici-q1"  # four options, the correct one is "b"


def grade_questions(corpus, grade):
    return [q for q in corpus.question_list if corpus.topics[q["topic"]]["grade"] == grade]


def solver_entry(question):
    """A perfect blind-solver entry for one question, built straight from the bank."""
    return {
        "answer": question["answer"],
        "check": question["check"],
        "unique": True,
        "assumptions": [],
        "distractors": {c["id"]: 0 for c in question.get("choices", []) if c["id"] != question["answer"]},
    }


def all_correct_answers(corpus, grade):
    """What a flawless solver returns for a whole grade: the bank's own answers and checks."""
    return {q["id"]: solver_entry(q) for q in grade_questions(corpus, grade)}


def clean_answers(corpus, grade):
    """What a perfect blind solver returns: the bank's own answer and check, nothing assumed, no cue."""
    return all_correct_answers(corpus, grade)


def all_keys(node):
    if isinstance(node, dict):
        return set(node).union(*(all_keys(value) for value in node.values()))
    if isinstance(node, list):
        return set().union(*(all_keys(value) for value in node))
    return set()


def letters(text, script):
    return {char for char in text if char.isalpha() and unicodedata.name(char).startswith(script)}


def translit_available():
    try:
        return importlib.util.find_spec(TRANSLIT) is not None
    except (ImportError, ValueError):
        return False


class SheetTest(unittest.TestCase):
    def setUp(self):
        self.corpus = helpers.fixture_corpus()
        self.bank = self.corpus.questions

    def test_latin_sheet_shows_only_what_a_pupil_sees(self):
        sheet = blind.make_sheet(self.corpus, 1, script="lat", seed=7)
        self.assertEqual(set(sheet), {"grade", "script", "items"})
        self.assertEqual((sheet["grade"], sheet["script"]), (1, "lat"))
        self.assertEqual({item["id"] for item in sheet["items"]}, {q["id"] for q in grade_questions(self.corpus, 1)})
        for item in sheet["items"]:
            self.assertEqual(set(item), {"id", "prompt", "figure", "choices"})
            self.assertIsNone(item["figure"])
            self.assertEqual(item["prompt"], self.bank[item["id"]]["prompt"])
            self.assertEqual(item["choices"], [{"id": c["id"], "text": c["text"]} for c in self.bank[item["id"]].get("choices", [])])
            for choice in item["choices"]:
                self.assertEqual(set(choice), {"id", "text"})
        self.assertEqual(all_keys(sheet) & FORBIDDEN, set())

    def test_order_is_random_and_reproducible_from_the_seed(self):
        file_order = [q["id"] for q in grade_questions(self.corpus, 1)]
        seeded = blind.make_sheet(self.corpus, 1, script="lat", seed=3)
        again = blind.make_sheet(self.corpus, 1, script="lat", seed=3)
        other = blind.make_sheet(self.corpus, 1, script="lat", seed=4)
        self.assertEqual(seeded, again)
        self.assertNotEqual([item["id"] for item in seeded["items"]], file_order)
        self.assertNotEqual([item["id"] for item in seeded["items"]], [item["id"] for item in other["items"]])
        self.assertEqual(sorted(item["id"] for item in seeded["items"]), sorted(file_order))

    def test_each_grade_gets_only_its_own_questions(self):
        sheet = blind.make_sheet(self.corpus, 2, script="lat", seed=1)
        self.assertEqual(len(sheet["items"]), 16)
        for item in sheet["items"]:
            self.assertEqual(self.corpus.topics[self.bank[item["id"]]["topic"]]["grade"], 2)
        self.assertEqual(blind.make_sheet(self.corpus, 3, script="lat")["items"], [])

    def test_figure_is_a_copy_of_the_declaration(self):
        figure = {"kind": "numberline", "alt": "Brojevna prava od 0 do 10", "min": 0, "max": 10, "ticks": [6]}
        self.bank["mat-brojevi-do-10-q1"]["figure"] = figure
        sheet = blind.make_sheet(self.corpus, 1, script="lat", seed=0)
        item = next(item for item in sheet["items"] if item["id"] == "mat-brojevi-do-10-q1")
        self.assertEqual(item["figure"], figure)
        self.assertIsNot(item["figure"], figure)
        item["figure"]["ticks"].append(7)
        self.assertEqual(figure["ticks"], [6])

    def test_unknown_script_is_refused(self):
        with self.assertRaises(ValueError):
            blind.make_sheet(self.corpus, 1, script="cir")

    def test_only_limits_sheet(self):
        sheet = blind.make_sheet(self.corpus, 1, script="lat", seed=1, only={"mat-sabiranje-do-10-q1"})
        self.assertEqual([item["id"] for item in sheet["items"]], ["mat-sabiranje-do-10-q1"])

    def test_split_sizes(self):
        sheet = {"grade": 1, "script": "lat", "items": [{"id": str(i)} for i in range(10)]}
        parts = blind.split_sheet(sheet, 3)
        self.assertEqual([len(p["items"]) for p in parts], [4, 3, 3])
        self.assertEqual([i["id"] for p in parts for i in p["items"]], [str(i) for i in range(10)])

    def test_split_keeps_the_grade_and_the_script(self):
        sheet = {"grade": 2, "script": "cyr", "items": [{"id": "a"}, {"id": "b"}]}
        self.assertEqual(blind.split_sheet(sheet, 2), [
            {"grade": 2, "script": "cyr", "items": [{"id": "a"}]},
            {"grade": 2, "script": "cyr", "items": [{"id": "b"}]},
        ])

    def test_split_refuses_a_non_positive_count(self):
        with self.assertRaises(ValueError):
            blind.split_sheet({"grade": 1, "script": "lat", "items": []}, 0)

    def test_cyrillic_sheet_needs_the_translit_module(self):
        with mock.patch.dict(sys.modules, {TRANSLIT: None}):
            with self.assertRaisesRegex(RuntimeError, "translit nije dostupan"):
                blind.make_sheet(self.corpus, 1)

    def test_cyrillic_sheet_transliterates_text_and_leaves_ids(self):
        fake = types.ModuleType(TRANSLIT)
        lexicons = []

        def shout(text, lexicon=None):  # any text transform will do: we only check where it is applied
            lexicons.append(lexicon)
            return text.upper()

        fake.to_cyrillic = shout
        figure = {"kind": "pictogram", "alt": "Prava od 0 do 10", "symbol": "ab", "items": [{"label": "polovina", "count": 1}]}
        self.bank["mat-brojevi-do-10-q1"]["figure"] = figure
        before = copy.deepcopy(self.corpus.question_list)
        with mock.patch.dict(sys.modules, {TRANSLIT: fake}):
            sheet = blind.make_sheet(self.corpus, 1, seed=5)
        items = {item["id"]: item for item in sheet["items"]}
        self.assertEqual(sheet["script"], "cyr")
        self.assertEqual(items["mat-brojevi-do-10-q1"]["prompt"], self.bank["mat-brojevi-do-10-q1"]["prompt"].upper())
        # what the site keeps in Latin because code reads it: kind, the pictogram symbol
        self.assertEqual(
            items["mat-brojevi-do-10-q1"]["figure"],
            {"kind": "pictogram", "alt": "PRAVA OD 0 DO 10", "symbol": "ab", "items": [{"label": "POLOVINA", "count": 1}]},
        )
        # the corpus digraph lexicon travels with every text, exactly as it does in the built site
        self.assertTrue(lexicons)
        self.assertTrue(all(handed is self.corpus.lexicon for handed in lexicons))
        self.assertEqual(
            items[CHOICE]["choices"],
            [{"id": "a", "text": "KVADRAT"}, {"id": "b", "text": "TROUGAO"}, {"id": "c", "text": "KRUG"}, {"id": "d", "text": "PRAVOUGAONIK"}],
        )
        self.assertEqual(all_keys(sheet) & FORBIDDEN, set())
        self.assertEqual(self.corpus.question_list, before)

    @unittest.skipUnless(translit_available(), "translit nije dostupan")
    def test_cyrillic_sheet_is_in_cyrillic(self):
        sheet = blind.make_sheet(self.corpus, 1, script="cyr", seed=0)
        items = {item["id"]: item for item in sheet["items"]}
        # A prompt whose only `$…$` spans hold digits: nothing Latin is left to protect.
        prompt = items["mat-sabiranje-do-10-q3"]["prompt"]
        self.assertEqual(letters(prompt, "LATIN"), set())
        self.assertTrue(letters(prompt, "CYRILLIC"))
        option = items[CHOICE]["choices"][1]["text"]
        self.assertEqual(letters(option, "LATIN"), set())
        self.assertEqual(len(letters(option, "CYRILLIC")), len(letters("trougao", "LATIN")))

    @unittest.skipUnless(translit_available(), "translit nije dostupan")
    def test_cyrillic_sheet_spells_digraph_words_as_the_site_does(self):
        from zg.translit import rules

        prompt = "Šta je injekcija?"  # the fixture lexicon splits this n|j
        self.assertEqual(self.corpus.lexicon.get("injekcija"), "split:n|j")
        self.bank["mat-brojevi-do-10-q1"]["prompt"] = prompt
        sheet = blind.make_sheet(self.corpus, 1, seed=0)
        shown = next(item["prompt"] for item in sheet["items"] if item["id"] == "mat-brojevi-do-10-q1")
        self.assertEqual(shown, rules.to_cyrillic(prompt, self.corpus.lexicon))
        self.assertNotEqual(shown, rules.to_cyrillic(prompt))  # without the lexicon the word is spelled another way


class AcceptEquivalentTest(unittest.TestCase):
    def setUp(self):
        self.corpus = helpers.fixture_corpus()

    def test_equivalent_check_accepted(self):
        q = self.corpus.questions["mat-sabiranje-do-20-q3"]  # check "(+ 8 7)"
        answers = {q["id"]: {**solver_entry(q), "check": "(+ 7 8)"}}
        fixed, accepted = blind.accept_equivalent(self.corpus, answers)
        self.assertEqual(accepted, [q["id"]])
        self.assertEqual(fixed[q["id"]]["check"], q["check"])
        self.assertEqual(answers[q["id"]]["check"], "(+ 7 8)")  # input untouched

    def test_unparsable_check_not_accepted(self):
        q = self.corpus.questions["mat-sabiranje-do-20-q3"]
        answers = {q["id"]: {**solver_entry(q), "check": "(+ 2"}}
        self.assertEqual(blind.accept_equivalent(self.corpus, answers)[1], [])

    def test_option_text_in_latex_is_compared_by_value(self):
        # A choice question's check is the literal text of the right option; a solver who writes the
        # computation instead must be accepted when the values agree, as `verify` reads option texts.
        raw = helpers.fixture_raw()
        choice = next(x for x in raw.questions[1] if x["id"] == "mat-geometrijski-oblici-q1")
        choice["choices"] = [{"id": "a", "text": "$\\frac{1}{2}$"}, {"id": "b", "text": "$\\frac{3}{8}$"}, {"id": "c", "text": "$\\frac{2}{8}$"}]
        choice["answer"], choice["check"] = "b", "\\frac{3}{8}"
        corpus = Corpus.from_raw("math", raw)
        question = corpus.questions["mat-geometrijski-oblici-q1"]
        entry = {**solver_entry(question), "check": "(/ 3 8)"}
        self.assertEqual(blind.accept_equivalent(corpus, {question["id"]: entry}), ({question["id"]: {**entry, "check": "\\frac{3}{8}"}}, [question["id"]]))
        self.assertEqual(blind.accept_equivalent(corpus, {question["id"]: {**entry, "check": "(/ 1 2)"}})[1], [])

    def test_a_different_value_is_not_accepted(self):
        q = self.corpus.questions["mat-sabiranje-do-20-q3"]
        answers = {q["id"]: {**solver_entry(q), "check": "(+ 8 8)"}}
        fixed, accepted = blind.accept_equivalent(self.corpus, answers)
        self.assertEqual((accepted, fixed[q["id"]]["check"]), ([], "(+ 8 8)"))

    def test_a_check_that_already_reads_like_the_banks_is_not_reported(self):
        answers = all_correct_answers(self.corpus, 1)
        self.assertEqual(blind.accept_equivalent(self.corpus, answers), (answers, []))

    def test_hand_accepted_check_gets_the_banks_check(self):
        q = self.corpus.questions[CHOICE]  # a word check: "trougao"
        answers = {q["id"]: {**solver_entry(q), "check": "trokut"}}
        fixed, accepted = blind.accept_equivalent(self.corpus, answers, hand={q["id"]: "trokut"})
        self.assertEqual(accepted, [q["id"]])
        self.assertEqual(fixed[q["id"]]["check"], q["check"])

    def test_hand_entry_for_another_check_does_not_accept(self):
        q = self.corpus.questions[CHOICE]
        answers = {q["id"]: {**solver_entry(q), "check": "trokut"}}
        fixed, accepted = blind.accept_equivalent(self.corpus, answers, hand={q["id"]: "nešto treće"})
        self.assertEqual((accepted, fixed[q["id"]]["check"]), ([], "trokut"))

    def test_hand_whitespace_is_squeezed_like_the_entry(self):
        q = self.corpus.questions[CHOICE]
        answers = {q["id"]: {**solver_entry(q), "check": "  trokut  "}}
        fixed, accepted = blind.accept_equivalent(self.corpus, answers, hand={q["id"]: "trokut"})
        self.assertEqual(accepted, [q["id"]])

    def test_accepted_ids_keep_the_file_order_of_the_questions(self):
        answers = all_correct_answers(self.corpus, 1)
        answers["mat-sabiranje-do-10-q1"]["check"] = "(+ 4 3)"  # file order: q1 before q3
        answers["mat-sabiranje-do-20-q3"]["check"] = "(+ 7 8)"
        self.assertEqual(blind.accept_equivalent(self.corpus, answers)[1], ["mat-sabiranje-do-10-q1", "mat-sabiranje-do-20-q3"])

    def test_missing_or_broken_entries_are_left_alone(self):
        answers = {"mat-sabiranje-do-20-q3": None, "mat-nema-q9": {"check": "(+ 7 8)"}}
        self.assertEqual(blind.accept_equivalent(self.corpus, answers), (answers, []))


class DiffTest(unittest.TestCase):
    def setUp(self):
        self.corpus = helpers.fixture_corpus()
        self.answers = clean_answers(self.corpus, 1)

    def diff(self):
        return blind.diff(self.corpus, 1, self.answers)

    def test_clean_answer_set_passes(self):
        for grade in (1, 2):
            self.assertEqual(blind.diff(self.corpus, grade, clean_answers(self.corpus, grade)), [])

    def test_wrong_answer_fails(self):
        self.answers[NUMERIC]["answer"] = "16"
        self.assertEqual(self.diff(), [{"id": NUMERIC, "reasons": ["answer"]}])

    def test_answers_are_compared_as_stripped_text(self):
        self.answers[NUMERIC]["answer"] = " 15 "
        self.assertEqual(self.diff(), [])
        self.answers[NUMERIC]["answer"] = 15
        self.assertEqual(self.diff(), [])

    def test_answers_are_compared_by_value_when_both_are_numbers(self):
        # A pupil's typed answer is compared by value on the site; a solver who writes 30/2 for 15 is right.
        self.answers[NUMERIC]["answer"] = "30/2"
        self.assertEqual(self.diff(), [])
        self.answers[NUMERIC]["answer"] = "14{,}999"
        self.assertEqual(self.diff(), [{"id": NUMERIC, "reasons": ["answer"]}])
        self.answers[NUMERIC]["answer"] = "15,0"
        self.assertEqual(self.diff(), [])  # the Serbian decimal comma reads like the dot

    def test_the_bank_answer_is_read_as_data_not_as_typed(self):
        # In the bank a dot is the decimal point: 2.875 is two and seven eighths, never 2875.
        self.corpus.questions[NUMERIC]["answer"] = "2.875"
        for same in ("2.875", "2,875", "$2{,}875$", "23/8", "2 7/8"):
            self.answers[NUMERIC]["answer"] = same
            self.assertEqual(self.diff(), [], same)
        self.answers[NUMERIC]["answer"] = "2875"
        self.assertEqual(self.diff(), [{"id": NUMERIC, "reasons": ["answer"]}])

    def test_own_check_must_match(self):
        self.answers[NUMERIC]["check"] = "(+ 8 6)"
        self.assertEqual(self.diff(), [{"id": NUMERIC, "reasons": ["check"]}])

    def test_check_ignores_whitespace(self):
        self.answers[NUMERIC]["check"] = "\t(+   8\n7) "
        self.assertEqual(self.diff(), [])

    def test_check_ignores_the_dollar_signs_of_a_formula(self):
        # a word choice that reads „novčanica od $50$ dinara“ is answered „novčanica od 50 dinara“
        question = next(q for q in self.corpus.question_list if q["id"] == CHOICE)
        right = next(choice for choice in question["choices"] if choice["id"] == question["answer"])
        right["text"] = question["check"] = "novčanica od $50$ dinara"
        self.answers[CHOICE]["check"] = "novčanica od 50 dinara"
        self.assertEqual(self.diff(), [])
        self.answers[CHOICE]["check"] = "novčanica od 40 dinara"
        self.assertEqual(self.diff(), [{"id": CHOICE, "reasons": ["check"]}])

    def test_unique_must_be_exactly_true(self):
        for value in (False, 1, "true", None):
            self.answers[NUMERIC]["unique"] = value
            self.assertEqual(self.diff(), [{"id": NUMERIC, "reasons": ["unique"]}], value)

    def test_assumptions_must_be_empty(self):
        self.answers[NUMERIC]["assumptions"] = ["Pretpostavljam da su kuvanice cele."]
        self.assertEqual(self.diff(), [{"id": NUMERIC, "reasons": ["assumptions"]}])

    def test_defensible_distractor_fails(self):
        self.answers[CHOICE]["distractors"]["a"] = 2
        self.assertEqual(self.diff(), [{"id": CHOICE, "reasons": ["distractor"]}])
        self.answers[CHOICE]["distractors"]["a"] = 0
        self.answers[CHOICE]["distractors"]["d"] = 3
        self.assertEqual(self.diff(), [{"id": CHOICE, "reasons": ["distractor"]}])
        self.answers[CHOICE]["distractors"]["d"] = 1
        self.assertEqual(self.diff(), [])

    def test_rating_of_something_that_is_not_a_wrong_option_fails(self):
        self.answers[CHOICE]["distractors"]["b"] = 0  # the correct option
        self.assertEqual(self.diff(), [{"id": CHOICE, "reasons": ["distractor"]}])
        del self.answers[CHOICE]["distractors"]["b"]
        self.answers[CHOICE]["distractors"]["z"] = 0  # no such option
        self.assertEqual(self.diff(), [{"id": CHOICE, "reasons": ["distractor"]}])
        del self.answers[CHOICE]["distractors"]["z"]
        self.answers[NUMERIC]["distractors"]["a"] = 0  # a typed-number question has no options
        self.assertEqual(self.diff(), [{"id": NUMERIC, "reasons": ["distractor"]}])

    def test_missing_entry_fails(self):
        del self.answers[NUMERIC]
        self.assertEqual(self.diff(), [{"id": NUMERIC, "reasons": ["missing"]}])
        self.answers[NUMERIC] = None
        self.assertEqual(self.diff(), [{"id": NUMERIC, "reasons": ["missing"]}])
    def test_an_empty_object_counts_its_missing_fields(self):
        self.answers[NUMERIC] = {}
        self.assertEqual(self.diff(), [{"id": NUMERIC, "reasons": ["answer", "check", "unique"]}])

    def test_unknown_id_reported(self):
        failures = blind.diff(self.corpus, 1, {**all_correct_answers(self.corpus, 1), "mat-nema-q9": {"answer": "1"}})
        self.assertIn({"id": "mat-nema-q9", "reasons": ["unknown"]}, failures)

    def test_entries_outside_the_grade_are_reported_not_dropped(self):
        # answers of grade 1 diffed against grade 2: every grade-2 question is missing,
        # every answered grade-1 id is reported as unknown, after them, in the answers' order
        missing = [{"id": q["id"], "reasons": ["missing"]} for q in grade_questions(self.corpus, 2)]
        unknown = [{"id": q["id"], "reasons": ["unknown"]} for q in grade_questions(self.corpus, 1)]
        self.assertEqual(blind.diff(self.corpus, 2, self.answers), missing + unknown)
        answers = clean_answers(self.corpus, 2)
        answers[NUMERIC] = None  # an entry for a question of another grade is still only unknown
        mine = [failure for failure in blind.diff(self.corpus, 2, answers) if failure["id"] == NUMERIC]
        self.assertEqual(mine, [{"id": NUMERIC, "reasons": ["unknown"]}])

    def test_only_limits_which_questions_are_checked(self):
        self.answers[NUMERIC]["unique"] = False
        self.assertEqual(blind.diff(self.corpus, 1, self.answers, only={NUMERIC}), [{"id": NUMERIC, "reasons": ["unique"]}])
        # the other questions are neither missing nor failing: the pass asked only about one

    def test_only_does_not_hide_ids_outside_the_grade(self):
        answers = {NUMERIC: self.answers[NUMERIC], "mat-nema-q9": {"answer": "1"}}
        self.assertEqual(blind.diff(self.corpus, 1, answers, only={NUMERIC}), [{"id": "mat-nema-q9", "reasons": ["unknown"]}])

    def test_every_reason_of_one_question_is_reported_in_order(self):
        self.answers[CHOICE].update(answer="a", check="kvadrat", unique=False, assumptions=["nešto"], distractors={"a": 3, "c": 0, "d": 0})
        self.assertEqual(self.diff(), [{"id": CHOICE, "reasons": ["answer", "check", "unique", "assumptions", "distractor"]}])

    def test_failures_keep_the_file_order_of_the_questions(self):
        for question_id in ("mat-geometrijski-oblici-q2", "mat-brojevi-do-10-q4", NUMERIC):
            self.answers[question_id]["unique"] = False
        self.assertEqual([failure["id"] for failure in self.diff()], ["mat-brojevi-do-10-q4", NUMERIC, "mat-geometrijski-oblici-q2"])

    def test_diff_changes_nothing(self):
        self.answers[NUMERIC]["unique"] = False
        before = copy.deepcopy((self.corpus.question_list, self.answers))
        self.assertEqual([failure["id"] for failure in self.diff()], [NUMERIC])
        self.assertEqual((self.corpus.question_list, self.answers), before)


class EveryDistractorRatedTest(unittest.TestCase):
    def setUp(self):
        self.corpus = helpers.fixture_corpus()
        self.question = helpers.question(helpers.fixture_raw(), "mat-poredjenje-do-100-q3")
        self.choices = self.corpus.questions["mat-poredjenje-do-100-q3"]["choices"]

    def codes(self, mutate):
        answers = clean_answers(self.corpus, 2)
        mutate(answers["mat-poredjenje-do-100-q3"])
        return blind.diff(self.corpus, 2, answers)

    def test_a_clean_sheet_passes(self):
        self.assertEqual(self.codes(lambda entry: None), [])

    def test_a_wrong_option_without_a_rating_fails(self):
        wrong = [choice["id"] for choice in self.choices if choice["id"] != "b"]
        failures = self.codes(lambda entry: entry["distractors"].pop(wrong[0]))
        self.assertEqual([failure["reasons"] for failure in failures], [["distractor"]])

    def test_no_ratings_at_all_fails(self):
        failures = self.codes(lambda entry: entry.update({"distractors": {}}))
        self.assertEqual([failure["reasons"] for failure in failures], [["distractor"]])

    def test_a_numeric_question_needs_no_ratings(self):
        answers = clean_answers(self.corpus, 2)
        answers["mat-poredjenje-do-100-q1"]["distractors"] = {}
        self.assertEqual(blind.diff(self.corpus, 2, answers), [])
