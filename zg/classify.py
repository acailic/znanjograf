"""The blind classifier: a sheet of unlabelled questions and the check of the labels a reader gave them.

The sheet shows an independent reader only what a pupil sees, plus a catalogue of every topic up to the
grade. The reader names, for each question, the topic it tests, its level and the lowest grade that
understands its wording. ``diff`` compares that with the bank: a question whose topic, level or grade
the reader cannot see from the text alone is reworked, because the labels then rest on the author's word.
"""

from __future__ import annotations

import random
from pathlib import Path

from . import blind, jsonio, paths
from .corpus import Corpus
from .report import questions_of_grade

LEVELS = ("basic", "standard")
GRADES = range(1, 9)
AllowedNeighborPairs = set[tuple[str, str]]


def load_allowed_neighbors(corpus: Corpus, path: Path | str | None = None) -> AllowedNeighborPairs:
    """Load the reviewed, pair-specific topic overlaps; a missing file means no exceptions."""
    path = paths.classify_neighbors_file(corpus.root) if path is None else Path(path)
    if not path.exists():
        return set()
    raw = jsonio.load(path)
    if not isinstance(raw, list):
        raise ValueError(f"{path}: očekuje se niz dozvoljenih susednih tema")

    known_topics = set(corpus.topics)
    known_outcomes = {outcome_id for edition in corpus.editions.values() for outcome_id in edition.outcomes}
    pairs: AllowedNeighborPairs = set()
    expected_fields = {"topics", "reason", "curriculum_outcomes"}
    for index, record in enumerate(raw, start=1):
        where = f"{path}: zapis {index}"
        if not isinstance(record, dict) or set(record) != expected_fields:
            raise ValueError(f"{where}: polja moraju biti tačno topics, reason i curriculum_outcomes")
        topics = record["topics"]
        if (
            not isinstance(topics, list)
            or len(topics) != 2
            or any(not isinstance(topic_id, str) or not topic_id for topic_id in topics)
            or topics[0] == topics[1]
        ):
            raise ValueError(f"{where}: topics mora da sadrži dva različita id-ja tema")
        if any(topic_id not in known_topics for topic_id in topics):
            raise ValueError(f"{where}: topics sadrži nepoznat id teme")
        reason = record["reason"]
        if not isinstance(reason, str) or not reason.strip():
            raise ValueError(f"{where}: reason mora da bude neprazan tekst")
        outcomes = record["curriculum_outcomes"]
        if (
            not isinstance(outcomes, list)
            or not outcomes
            or any(not isinstance(outcome_id, str) or not outcome_id for outcome_id in outcomes)
            or len(set(outcomes)) != len(outcomes)
        ):
            raise ValueError(f"{where}: curriculum_outcomes mora da bude neprazan niz jedinstvenih id-jeva")
        if any(outcome_id not in known_outcomes for outcome_id in outcomes):
            raise ValueError(f"{where}: curriculum_outcomes sadrži nepoznat ishod programa")
        pair = tuple(sorted(topics))
        if pair in pairs:
            raise ValueError(f"{where}: par tema je već naveden")
        pairs.add(pair)
    return pairs


def make_sheet(corpus: Corpus, grade: int, script: str = blind.CYRILLIC, seed=None, only: set[str] | None = None) -> dict:
    """Every question of one grade without its labels, and every topic up to the grade, in ``script``.

    Items are as in ``blind.make_sheet`` but their ``id`` is opaque (``q001``, ``q002``, … in the
    shuffled order): a real id names the topic, and a reader who could read it would not be blind.
    ``make_sheet_and_key`` also returns the opaque → real mapping the sheet withholds.
    ``catalog`` holds each topic with ``grade <= grade`` as ``{"id", "grade", "name", "summary"}``
    in file order, so the reader can name a topic by its id.
    """
    return make_sheet_and_key(corpus, grade, script, seed, only)[0]


