"""The blind pass: a sheet of questions without their answers, and the check of what the solver returned.

The sheet gives an independent solver only what a pupil sees. The solver answers
from the text alone and sends back, per question, its own answer and check, whether
exactly one answer is defensible, everything it had to assume, and a 0–3 rating of
how defensible each wrong option is. ``diff`` compares that with the bank; there is
no adjudication, any difference means the question is reworked. A check that reads
differently but computes the same number is not a difference: it is swapped for
the bank's own wording by :func:`accept_equivalent`, so the solver may phrase its
computation its own way.
"""

from __future__ import annotations

import importlib
import random

from . import answerscan, dsl, mathcheck
from .corpus import Corpus
from .report import questions_of_grade

LATIN, CYRILLIC = "lat", "cyr"
TRANSLIT_PACKAGE = "zg.translit"
TRANSLIT = TRANSLIT_PACKAGE + ".rules"
# Figure values that stay as written in Cyrillic: the sort of figure and the pictogram symbol.
# These are the keys the figure schema shares with ``zg.build.KEEP_KEYS``.
MACHINE_KEYS = frozenset({"kind", "symbol"})


def make_sheet(corpus: Corpus, grade: int, script: str = CYRILLIC, seed=None, only: set[str] | None = None) -> dict:
    """Every question of one grade as a pupil sees it, in a random order set by ``seed``.

    An item is ``{"id", "prompt", "figure", "choices": [{"id", "text"}]}`` and nothing
    else: no answer, check, explanation, level or topic. In Cyrillic every text goes
    through ``translit.rules.to_cyrillic``; ids stay as they are written. ``only``
    keeps just those question ids — the stale ones of a partial pass, say; ids that
    are not questions of the grade are ignored.
    """
    if script not in (LATIN, CYRILLIC):
        raise ValueError(f"nepoznato pismo: {script!r}")
    text = _cyrillic(corpus) if script == CYRILLIC else _unchanged
    questions = questions_of_grade(corpus, grade)
    if only is not None:
        questions = [question for question in questions if question.get("id") in only]
    items = [_item(question, text) for question in questions]
    random.Random(seed).shuffle(items)
    return {"grade": grade, "script": script, "items": items}


def split_sheet(sheet: dict, slices: int) -> list[dict]:
    """The sheet cut into ``slices`` contiguous parts, each keeping ``grade`` and ``script``.

    The parts cover the items in order and their sizes differ by at most one; the
    earlier parts carry the extra item when the count does not divide evenly. A
    part is a sheet of its own, so several solvers can work the same grade in
    parallel without seeing each other's questions.
    """
    if slices < 1:
        raise ValueError("broj delova mora biti najmanje 1")
    items = sheet["items"]
    base, extra = divmod(len(items), slices)
    parts = []
    start = 0
    for number in range(slices):
        size = base + (1 if number < extra else 0)
        parts.append({"grade": sheet["grade"], "script": sheet["script"], "items": list(items[start : start + size])})
        start += size
    return parts


def accept_equivalent(corpus: Corpus, answers: dict, hand: dict[str, str] | None = None) -> tuple[dict, list[str]]:
    """The answers with every check that computes the bank's value swapped for the bank's own check.

    A solver that writes ``(+ 7 8)`` where the bank has ``(+ 8 7)`` computed the
    same number: the entry is accepted and the copy carries the bank's wording, so
    ``diff`` sees no difference. A check that does not parse — ``(+ 2`` — or that
    computes another value is simply different, never an error. ``hand`` adds the
    checks a human has judged equivalent: it maps question id to the solver's
    wording that was blessed, and an entry is accepted when it carries exactly
    that check. The input ``answers`` is never mutated; the accepted ids come back
    in the file order of the questions.
    """
    hand = hand or {}
    fixed = dict(answers)
    accepted: list[str] = []
    for question_id, question in corpus.questions.items():
        entry = answers.get(question_id)
        if not isinstance(entry, dict) or not _other_check(question, entry):
            continue  # nothing to accept: no entry, or one that already reads like the bank's
        blessed = question_id in hand and _squeeze(hand[question_id]) == _squeeze(entry.get("check"))
        if blessed or _same_value(question, entry):
            fixed[question_id] = {**entry, "check": question.get("check")}
            accepted.append(question_id)
    return fixed, accepted


def _same_value(question: dict, entry: dict) -> bool:
    """True when both checks compute the same number; a check that does not parse is simply different."""
    bank, solver = _value(question.get("check")), _value(entry.get("check"))
    return bank is not None and solver is not None and bank == solver


def _value(check):
    """The number a check computes, or ``None`` when it is not a number.

    Read the way ``verify`` reads an option's text: first as an answer (``2{,}5``, ``1/2``, a mixed
    number), then as a computation (``dsl.parse`` + ``mathcheck.evaluate``). A choice question's check
    is the literal text of its right option, often a fraction in LaTeX (``\\frac{1}{2}``), which neither
    of those reads; such a text, and only such a text, is read by the scan's number reader. A text
    with a unit (``2 km``) is never reduced to its number: ``2 km`` and ``2 m`` are different answers.
    Never ``eval``.
    """
    text = _squeeze(check).replace("$", "")
    try:
        value = mathcheck._option_value(text)
        if value is not None:
            return value
        if any(command in text for command in ("\\frac", "\\dfrac", "\\tfrac")):
            numbers = answerscan.numbers_in(f"${text}$")
            if len(numbers) == 1:
                return numbers[0]
    except (ValueError, ArithmeticError, TypeError):
        pass
    return None


