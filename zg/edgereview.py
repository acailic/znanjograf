"""Packets for an adversarial review of the prerequisite edges of one grade.

Every edge of the grade becomes one item carrying what a reviewer needs to attack
it and nothing they must judge for themselves: the edge with its strength and
reason, the two topics it connects (name, summary, mastery), the standard
questions of the dependent topic and every question of the prerequisite — answers
in view, explanations, checks and levels hidden. The reviewer asks whether a pupil
who cannot do the prerequisite questions can plausibly learn the dependent topic;
``zg ledger mark --gate edges`` records the verdict, never this module.
"""

from __future__ import annotations

from . import blind
from .corpus import Corpus
from .ledger import edge_id

AREAS = ("numbers", "geometry", "data")


def packets(
    corpus: Corpus, grade: int, size: int = 24, only: set[str] | None = None, script: str = blind.CYRILLIC
) -> list[list[dict]]:
    """The edges of one grade as packets of at most ``size`` items, in the sheet's ``script``.

    One item per edge, keyed by ``ledger.edge_id``: ``{"edge", "strength", "reason",
    "topic", "requires", "topic_questions", "requires_questions"}``. ``only`` keeps just
    those edge ids. The edges come in the order a reviewer meets the material: the
    dependent topic's area ``numbers`` first, then ``geometry``, then ``data``, then file
    order. Every text a reader reads goes to ``script`` (Cyrillic by default, as the
    other sheets are); ids, strengths and answers stay as written.
    """
    if script not in (blind.LATIN, blind.CYRILLIC):
        raise ValueError(f"nepoznato pismo: {script!r}")
    if size < 1:
        raise ValueError(f"veličina paketa mora biti najmanje 1, a dato je {size}")
    text = _text_function(corpus, script)
    edges = _edges_of_grade(corpus, grade)
    if only is not None:
        edges = [edge for edge in edges if edge_id(edge) in only]
    items = [_item(corpus, edge, text) for edge in edges]
    return [items[start:start + size] for start in range(0, len(items), size)]


def review_record(corpus: Corpus, edge: dict) -> dict:
    """What a reviewer judges ``edge`` on, as the data writes it: its packet item without a script.

    The ledger hashes this record, so a verdict goes stale when anything the reviewer read changes:
    the edge's strength or reason, the name, summary or mastery of either topic, a standard question
    of the dependent topic or any question of the prerequisite. What the packet hides — explanations,
    checks, levels, the dependent topic's basic questions — does not make it stale.
    """
    return _item(corpus, edge, blind._unchanged)


def _edges_of_grade(corpus: Corpus, grade: int) -> list[dict]:
    """The edges of one grade (the grade of their dependent topic): area, then file order.

    The areas follow the order the corpus declares (``numbers``, ``geometry``, ``data``);
    an unknown area goes last, keeping its place in the file. The sort is stable, so edges
    of one area keep their relative file order.
    """
    areas = [area for area in corpus.meta.get("areas") or () if isinstance(area, str)] or list(AREAS)
    rank = {area: index for index, area in enumerate(areas)}
    edges = [
        edge
        for edge in corpus.edge_list
        if isinstance(edge, dict) and _grade_of(corpus, edge.get("topic")) == grade
    ]
    edges.sort(key=lambda edge: rank.get(_area_of(corpus, edge.get("topic")), len(areas)))
    return edges


def _item(corpus: Corpus, edge: dict, text) -> dict:
    topic = corpus.topics.get(edge.get("topic")) or {}
    requires = corpus.topics.get(edge.get("requires")) or {}
    return {
        "edge": edge_id(edge),
        "strength": edge.get("strength"),
        "reason": text(blind._text(edge.get("reason"))),
        "topic": _topic_view(topic, text),
        "requires": _topic_view(requires, text),
        "topic_questions": [_question(question, text) for question in _standard(corpus.bank(edge.get("topic")))],
        "requires_questions": [_question(question, text) for question in corpus.bank(edge.get("requires"))],
    }


def _topic_view(topic: dict, text) -> dict:
    """A topic as the reviewer reads it: who it is, not which grade or area filed it."""
    return {
        "id": topic.get("id"),
        "name": text(blind._text(topic.get("name"))),
        "summary": text(blind._text(topic.get("summary"))),
        "mastery": [text(blind._text(item)) for item in topic.get("mastery") or []],
    }


def _question(question: dict, text) -> dict:
    """A question with its answer in view: what the reviewer compares the pupil against."""
    figure = question.get("figure")
    return {
        "id": question.get("id"),
        "prompt": text(blind._text(question.get("prompt"))),
        "figure": None if figure is None else blind._figure(figure, text),
        "choices": [
            {"id": choice.get("id"), "text": text(blind._text(choice.get("text")))}
            for choice in question.get("choices") or []
        ],
        "answer": question.get("answer"),
    }


def _standard(questions: list[dict]) -> list[dict]:
    return [question for question in questions if question.get("level") == "standard"]


def _grade_of(corpus: Corpus, topic_id) -> object:
    topic = corpus.topics.get(topic_id)
    return topic.get("grade") if isinstance(topic, dict) else None


def _area_of(corpus: Corpus, topic_id) -> object:
    topic = corpus.topics.get(topic_id)
    return topic.get("area") if isinstance(topic, dict) else None


def _text_function(corpus: Corpus, script: str):
    if script == blind.CYRILLIC:
        return blind._cyrillic(corpus)
    return blind._unchanged
