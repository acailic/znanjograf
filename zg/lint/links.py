"""L9: markdown links into locations that ``.gitignore`` keeps out of the repository.

A link that works only on the machine of whoever wrote it (a local plan, a scratch folder)
404s for every other reader. The rule reads ``.gitignore`` at the repository root, keeps its
plain directory and file entries, and flags every inline markdown link target that resolves
under one of them. Glob patterns, negations and comments are skipped: they cannot be resolved
conservatively. Files inside an ignored location or a hidden directory are not scanned — their
links are local notes, not public pages. ``run`` mutates nothing and appends to ``issues``.
"""

from __future__ import annotations

import posixpath
import re
from pathlib import Path
from typing import NamedTuple

from ..corpus import Corpus
from ..issues import Issues

# An inline target: ``](path)``. Reference-style links ``[text][ref]`` are not targets.
LINK_TARGET = re.compile(r"\]\(([^()\s]+)\)")
# A scheme (``https:``, ``mailto:``), a site-root path (``/…``) or a page anchor (``#…``)
# is not a repository path.
NOT_A_PATH = re.compile(r"^(?:[a-zA-Z][a-zA-Z0-9+.-]*:|/|#)")


class IgnoredLocation(NamedTuple):
    text: str  # the entry without a trailing slash, e.g. "docs/superpowers/plans"
    anchored: bool  # an entry with an inner slash matches only from the repository root
    is_dir: bool  # an entry that ended with ``/`` names a directory


def ignored_locations(root: Path) -> list[IgnoredLocation]:
    """The locations ``.gitignore`` in ``root`` keeps out, from its plain entries only."""
    try:
        lines = (Path(root) / ".gitignore").read_text(encoding="utf-8").splitlines()
    except OSError:
        return []  # without a .gitignore nothing is ignored, so no link can be wrong
    entries: list[IgnoredLocation] = []
    for line in lines:
        text = line.strip()
        if not text or text.startswith("#") or text.startswith("!") or any(mark in text for mark in "*?[\\"):
            continue  # a comment, a negation or a pattern the rule cannot resolve conservatively
        is_dir = text.endswith("/")
        text = text.rstrip("/")
        if not text:
            continue
        entries.append(IgnoredLocation(text, "/" in text, is_dir))
    return entries


def ignored_entry(relative_path: str, entries: list[IgnoredLocation]) -> IgnoredLocation | None:
    """The entry under which ``relative_path`` (posix, from the root) falls, or None."""
    parts = relative_path.split("/")
    for entry in entries:
        wanted = entry.text.split("/")
        if entry.is_dir:
            starts = (0,) if entry.anchored else range(len(parts) - len(wanted) + 1)
            if any(parts[start : start + len(wanted)] == wanted for start in starts):
                return entry
        elif entry.anchored:
            if parts == wanted:
                return entry
        elif parts[-1] == entry.text:
            return entry
    return None


def is_ignored(relative_path: str, entries: list[IgnoredLocation]) -> bool:
    return ignored_entry(relative_path, entries) is not None


def run(corpus: Corpus, issues: Issues) -> None:
    """L9 on every scannable markdown file of the corpus repository."""
    run_on_root(corpus.root, issues)


def run_on_root(root: Path, issues: Issues) -> int:
    """Flag links into ignored locations; returns how many markdown files were read."""
    root = Path(root)
    entries = ignored_locations(root)
    read = 0
    for path in sorted(root.rglob("*.md")):
        relative = _relative(root, path)
        if relative is None or any(part.startswith(".") for part in relative.split("/")):
            continue
        if is_ignored(relative, entries):
            continue  # a markdown file of an ignored location links only for its local reader
        read += 1
        _check_file(relative, path.read_text(encoding="utf-8"), entries, issues)
    return read


def _relative(root: Path, path: Path) -> str | None:
    try:
        return path.relative_to(root).as_posix()
    except ValueError:
        return None


def _check_file(relative: str, text: str, entries: list[IgnoredLocation], issues: Issues) -> None:
    parent = posixpath.dirname(relative)
    for line_number, line in enumerate(text.splitlines(), 1):
        for match in LINK_TARGET.finditer(line):
            target = match.group(1)
            if NOT_A_PATH.match(target):
                continue
            path = posixpath.normpath(posixpath.join(parent, target.split("#", 1)[0]))
            if path.startswith("..") or path in (".", "/"):
                continue  # outside the repository: not this rule's claim
            entry = ignored_entry(path, entries)
            if entry is not None:
                issues.add(
                    relative, f"red {line_number}", "L9-ignored-link",
                    f"veza „{target}“ vodi u „{entry.text}“, koju .gitignore drži van "
                    "repozitorijuma, pa na GitHubu ne vodi nikuda; zameni je sažetkom ili komitom",
                )
