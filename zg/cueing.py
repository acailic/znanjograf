"""The option cueing test: can a reader who sees only the options pick the right one above chance?

A question with options is answered by copying when the right option stands out: it is the longest,
the only one with a unit, the only one that is a round number. The sheet shows an independent reader
nothing but the options of every choice question of one grade, in a shuffled order. The reader guesses.
``judge`` counts the hits and gives the exact probability of seeing that many hits or more by chance;
below ``ALPHA`` the options of the grade give the answer away.
"""

from __future__ import annotations

import random
from fractions import Fraction

from . import blind
from .corpus import Corpus
from .report import questions_of_grade

ALPHA = Fraction(1, 20)


def make_sheet(corpus: Corpus, grade: int, script: str = blind.CYRILLIC, seed=None) -> dict:
    """The options of every choice question of one grade, without the question, in ``script``.

    An item is ``{"id", "choices": [{"id", "text"}]}`` and nothing else: no prompt, figure, answer,
    level or topic. The options of each item are shuffled by ``random.Random(seed)``, so a reader
    cannot read the answer off its position.
    """
    if script not in (blind.LATIN, blind.CYRILLIC):
        raise ValueError(f"nepoznato pismo: {script!r}")
    text = _cyrillic(corpus) if script == blind.CYRILLIC else blind._unchanged
    shuffler = random.Random(seed)
    items = []
    for question in questions_of_grade(corpus, grade):
        if question.get("type") != "choice":
            continue
        choices = [{"id": choice.get("id"), "text": text(choice.get("text") or "")} for choice in question.get("choices") or []]
        shuffler.shuffle(choices)
        items.append({"id": question.get("id"), "choices": choices})
    return {"grade": grade, "script": script, "items": items}


def p_value(option_counts: list[int], hits: int) -> Fraction:
    """The exact probability that ``hits`` or more of independent guesses come right.

    Guess ``i`` is right with probability ``1 / option_counts[i]``. The distribution of the sum is
    built by dynamic programming over the counts, in ``Fraction``, so the result is exact.
    """
    if hits < 0 or hits > len(option_counts):
        raise ValueError(f"broj pogodaka mora biti od 0 do {len(option_counts)}: {hits}")
    if any(count < 2 for count in option_counts):
        raise ValueError(f"svaki zadatak mora imati bar dve ponude: {option_counts}")
    # ways[k]: probability of exactly k hits so far; each new question either misses (keeps k) or hits (k − 1 → k)
    ways = [Fraction(1)]
    for count in option_counts:
        right, wrong = Fraction(1, count), Fraction(count - 1, count)
        ways = [ways[0] * wrong] + [ways[k - 1] * right + ways[k] * wrong for k in range(1, len(ways))] + [ways[-1] * right]
    return sum(ways[hits:], Fraction(0))


def judge(corpus: Corpus, grade: int, answers: dict) -> dict:
    """How many of the grade's choice questions a reader guessing from the options alone got right.

    ``answers`` maps question id to option id. A question without an answer, or with an option id
    that is not one of its options, is a miss. ``p`` is the exact probability of ``hits`` or more
    by chance; ``passed`` is ``p >= ALPHA``; ``guessed`` lists the questions answered right, in
    file order, as the candidates whose options give the answer away.
    """
    questions = [question for question in questions_of_grade(corpus, grade) if question.get("type") == "choice"]
    guessed = []
    counts = []
    for question in questions:
        counts.append(len(question.get("choices") or []))
        if answers.get(question.get("id")) == question.get("answer"):
            guessed.append(question.get("id"))
    p = p_value(counts, len(guessed)) if counts else Fraction(1)
    return {"n": len(questions), "hits": len(guessed), "p": p, "passed": p >= ALPHA, "guessed": guessed}


def _cyrillic(corpus: Corpus):
    return blind._cyrillic(corpus)
