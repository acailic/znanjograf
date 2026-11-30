"""The option cueing test: can a reader who sees only the options pick the right one above chance?

A question with options is answered by copying when the right option stands out: it is the longest,
the only one with a unit, the only one that is a round number. The sheet shows an independent reader
nothing but the options of every choice question of one grade, in a shuffled order. The reader guesses
and names, for every pick, the pattern they used from a closed list — or ``novčić``, a pure coin flip —
with one sentence why; a pick without a pattern is a format error, never a silent coin. ``judge``
counts the hits, computes the exact probability of that many hits or more by chance over the picks that
carry a real pattern, and turns the hits with one of the four structural patterns into findings about
the question; below ``ALPHA`` the options give the answer away. When the grade passes, a structural
hit is a finding only if a second reader on the same sheet repeats it (``replicated``).
"""

from __future__ import annotations

import random
from fractions import Fraction

from . import blind
from .corpus import Corpus
from .report import questions_of_grade

ALPHA = Fraction(1, 20)

# The closed list of patterns a reader may name for a pick. The words are Serbian on purpose: the
# reader writes them, so they are content, not identifiers.
PATTERNS = ("račun", "formula", "tvrdnja", "nalepnica", "oblik", "novčić")
# The patterns whose hits are findings about the question and go on the rework list whatever the
# grade's p; an ``oblik`` hit only counts in p, and its options are reworked when the grade fails.
STRUCTURAL_PATTERNS = ("račun", "formula", "tvrdnja", "nalepnica")


def make_sheet(corpus: Corpus, grade: int, script: str = blind.CYRILLIC, seed=None) -> dict:
    """The options of every choice question of one grade, without the question, in ``script``.

    An item is ``{"id", "choices": [{"id", "text"}]}`` and nothing else: no prompt, figure, answer,
    level or topic. The ``id`` is opaque (``q001``, … in the shuffled order): a real id names the
    topic. The options of each item are shuffled by ``random.Random(seed)``, so a reader cannot read
    the answer off its position; ``make_sheet_and_key`` also returns the mapping the sheet withholds.
    """
    return make_sheet_and_key(corpus, grade, script, seed)[0]


def make_sheet_and_key(corpus: Corpus, grade: int, script: str = blind.CYRILLIC, seed=None) -> tuple[dict, dict]:
    """``make_sheet`` and, with it, the key that translates its opaque ids, from one shuffle."""
    if script not in (blind.LATIN, blind.CYRILLIC):
        raise ValueError(f"nepoznato pismo: {script!r}")
    items, key = _renamed(corpus, grade, script, seed)
    return {"grade": grade, "script": script, "items": items}, key


def _renamed(corpus: Corpus, grade: int, script: str, seed) -> tuple[list[dict], dict[str, str]]:
    text = _cyrillic(corpus) if script == blind.CYRILLIC else blind._unchanged
    shuffler = random.Random(seed)
    key = {}
    items = []
    for question in questions_of_grade(corpus, grade):
        if question.get("type") != "choice":
            continue
        choices = [{"id": choice.get("id"), "text": text(choice.get("text") or "")} for choice in question.get("choices") or []]
        shuffler.shuffle(choices)
        opaque = f"q{len(items) + 1:03d}"
        key[opaque] = question.get("id")
        items.append({"id": opaque, "choices": choices})
    return items, key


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


def judge(corpus: Corpus, grade: int, answers: dict, key: dict | None = None) -> dict:
    """How many of the grade's choice questions a reader guessing from the options alone got right.

    ``answers`` maps question id to an option id (the old format, a bare string) or to
    ``{"pick", "pattern", "why"}`` with ``pattern`` from ``PATTERNS``; with ``key`` (from
    ``make_sheet_and_key``) the ids are the sheet's opaque ones and are translated first. An entry
    that names no pattern or one outside the list, or that is neither a string nor an object with
    ``pick``, raises ``ValueError`` before anything is computed, naming the id as written: a missing
    pattern must not pass as a coin, or a file without patterns would pass the test unread. A
    pick with an option id that is not one of its options is a miss.

    The chance test runs on the picks that carry a pattern other than ``novčić`` (``trials`` of
    them); a bare string feeds it without naming a pattern, and an unanswered question is not part
    of it. ``p`` is the exact probability of that many hits among the trials (``cued``, real ids in
    file order) or more by chance; ``passed`` is ``p >= ALPHA``. ``guessed`` lists every hit, coins
    too; ``findings`` holds the hits with one of the four structural patterns, whatever ``p``, with
    the reader's ``why``.
    """
    errors = _format_errors(answers)
    if errors:
        raise ValueError("\n".join(errors))
    if key:
        answers = {key.get(question_id, question_id): entry for question_id, entry in answers.items()}
    questions = [question for question in questions_of_grade(corpus, grade) if question.get("type") == "choice"]
    guessed = []
    cued = []
    findings = []
    counts = []
    for question in questions:
        entry = answers.get(question.get("id"))
        if entry is None:
            continue
        pick, pattern, why, feeds_p = _parts(entry)
        hit = pick == question.get("answer")
        if feeds_p:
            counts.append(len(question.get("choices") or []))
            if hit:
                cued.append(question.get("id"))
        if hit:
            guessed.append(question.get("id"))
            if pattern in STRUCTURAL_PATTERNS:
                findings.append({"id": question.get("id"), "pattern": pattern, "why": why})
    p = p_value(counts, len(cued)) if counts else Fraction(1)
    return {
        "n": len(questions),
        "hits": len(guessed),
        "trials": len(counts),
        "p": p,
        "passed": p >= ALPHA,
        "guessed": guessed,
        "cued": cued,
        "findings": findings,
    }


