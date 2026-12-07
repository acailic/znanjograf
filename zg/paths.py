"""Every path the toolchain reads from or writes to, derived from the repository root."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
SITE_SRC = ROOT / "site"
SITE_OUT = ROOT / "_site"
SITE_ORIGIN = "https://znanjograf.com"

SOURCES_FILE = DATA / "curriculum" / "sources.json"
UNMAPPED_FILE = DATA / "curriculum" / "unmapped.json"
REGISTRY_FILE = DATA / "registry.json"
ALIASES_FILE = DATA / "aliases.json"
REVIEW_FILE = DATA / "review" / "teachers.json"
LEDGER_FILE = DATA / "ledger.json"
NOTATION_FILE = DATA / "lint" / "notation.json"
DIGRAPHS_FILE = DATA / "lint" / "digraphs.json"


def site_origin(root: Path | None = None) -> str:
    """The absolute address of the site; an optional ``site.json`` at the root may override it."""
    base = ROOT if root is None else Path(root)
    try:
        data = json.loads((base / "site.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return SITE_ORIGIN
    origin = data.get("origin") if isinstance(data, dict) else None
    if not isinstance(origin, str) or not origin.strip():
        return SITE_ORIGIN
    return origin.strip().rstrip("/")


def classify_neighbors_file(root: Path | None = None) -> Path:
    """The optional, pair-specific topic exceptions for ``classify diff``."""
    return (ROOT if root is None else Path(root)) / "data" / "classify-neighbors.json"


def meta_file(subject: str) -> Path:
    return DATA / subject / "meta.json"


def grade_dir(subject: str, grade: int) -> Path:
    return DATA / subject / f"g{grade}"


def curriculum_file(subject: str, edition: str) -> Path:
    return DATA / "curriculum" / subject / f"{edition}.json"


def exam_file(subject: str, exam: str) -> Path:
    """One exam-area map, e.g. ``data/math/exam/zavrsni-2027.json``."""
    return DATA / subject / "exam" / f"{exam}.json"