def make_sheet_and_key(corpus: Corpus, grade: int, script: str = blind.CYRILLIC, seed=None, only: set[str] | None = None) -> tuple[dict, dict]:
    """``make_sheet`` and, with it, the key that translates its opaque ids.

    Both come from one shuffle: without a ``seed`` the order is random, so a key made in a
    second call would follow another order and name the wrong questions. ``only`` keeps just the
    named questions (a partial pass on the stale ones); the catalog still covers the whole grade,
    because the reader names a topic for each item.
    """
    items, key = _renamed(corpus, grade, script, seed, only)
    text = _text_function(corpus, script)
    catalog = [
        {"id": topic["id"], "grade": topic["grade"], "name": text(topic["name"]), "summary": text(topic.get("summary") or "")}
        for topic in corpus.topic_list
        if isinstance(topic, dict) and isinstance(topic.get("grade"), int) and topic["grade"] <= grade
    ]
    return {"grade": grade, "script": script, "catalog": catalog, "items": items}, key


def _renamed(corpus: Corpus, grade: int, script: str, seed, only: set[str] | None = None) -> tuple[list[dict], dict[str, str]]:
    """The sheet items with opaque ids, and the mapping, from the same shuffle ``blind.make_sheet`` uses."""
    items = blind.make_sheet(corpus, grade, script=script, seed=seed, only=only)["items"]
    width = max(3, len(str(len(items))))
    key = {}
    renamed = []
    for position, item in enumerate(items, start=1):
        opaque = f"q{position:0{width}d}"
        key[opaque] = item["id"]
        renamed.append({**item, "id": opaque})
    return renamed, key


def diff(
    corpus: Corpus,
    grade: int,
    answers: dict,
    key: dict | None = None,
    only: set[str] | None = None,
    allowed_neighbors: AllowedNeighborPairs | None = None,
) -> list[dict]:
    """The questions of one grade whose labels the reader did not reproduce.

    ``answers`` maps question id to ``{"topic": str, "level": "basic"|"standard", "grade": int}``.
    A different topic is accepted only when its unordered pair with the bank topic is in
    ``allowed_neighbors``; this never relaxes the level or grade checks.
    With ``key`` (from ``make_sheet_and_key``) the ids are the sheet's opaque ones and are translated first;
    an opaque id the key does not know stays unknown. The result is ``[{"id", "reasons"}]`` in
    file order, then every answered id that is not a question of the grade. A reason is ``missing``
    (no entry, or one that is not an object), ``topic`` (another id outside an approved pair), ``level`` (another level),
    ``grade`` (not an integer 1–8, or above the grade of the bank topic) or ``unknown``. ``only`` names
    the only questions to check (the stale ones of a partial pass); the rest are skipped.
    """
    if key:
        answers = {key.get(question_id, question_id): entry for question_id, entry in answers.items()}
    failures = []
    for question in questions_of_grade(corpus, grade):
        question_id = question.get("id")
        if only is not None and question_id not in only:
            continue
        entry = answers.get(question_id)
        if not isinstance(entry, dict):
            failures.append({"id": question_id, "reasons": ["missing"]})
            continue
        checks = (
            ("topic", _other_topic(corpus, question, entry, allowed_neighbors or set())),
            ("level", _other_level(corpus, question, entry)),
            ("grade", _grade_not_understood(corpus, question, entry)),
        )
        reasons = [reason for reason, fails in checks if fails]
        if reasons:
            failures.append({"id": question_id, "reasons": reasons})
    known = set(corpus.questions)
    for question_id in answers:
        if question_id not in known:
            failures.append({"id": question_id, "reasons": ["unknown"]})
    return failures


def _other_topic(corpus: Corpus, question: dict, entry: dict, allowed_neighbors: AllowedNeighborPairs) -> bool:
    bank_topic, reader_topic = question.get("topic"), entry.get("topic")
    if bank_topic == reader_topic:
        return False
    if isinstance(bank_topic, str) and isinstance(reader_topic, str):
        pair = tuple(sorted((bank_topic, reader_topic)))
        if pair in allowed_neighbors:
            return False
    return True


def _other_level(corpus: Corpus, question: dict, entry: dict) -> bool:
    return entry.get("level") != question.get("level")


def _grade_not_understood(corpus: Corpus, question: dict, entry: dict) -> bool:
    lowest = entry.get("grade")
    if isinstance(lowest, bool) or not isinstance(lowest, int) or lowest not in GRADES:
        return True
    topic = corpus.topics.get(question.get("topic"))
    topic_grade = topic.get("grade") if isinstance(topic, dict) else None
    return not isinstance(topic_grade, int) or lowest > topic_grade


def _text_function(corpus: Corpus, script: str):
    if script == blind.CYRILLIC:
        return blind._cyrillic(corpus)
    return blind._unchanged