def validate_replica(corpus: Corpus, grade: int, answers: dict, key: dict | None = None) -> None:
    """Require a complete, explicit second-reader response for every choice question in ``grade``.

    The primary reader may leave questions unanswered and may use the legacy bare-letter format.
    A replica is used to certify that a structural finding was not chance, so it must cover the
    same sheet completely and explain each pick with one of the closed patterns.
    """
    questions = [question for question in questions_of_grade(corpus, grade) if question.get("type") == "choice"]
    expected = {question.get("id") for question in questions}
    mapped: dict[object, tuple[str, object]] = {}
    errors = []

    for supplied_id, entry in answers.items():
        question_id = key.get(supplied_id, supplied_id) if key else supplied_id
        if not isinstance(question_id, str):
            errors.append(f"{supplied_id}: ključ mora da mapira id zadatka na tekst")
            continue
        if question_id in mapped:
            errors.append(f"{supplied_id}: isti id zadatka već je naveden kroz drugi ključ")
            continue
        mapped[question_id] = (supplied_id, entry)

    inverse_key = {}
    if key:
        for opaque_id, question_id in key.items():
            if not isinstance(opaque_id, str) or not isinstance(question_id, str):
                errors.append(f"{opaque_id}: ključ mora da mapira id zadatka na tekst")
                continue
            if question_id in inverse_key:
                errors.append(f"{opaque_id}: ključ mapira više šifrovanih id-jeva na isti zadatak")
                continue
            inverse_key[question_id] = opaque_id

    for question in questions:
        question_id = question.get("id")
        if question_id not in mapped:
            display_id = inverse_key.get(question_id, question_id)
            errors.append(f"{display_id}: nedostaje odgovor drugog čitaoca")

    for question_id, (supplied_id, entry) in mapped.items():
        if question_id not in expected:
            errors.append(f"{supplied_id}: id ne pripada izboru zadataka za {grade}. razred")
            continue
        question = corpus.questions.get(question_id, {})
        if not isinstance(entry, dict):
            errors.append(f"{supplied_id}: odgovor drugog čitaoca mora biti objekat {{pick, pattern, why}}")
            continue
        if set(entry) != {"pick", "pattern", "why"}:
            missing = sorted({"pick", "pattern", "why"} - set(entry))
            extra = sorted(set(entry) - {"pick", "pattern", "why"})
            details = []
            if missing:
                details.append("nedostaje " + ", ".join(missing))
            if extra:
                details.append("nepoznata polja: " + ", ".join(extra))
            errors.append(f"{supplied_id}: objekat mora imati tačno pick, pattern i why ({'; '.join(details)})")
        pick = entry.get("pick")
        option_ids = {choice.get("id") for choice in question.get("choices") or []}
        if not isinstance(pick, str) or pick not in option_ids:
            errors.append(f"{supplied_id}: pick mora biti id jedne od ponuda zadatka")
        pattern = entry.get("pattern")
        if not isinstance(pattern, str) or pattern not in PATTERNS:
            errors.append(f"{supplied_id}: pattern mora biti jedan od dozvoljenih obrazaca: {', '.join(PATTERNS)}")
        why = entry.get("why")
        if not isinstance(why, str) or not why.strip():
            errors.append(f"{supplied_id}: why mora biti neprazno obrazloženje")

    if errors:
        raise ValueError("\n".join(errors))


def replicated(first: dict, second: dict) -> list[str]:
    """The questions both readers hit with a structural pattern, in ``first``'s order.

    When a grade passes the chance test, one reader's structural hits are what chance alone gives a
    reader who names a pattern on every pick; only a hit that a second independent reader repeats on
    the same sheet is a finding about the question. ``first`` and ``second`` are ``judge`` results.
    """
    again = {finding["id"] for finding in second["findings"]}
    return [finding["id"] for finding in first["findings"] if finding["id"] in again]


def _parts(entry) -> tuple[object, str | None, str, bool]:
    """The pick, the pattern, the why, and whether the pick feeds the chance test.

    A bare string is the old format: it feeds the test without naming a pattern. An object feeds the
    test when its pattern is not ``novčić``; ``_format_errors`` has already refused one without a
    pattern.
    """
    if isinstance(entry, str):
        return entry, None, "", True
    pattern = entry.get("pattern")
    why = entry.get("why")
    return entry.get("pick"), pattern, why if isinstance(why, str) else "", pattern != "novčić"


def _format_errors(answers: dict) -> list[str]:
    """One line per unusable entry, in the file's order, before anything is computed.

    An object without a pattern is unusable, and so are a pattern outside the closed list and an
    entry that is neither an option id nor an object with ``pick``; each is named with the id the
    reader wrote, opaque or real.
    """
    lines = []
    for question_id, entry in answers.items():
        if isinstance(entry, str):
            continue
        if isinstance(entry, dict) and "pick" in entry:
            pattern = entry.get("pattern")
            if pattern is None:
                lines.append(f"{question_id}: nedostaje obrazac; upiši jedan sa spiska ili „novčić“")
            elif pattern not in PATTERNS:
                lines.append(f"{question_id}: nepoznat obrazac „{pattern}“")
            continue
        lines.append(f"{question_id}: odgovor mora biti slovo ponude ili objekat {{pick, pattern, why}}")
    return lines


def _cyrillic(corpus: Corpus):
    return blind._cyrillic(corpus)
