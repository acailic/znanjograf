"""Which records have passed which gate, and which of them changed since.

The ledger is ``data/ledger.json``: ``{"<gate>": {"<record id>": "<content hash>"}}``.
A gate that passed marks the hash of every record it looked at. Later, ``stale``
lists the records whose hash no longer matches: edited since, or never marked
while the gate had already marked something. A gate without a section has never
run, so ``stale`` says nothing about it; ``report.status`` reports that case.

An exception is an owner ruling that a verdict stands, with the reason spelled
out: ``"exceptions": {"<gate>": {"<record id>": {"hash": …, "reason": …}}}``. It
counts as a pass while its stored hash is still the record's current one; a
later edit makes the record stale again, and only a fresh judgment may renew it.
Today only the ``classify`` gate takes them, through ``zg ledger except``.

The ``edges`` gate looks at edges, keyed ``topic>requires`` (the dependent topic,
``>``, the prerequisite). Every other gate looks at questions, keyed by id.
"""

from __future__ import annotations

from pathlib import Path

from . import jsonio, paths
from .corpus import Corpus

LEDGER = paths.LEDGER_FILE
GATES = ("verify", "blind-solve", "classify", "cueing", "edges")
EDGES = "edges"
EXCEPTIONS = "exceptions"


def content_hash(record: dict) -> str:
    """The same for equal records whatever the key order."""
    return jsonio.sha256_obj(record)


def edge_id(edge: dict) -> str:
    return f"{edge.get('topic')}>{edge.get('requires')}"


def gate_records(corpus: Corpus, gate: str) -> dict[str, dict]:
    """The records a gate looks at, keyed as the ledger keys them, in file order.

    A question is its own record. An edge's record is what its reviewer judged it on — the edge,
    both topics as the packet shows them, the dependent topic's standard questions and every
    question of the prerequisite (``edgereview.review_record``) — so rewriting any of those makes
    the edge's verdict stale, not only editing the edge.
    """
    if gate == EDGES:
        from .edgereview import review_record  # here, not at the top: edgereview imports this module

        return {edge_id(edge): review_record(corpus, edge) for edge in corpus.edge_list}
    return dict(corpus.questions)


def load_ledger(path: Path | str | None = None) -> dict:
    """The ledger at ``path`` (``LEDGER`` by default); ``{}`` when there is no file.

    A file that cannot be read as ``{gate: {id: hash}}`` is an error, never an
    empty ledger: forgetting every pass would silently unverify the whole corpus.
    """
    path = LEDGER if path is None else Path(path)
    if not path.exists():
        return {}
    ledger = jsonio.load(path)
    if not isinstance(ledger, dict) or not all(isinstance(section, dict) for section in ledger.values()):
        raise jsonio.JsonError(f"{path}: glavna vrednost mora biti objekat sekcija po kapiji")
    return ledger


def mark(gate: str, ids: list[str], records: dict[str, dict], path: Path | str | None = None) -> None:
    """Record that every id in ``ids`` passes ``gate`` as it is now, and write the ledger.

    ``records`` maps id to record (``corpus.questions``, or edges keyed by ``edge_id``).
    Other gates, older entries and exceptions stay; the file is written in a fixed
    order, so its bytes do not depend on the order in which gates were run.
    """
    _check_gate(gate)
    path = LEDGER if path is None else Path(path)
    ledger = load_ledger(path)
    section = ledger.setdefault(gate, {})
    for record_id in ids:
        section[record_id] = content_hash(records[record_id])
    jsonio.dump(_in_fixed_order(ledger), path)


def except_records(gate: str, reasons: dict[str, str], records: dict[str, dict], path: Path | str | None = None) -> None:
    """Record that ``gate``'s verdict on every id in ``reasons`` stands, with the reason spelled out.

    ``reasons`` maps record id to the text of the ruling; the entry stores the record's
    hash as it is right now, so a later edit makes the record stale again. A new entry
    for the same id replaces the previous one; ``mark`` never touches these entries.
    """
    _check_gate(gate)
    path = LEDGER if path is None else Path(path)
    ledger = load_ledger(path)
    section = ledger.setdefault(EXCEPTIONS, {}).setdefault(gate, {})
    for record_id, reason in reasons.items():
        section[record_id] = {"hash": content_hash(records[record_id]), "reason": reason}
    jsonio.dump(_in_fixed_order(ledger), path)


def stale(gate: str, corpus: Corpus, path: Path | str | None = None) -> list[str]:
    """Ids of the gate's records whose stored hash differs, in file order.

    The ledger is ``LEDGER`` unless ``path`` says otherwise. A record missing from
    the gate's section counts as differing. An exception whose hash is still the
    record's current one holds the record out of this list. A record that left the
    corpus is not reported: nothing claims it any more. When the gate has no section
    at all the result is ``[]`` — it never ran, so nothing can be stale.
    """
    _check_gate(gate)
    ledger = load_ledger(path)
    section = ledger.get(gate)
    if not isinstance(section, dict):
        return []
    excepted = excepted_hashes(gate, ledger)
    return [
        record_id
        for record_id, record in gate_records(corpus, gate).items()
        if section.get(record_id) != content_hash(record) and excepted.get(record_id) != content_hash(record)
    ]


def passed(gate: str, corpus: Corpus, path: Path | str | None = None) -> set[str]:
    """Ids of the gate's records the ledger holds a current verdict for: marked and unchanged, or excepted.

    The complement of ``stale`` among the marked records, for the records the corpus still
    holds — plus the excepted ones, whose verdict is the owner's ruling while its hash is
    still current. A gate without a section never ran, so it passes nothing but those.
    """
    _check_gate(gate)
    ledger = load_ledger(path)
    section = ledger.get(gate)
    marks = section if isinstance(section, dict) else {}
    excepted = excepted_hashes(gate, ledger)
    return {
        record_id
        for record_id, record in gate_records(corpus, gate).items()
        if marks.get(record_id) == content_hash(record) or excepted.get(record_id) == content_hash(record)
    }


def excepted_hashes(gate: str, data: dict) -> dict[str, str]:
    """The exceptions ``data`` (a loaded ledger) holds for ``gate``, as ``id → hash``.

    An entry without a readable hash holds nothing: a hand-mangled section must not
    make a record look current, and must not trip a reader that expects objects.
    """
    section = data.get(EXCEPTIONS)
    gate_section = section.get(gate) if isinstance(section, dict) else None
    if not isinstance(gate_section, dict):
        return {}
    return {
        record_id: entry["hash"]
        for record_id, entry in gate_section.items()
        if isinstance(entry, dict) and isinstance(entry.get("hash"), str)
    }


def _check_gate(gate: str) -> None:
    """A misspelt gate must not pass as an empty list, nor land in the file as a section of its own."""
    if gate not in GATES:
        raise ValueError(f"nepoznata kapija: {gate!r}")


def _in_fixed_order(value: dict) -> dict:
    """Every object with its keys sorted, all the way down, so equal ledgers give equal bytes."""
    return {key: _in_fixed_order(item) if isinstance(item, dict) else item for key, item in sorted(value.items())}
