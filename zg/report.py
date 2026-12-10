"""Counts for the README, and the per-grade view of what the gates have verified."""

from __future__ import annotations

import json
import re
from collections import Counter
from pathlib import Path

from . import ledger, wording
from .corpus import Corpus

START = "<!-- zg:stats -->"
END = "<!-- /zg:stats -->"
HEADER = "| Razred | Ishodi programa | Teme | Grane | Čvrste | Meke | Zadaci |"
BLOCK_RE = re.compile(r"<!-- zg:([a-z][a-z-]*) -->(\r?\n)(.*?)(\r?\n)<!-- /zg:\1 -->", re.S)
OPEN_RE = re.compile(r"<!-- zg:([a-z][a-z-]*) -->")


def questions_of_grade(corpus: Corpus, grade: int) -> list[dict]:
    """The questions of one grade in file order; a question belongs to the grade of its topic."""
    return [question for question in corpus.questions.values() if _grade(corpus, question.get("topic")) == grade]


def stats(corpus: Corpus) -> dict:
    """Totals and, per grade, topics, edges, questions and outcomes of the curriculum editions."""
    by_grade = {}
    for grade in sorted(corpus.grades):
        edges = _edges(corpus, grade)
        by_grade[str(grade)] = {
            "topics": len(_topics(corpus, grade)),
            "edges": len(edges),
            "hard": sum(1 for edge in edges if edge.get("strength") == "hard"),
            "soft": sum(1 for edge in edges if edge.get("strength") == "soft"),
            "questions": len(questions_of_grade(corpus, grade)),
            "outcomes": sum(len(edition.outcomes) for edition in corpus.editions.values() if edition.grade == grade),
        }
    strength = Counter(edge.get("strength") if isinstance(edge, dict) else None for edge in corpus.edge_list)
    return {
        "topics": len(corpus.topics),
        "edges": len(corpus.edge_list),
        "hard": strength["hard"],
        "soft": strength["soft"],
        "questions": len(corpus.questions),
        "outcomes": sum(row["outcomes"] for row in by_grade.values()),
        "by_grade": by_grade,
    }


def status(corpus: Corpus, path: Path | str | None = None) -> dict:
    """Per grade: the counts, and for every gate how many records are verified and which are stale.

    ``stale`` holds the ids that changed since they were marked or were never
    marked (question ids; ``topic>requires`` for the ``edges`` gate). A gate with
    no section in the ledger never ran: it verifies nothing and says so with
    ``never_run``. Where the gate has a section, ``exceptions`` counts the gate's
    recorded exceptions among the grade's records. Without ``path`` the ledger is
    the one in the corpus root, so ``zg status --root X`` never reads this
    repository's own ledger.
    """
    path = _ledger_path(corpus, path)
    marks = ledger.load_ledger(path)
    stale = {gate: set(ledger.stale(gate, corpus, path)) for gate in ledger.GATES}
    excepted = {gate: ledger.excepted_hashes(gate, marks) for gate in ledger.GATES}
    grades = {}
    for grade in sorted(corpus.grades):
        questions = [question.get("id") for question in questions_of_grade(corpus, grade)]
        edges = [ledger.edge_id(edge) for edge in _edges(corpus, grade)]
        gates = {}
        for gate in ledger.GATES:
            if not isinstance(marks.get(gate), dict):
                gates[gate] = {"verified": 0, "stale": [], "never_run": True}
                continue
            ids = edges if gate == ledger.EDGES else questions
            outdated = [record_id for record_id in ids if record_id in stale[gate]]
            gates[gate] = {
                "verified": len(ids) - len(outdated),
                "stale": outdated,
                "exceptions": sum(1 for record_id in ids if record_id in excepted[gate]),
            }
        outcomes = [outcome_id for edition in corpus.editions.values() if edition.grade == grade for outcome_id in edition.outcomes]
        grades[str(grade)] = {
            "topics": len(_topics(corpus, grade)),
            "edges": len(edges),
            "questions": len(questions),
            "outcomes": len(outcomes),
            "outcomes_without_topic": sum(1 for outcome_id in outcomes if outcome_id in corpus.unmapped),
            "gates": gates,
        }
    return {"grades": grades}


def readme_block(corpus: Corpus) -> str:
    """The Markdown table that goes between the two markers of the README."""
    counts = stats(corpus)
    lines = [HEADER, "|---|---|---|---|---|---|---|"]
    for grade, row in counts["by_grade"].items():
        lines.append(f"| {grade}. razred | {row['outcomes']} | {row['topics']} | {row['edges']} | {row['hard']} | {row['soft']} | {row['questions']} |")
    lines.append(
        f"| Ukupno | {counts['outcomes']} | {counts['topics']} | {counts['edges']} | {counts['hard']} | {counts['soft']} | {counts['questions']} |"
    )
    return "\n".join(lines)


def check_readme(text: str, corpus: Corpus) -> bool:
    """True when the README carries a current ``stats`` block and no stale or unknown block."""
    names = {match.group(1) for match in BLOCK_RE.finditer(text)}
    return "stats" in names and not stale_blocks(text, corpus)


def generators(corpus: Corpus) -> dict[str, str]:
    """Every named block a document may carry, filled for this corpus."""
    return {"stats": readme_block(corpus), "content": content_sentence(corpus)}


