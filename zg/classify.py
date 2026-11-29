"""The blind classifier: a sheet of unlabelled questions and the check of the labels a reader gave them.

The sheet shows an independent reader only what a pupil sees, plus a catalogue of every topic up to the
grade. The reader names, for each question, the topic it tests, its level and the lowest grade that
understands its wording. ``diff`` compares that with the bank: a question whose topic, level or grade
the reader cannot see from the text alone is reworked, because the labels then rest on the author's word.
"""

from __future__ import annotations

import random

from . import blind
from .corpus import Corpus
from .report import questions_of_grade

LEVELS = ("basic", "standard")
GRADES = range(1, 9)


def make_sheet(corpus: Corpus, grade: int, script: str = blind.CYRILLIC, seed=None) -> dict:
    """Every question of one grade without its labels, and every topic up to the grade, in ``script``.

    Items are as in ``blind.make_sheet``. ``catalog`` holds each topic with ``grade <= grade`` as
    ``{"id", "grade", "name", "summary"}`` in file order, so the reader can name a topic by its id.
    """
    sheet = blind.make_sheet(corpus, grade, script=script, seed=seed)
    text = _text_function(corpus, script)
    catalog = [
        {"id": topic["id"], "grade": topic["grade"], "name": text(topic["name"]), "summary": text(topic.get("summary") or "")}
        for topic in corpus.topic_list
        if isinstance(topic, dict) and isinstance(topic.get("grade"), int) and topic["grade"] <= grade
    ]
    return {"grade": sheet["grade"], "script": sheet["script"], "catalog": catalog, "items": sheet["items"]}


def diff(corpus: Corpus, grade: int, answers: dict) -> list[dict]:
    """The questions of one grade whose labels the reader did not reproduce.

    ``answers`` maps question id to ``{"topic": str, "level": "basic"|"standard", "grade": int}``.
    The result is ``[{"id", "reasons"}]`` in file order, then every answered id that is not a question
    of the grade. A reason is ``missing`` (no entry, or one that is not an object), ``topic`` (another
    id), ``level`` (another level), ``grade`` (not an integer 1–8, or above the grade of the topic)
    or ``unknown``.
    """
    failures = []
    for question in questions_of_grade(corpus, grade):
        question_id = question.get("id")
        entry = answers.get(question_id)
        if not isinstance(entry, dict):
            failures.append({"id": question_id, "reasons": ["missing"]})
            continue
        reasons = [reason for reason, fails in _CHECKS if fails(corpus, question, entry)]
        if reasons:
            failures.append({"id": question_id, "reasons": reasons})
    known = set(corpus.questions)
    for question_id in answers:
        if question_id not in known:
            failures.append({"id": question_id, "reasons": ["unknown"]})
    return failures


def _other_topic(corpus: Corpus, question: dict, entry: dict) -> bool:
    return entry.get("topic") != question.get("topic")


def _other_level(corpus: Corpus, question: dict, entry: dict) -> bool:
    return entry.get("level") != question.get("level")


def _grade_not_understood(corpus: Corpus, question: dict, entry: dict) -> bool:
    lowest = entry.get("grade")
    if isinstance(lowest, bool) or not isinstance(lowest, int) or lowest not in GRADES:
        return True
    topic = corpus.topics.get(question.get("topic"))
    topic_grade = topic.get("grade") if isinstance(topic, dict) else None
    return not isinstance(topic_grade, int) or lowest > topic_grade


# What makes a question fail, in the order the reasons are reported.
_CHECKS = (
    ("topic", _other_topic),
    ("level", _other_level),
    ("grade", _grade_not_understood),
)


def _text_function(corpus: Corpus, script: str):
    if script == blind.CYRILLIC:
        return blind._cyrillic(corpus)
    return blind._unchanged