def diff(corpus: Corpus, grade: int, answers: dict, only: set[str] | None = None) -> list[dict]:
    """The questions of one grade on which the blind solver's answer differs from the bank.

    ``answers`` maps question id to ``{"answer": str, "check": str, "unique": bool,
    "assumptions": [str], "distractors": {option id: 0–3}}``. The result is
    ``[{"id", "reasons"}]`` in file order. A reason is ``missing`` (no entry, or one
    that is not an object), ``answer`` (another text), ``check`` (another expression,
    whitespace aside), ``unique`` (anything but exactly ``True``), ``assumptions``
    (not empty) or ``distractor`` (a wrong option rated 2 or 3, a wrong option with
    no rating at all, or a rating of something that is not a wrong option). An
    answered id that is not a question of the grade is reported with the reason
    ``unknown``, after the questions, in the order the answers name it — never
    silently dropped. ``only`` names the only questions to check (the stale ones
    of a partial pass); the rest are skipped, neither missing nor failing.
    """
    failures = []
    grade_ids = set()
    for question in questions_of_grade(corpus, grade):
        question_id = question.get("id")
        grade_ids.add(question_id)
        if only is not None and question_id not in only:
            continue
        entry = answers.get(question_id)
        if not isinstance(entry, dict):
            failures.append({"id": question_id, "reasons": ["missing"]})
            continue
        reasons = [reason for reason, fails in _CHECKS if fails(question, entry)]
        if reasons:
            failures.append({"id": question_id, "reasons": reasons})
    failures.extend({"id": question_id, "reasons": ["unknown"]} for question_id in answers if question_id not in grade_ids)
    return failures


def _other_answer(question: dict, entry: dict) -> bool:
    """Another answer: by value when both are numbers (as the site compares a typed answer), else by text.

    The bank's answer is read as data (a dot is always the decimal point: ``2.875``), the solver's
    as a pupil types it (``2,875``; a dot before exactly three digits separates thousands), so a
    solver who writes ``2875`` for ``2.875`` gives another answer.
    """
    bank, solver = str(question.get("answer")).strip(), str(entry.get("answer")).strip()
    if bank == solver:
        return False
    expected = mathcheck.parse_answer(_plain(bank), canonical=True)
    return not (expected is not None and expected == mathcheck.parse_answer(_plain(solver)))


def _plain(answer: str) -> str:
    return answer.strip().replace("$", "").replace("{,}", ",")


def _other_check(question: dict, entry: dict) -> bool:
    # The dollar signs a formula wears in the bank are not part of the check: a word choice that reads
    # ``novčanica od $50$ dinara`` is answered ``novčanica od 50 dinara``.
    return _squeeze(entry.get("check")).replace("$", "") != _squeeze(question.get("check")).replace("$", "")


def _not_unique(question: dict, entry: dict) -> bool:
    return entry.get("unique") is not True


def _assumed_something(question: dict, entry: dict) -> bool:
    return bool(entry.get("assumptions"))


def _cued_option(question: dict, entry: dict) -> bool:
    wrong = {
        choice.get("id") for choice in question.get("choices") or [] if choice.get("id") != question.get("answer")
    }
    ratings = entry.get("distractors") or {}
    if not isinstance(ratings, dict):
        return True  # not ratings by option id at all
    return any(option_id not in wrong or _defensible(rating) for option_id, rating in ratings.items()) or any(
        option_id not in ratings for option_id in wrong
    )


# What makes a question fail, in the order the reasons are reported.
_CHECKS = (
    ("answer", _other_answer),
    ("check", _other_check),
    ("unique", _not_unique),
    ("assumptions", _assumed_something),
    ("distractor", _cued_option),
)


def _defensible(rating) -> bool:
    """A rating of 2 or 3 on the 0–3 scale, written as a number or as digits."""
    if isinstance(rating, str):
        try:
            rating = float(rating)
        except ValueError:
            return False
    return isinstance(rating, (int, float)) and rating >= 2


def _squeeze(value) -> str:
    """Text with every run of whitespace reduced to one space and nothing around it."""
    return " ".join(str(value).split())


def _text(value) -> str:
    return value if isinstance(value, str) else ""


def _item(question: dict, text) -> dict:
    figure = question.get("figure")
    return {
        "id": question.get("id"),
        "prompt": text(_text(question.get("prompt"))),
        "figure": None if figure is None else _figure(figure, text),
        "choices": [{"id": choice.get("id"), "text": text(_text(choice.get("text")))} for choice in question.get("choices") or []],
    }


def _figure(figure, text):
    """A copy of the figure declaration with its strings passed through ``text``.

    ``MACHINE_KEYS`` are left alone, as the built site leaves them: code reads
    those values, people never do.
    """
    if isinstance(figure, dict):
        return {key: item if key in MACHINE_KEYS else _figure(item, text) for key, item in figure.items()}
    if isinstance(figure, list):
        return [_figure(item, text) for item in figure]
    return text(figure) if isinstance(figure, str) else figure


def _unchanged(value: str) -> str:
    return value


def _cyrillic(corpus: Corpus):
    """``to_cyrillic`` bound to the corpus digraph lexicon, imported only when a Cyrillic sheet is asked for.

    The lexicon decides how a word with ``lj``, ``nj`` or ``dž`` is spelled; the
    sheet gets the same one the built site does, so the solver reads what pupils read.
    """
    try:
        rules = importlib.import_module(TRANSLIT)
    except ModuleNotFoundError as exc:
        missing = exc.name or ""
        if missing == TRANSLIT_PACKAGE or missing.startswith(TRANSLIT_PACKAGE + "."):
            raise RuntimeError("translit nije dostupan") from None
        raise
    return lambda value: rules.to_cyrillic(value, corpus.lexicon)