def content_sentence(corpus: Corpus) -> str:
    """The sentence with the totals and the grades that have content, for ``docs/*.md``."""
    every = sorted(corpus.grades)
    with_topics = sorted({topic.get("grade") for topic in corpus.topics.values() if isinstance(topic, dict)})
    asked = sorted({
        topic.get("grade")
        for topic in (corpus.topics.get(record.get("topic")) for record in corpus.questions.values())
        if isinstance(topic, dict)
    })
    counts = stats(corpus)
    sentence = (
        f"U podacima: {wording.count_word(counts['topics'], 'tema', 'teme', 'tema')}, "
        f"{wording.count_word(counts['edges'], 'grana', 'grane', 'grana')} i "
        f"{wording.count_word(counts['questions'], 'zadatak', 'zadatka', 'zadataka')}; "
        f"teme su upisane {wording.grades_text(with_topics, every)}"
    )
    waiting = [grade for grade in with_topics if grade not in asked]
    if waiting:
        sentence += f"; zadataka još nema {wording.grades_text(waiting, every)}"
    return sentence + "."


def fill_blocks(text: str, corpus: Corpus) -> str:
    """The text with every known block filled; an unknown name or an unclosed marker raises."""
    names = generators(corpus)

    def replace(match: re.Match) -> str:
        name = match.group(1)
        if name not in names:
            raise ValueError(f"nepoznat blok „zg:{name}“; izbriši ga ili ispravi ime")
        return f"<!-- zg:{name} -->{match.group(2)}{names[name]}{match.group(4)}<!-- /zg:{name} -->"

    filled = BLOCK_RE.sub(replace, text)
    stray = OPEN_RE.search(BLOCK_RE.sub("", filled))
    if stray:
        raise ValueError(f"blok „zg:{stray.group(1)}“ nema zatvarajuću oznaku <!-- /zg:{stray.group(1)} -->")
    return filled


def stale_blocks(text: str, corpus: Corpus) -> list[str]:
    """Names of the blocks whose text is not current; ``?name`` for names no generator fills."""
    names = generators(corpus)
    stale: list[str] = []
    for match in BLOCK_RE.finditer(text):
        name = match.group(1)
        if name not in names:
            reported = "?" + name
        elif match.group(3) != names[name]:
            reported = name
        else:
            continue
        if reported not in stale:
            stale.append(reported)
    return stale


def doc_files(root: Path) -> list[Path]:
    """``README.md`` plus every ``docs/*.md`` that carries a block marker."""
    root = Path(root)
    files = [root / "README.md"]
    docs = root / "docs"
    if docs.is_dir():
        files += sorted(path for path in docs.glob("*.md") if _carries_marker(path))
    return files


def _carries_marker(path: Path) -> bool:
    try:
        return OPEN_RE.search(path.read_text(encoding="utf-8")) is not None
    except (OSError, UnicodeDecodeError):
        return True  # the caller reads the file again and reports why it cannot


def _year_span(years: list[int]) -> str:
    """``2011–2013`` for the years parallel forms came from; a single year stands alone."""
    years = sorted(set(years))
    if not years:
        return ""
    return str(years[0]) if len(years) == 1 else f"{years[0]}–{years[-1]}"


def exam_tasks_line(corpus: Corpus) -> str:
    """The „Ispitni zadaci“ line of ``zg report``: how many years are mapped and how many tasks.

    A year counts once, however many forms of its test are mapped. The tasks are those of the
    regular (June) tests, the ones the site weighs; the parallel forms of the same tests
    (variant ``redovni-N``) follow in a clause of their own, so the line never suggests
    they weigh. Empty while no exam-task file is in the corpus, so the command prints
    nothing it cannot back with data.
    """
    mapped = corpus.exam_years()
    if not mapped:
        return ""
    years = [exam_year.year for exam_year in mapped if isinstance(exam_year.year, int)]
    regular = [exam_year for exam_year in mapped if exam_year.test == "redovni"]
    tasks = sum(len(exam_year.tasks) for exam_year in regular)
    words = [
        f"Ispitni zadaci: {wording.count_word(len(set(years)), 'godina', 'godine', 'godina')}, ",
        f"{wording.count_word(tasks, 'zadatak', 'zadatka', 'zadataka')} mapirano",
    ]
    forms = [exam_year for exam_year in mapped if exam_year.test != "redovni"]
    if forms:
        form_tasks = sum(len(exam_year.tasks) for exam_year in forms)
        words.append(f", uz {wording.count_word(form_tasks, 'zadatak', 'zadatka', 'zadataka')} paralelnih formi")
        span = _year_span([exam_year.year for exam_year in forms if isinstance(exam_year.year, int)])
        if span:
            words.append(f" {span}")
    return "".join(words)


def dumps_stats(corpus: Corpus) -> str:
    return json.dumps(stats(corpus), ensure_ascii=False, indent=2)


def dumps_status(corpus: Corpus, path: Path | str | None = None) -> str:
    return json.dumps(status(corpus, path), ensure_ascii=False, indent=2)


def _ledger_path(corpus: Corpus, path) -> Path:
    """The ledger that belongs to a corpus is ``data/ledger.json`` in its root (``ledger.LEDGER`` here)."""
    return corpus.root / "data" / "ledger.json" if path is None else Path(path)


def _grade(corpus: Corpus, topic_id) -> object:
    topic = corpus.topics.get(topic_id)
    return topic.get("grade") if isinstance(topic, dict) else None


def _topics(corpus: Corpus, grade: int) -> list[dict]:
    return [topic for topic in corpus.topics.values() if topic.get("grade") == grade]


def _edges(corpus: Corpus, grade: int) -> list[dict]:
    """An edge belongs to the grade of its dependent topic: that is the file it lives in."""
    return [edge for edge in corpus.edge_list if isinstance(edge, dict) and _grade(corpus, edge.get("topic")) == grade]
