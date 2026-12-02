"""V12: a textbook mapping links a topic to a place in a real book and proves where it read it.

The repository stores no textbook text: a row carries a short factual chapter title and a pointer
to the book or its table of contents, never prose copied from the book.
"""

from __future__ import annotations

import re
from datetime import date

from zg.checks import schema
from zg.corpus import Corpus
from zg.issues import Issues

PUBLISHERS_PATH = "data/textbooks/publishers.json"
MAPPINGS_PATH = "data/textbooks/mappings.json"
SLUG = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*\Z")
ISO_DATE = re.compile(r"^\d{4}-\d{2}-\d{2}\Z")
MAX_CHAPTER = 80


def run(corpus: Corpus, issues: Issues) -> None:
    publishers = _publishers(corpus, issues)
    mappings = _mappings(corpus, issues)
    seen = set()
    for index, row in enumerate(mappings):
        where = f"mappings[{index}]"
        schema.check_record(row, "textbook_mapping", where, MAPPINGS_PATH, issues)
        if not isinstance(row, dict):
            continue
        source = row.get("source")
        if isinstance(source, dict):
            schema.check_record(source, "textbook_source", f"{where}.source", MAPPINGS_PATH, issues)
            _source(source, where, issues)
        topic_id = row.get("topic")
        topic = corpus.topics.get(topic_id) if isinstance(topic_id, str) else None
        if isinstance(topic_id, str) and topic is None:
            issues.add(MAPPINGS_PATH, where, "V12-topic-missing", f"tema „{topic_id}“ ne postoji")
        publisher = row.get("publisher")
        if isinstance(publisher, str) and publisher not in publishers:
            issues.add(MAPPINGS_PATH, where, "V12-publisher-unknown", f"izdavač „{publisher}“ nije u spisku izdavača")
        grade = row.get("grade")
        if isinstance(grade, int) and isinstance(topic, dict) and topic.get("grade") != grade:
            issues.add(MAPPINGS_PATH, where, "V12-grade-mismatch",
                       f"red je za {grade}. razred, a tema je u {topic.get('grade')}. razredu")
        chapter = row.get("chapter")
        if isinstance(chapter, str) and (len(chapter) > MAX_CHAPTER or "$" in chapter or "\n" in chapter):
            issues.add(MAPPINGS_PATH, where, "V12-chapter-shape",
                       f"„chapter“ je kratak naslov (do {MAX_CHAPTER} znakova, bez $ i preloma reda): „{chapter[:60]}“")
        key = (topic_id, publisher, row.get("edition"), chapter)
        if key in seen:
            issues.add(MAPPINGS_PATH, where, "V12-duplicate", "isti red je naveden više puta")
        seen.add(key)


def _mappings(corpus: Corpus, issues: Issues) -> list:
    if not corpus.textbooks:
        return []
    mappings = corpus.textbooks.get("mappings") if isinstance(corpus.textbooks, dict) else None
    if not isinstance(mappings, list):
        issues.add(MAPPINGS_PATH, "mappings", "V12-mappings-shape", "polje „mappings“ mora biti niz")
        return []
    return mappings


def _publishers(corpus: Corpus, issues: Issues) -> set[str]:
    if not corpus.publishers:
        return set()
    records = corpus.publishers.get("publishers") if isinstance(corpus.publishers, dict) else None
    if not isinstance(records, list):
        issues.add(PUBLISHERS_PATH, "publishers", "V12-publishers-shape", "polje „publishers“ mora biti niz")
        return set()
    known: set[str] = set()
    for index, record in enumerate(records):
        where = f"publishers[{index}]"
        schema.check_record(record, "publisher", where, PUBLISHERS_PATH, issues)
        if not isinstance(record, dict) or not isinstance(record.get("id"), str):
            continue
        publisher_id = record["id"]
        if not SLUG.match(publisher_id):
            issues.add(PUBLISHERS_PATH, where, "V12-publishers-shape",
                       f"id „{publisher_id}“ nije mala latinična reč s crticama")
        if publisher_id in known:
            issues.add(PUBLISHERS_PATH, where, "V12-publishers-shape", f"izdavač „{publisher_id}“ je naveden više puta")
        known.add(publisher_id)
    return known


def _source(source: dict, where: str, issues: Issues) -> None:
    pointer = source.get("pointer")
    if not (isinstance(pointer, str) and pointer.strip()):
        issues.add(MAPPINGS_PATH, where, "V12-source-pointer",
                   "„source.pointer“ mora biti neprazan pokazivač na knjigu ili njen sadržaj")
    retrieved = source.get("retrieved")
    if not (isinstance(retrieved, str) and ISO_DATE.match(retrieved) and _real_date(retrieved)):
        issues.add(MAPPINGS_PATH, where, "V12-source-pointer",
                   "„source.retrieved“ mora biti stvarni datum oblika GGGG-MM-DD")


def _real_date(value: str) -> bool:
    try:
        year, month, day = (int(part) for part in value.split("-"))
        date(year, month, day)
    except ValueError:
        return False
    return True
