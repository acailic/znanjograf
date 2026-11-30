"""Record a teacher's review of a current topic."""

from __future__ import annotations

import re
from datetime import date as Date
from pathlib import Path

from . import jsonio
from .corpus import Corpus

_DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def add_review(
    corpus: Corpus,
    path: Path,
    topic_id: str,
    name: str,
    role: str,
    date: str,
    note: str | None = None,
    replace: bool = False,
) -> None:
    """Add a review to ``path``; an existing mark needs an explicit ``replace``."""
    if topic_id not in corpus.topics:
        targets = corpus.aliases.get(topic_id)
        if isinstance(targets, list):
            current_ids = [target for target in targets if isinstance(target, str)]
            if current_ids:
                listed = ", ".join(f"„{target}“" for target in current_ids)
                raise ValueError(f"stari id „{topic_id}“ nije važeći; koristi trenutni id: {listed}")
        raise ValueError(f"nepoznat id teme: „{topic_id}“")

    if not isinstance(name, str) or not name.strip():
        raise ValueError("ime nastavnika mora biti neprazno")
    if not isinstance(role, str) or not role.strip():
        raise ValueError("uloga nastavnika mora biti neprazna")
    if not isinstance(date, str) or not _DATE.fullmatch(date):
        raise ValueError("datum mora biti u obliku YYYY-MM-DD")
    try:
        Date.fromisoformat(date)
    except ValueError:
        raise ValueError(f"datum „{date}“ nije važeći") from None
    if note is not None and not isinstance(note, str):
        raise ValueError("napomena mora biti tekst")

    path = Path(path)
    if path.exists():
        existing = jsonio.load(path)
        if not isinstance(existing, dict):
            raise ValueError(f"{path}: sadržaj mora biti objekat „id teme“ → zapis pregleda")
        reviews = existing
    else:
        reviews = {}

    if topic_id in reviews and not replace:
        raise ValueError(f"tema „{topic_id}“ već ima upisan pregled; dodaj --replace da ga zameniš")

    record = {"date": date, "name": name.strip(), "role": role.strip()}
    if note is not None:
        record["note"] = note
    reviews[topic_id] = record

    # Keep both levels deterministic while leaving unrelated legacy records intact.
    ordered = {
        key: {field: value for field, value in sorted(value.items())} if isinstance(value, dict) else value
        for key, value in sorted(reviews.items())
    }
    jsonio.dump(ordered, path)
