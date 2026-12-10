"""The dated data release: the source data, both script bundles and a generated PODACI.md in one
deterministic zip a programmer can cite. Nothing in the package carries the wall clock."""

from __future__ import annotations

import os
import re
import zipfile
from datetime import date
from pathlib import Path

from zg import report
from zg.corpus import Corpus

VERSION_RE = re.compile(r"^v(\d{4})\.(\d{2})\.(\d{2})(\.\d+)?$")
TOP_DIR = "znanjograf-podaci-{version}/"
FIXED_TIME = (1980, 1, 1, 0, 0, 0)
SOURCES = ("LICENSE-DATA", "CITATION.cff")
CITATION = "Znanjograf, {version}, https://github.com/acailic/znanjograf"


def check_version(version: str) -> None:
    """The version is a real date in the ``vGGGG.MM.DD`` form (a second release that day adds ``.N``)."""
    match = VERSION_RE.match(version or "")
    if match is None:
        raise ValueError(f"verzija „{version}“ nije oblika vGGGG.MM.DD (ili vGGGG.MM.DD.N)")
    year, month, day = int(match.group(1)), int(match.group(2)), int(match.group(3))
    try:
        date(year, month, day)
    except ValueError:
        raise ValueError(f"verzija „{version}“ nosi datum koji ne postoji: {year:04d}-{month:02d}-{day:02d}") from None


def exam_paragraph(corpus: Corpus) -> list[str]:
    """The exam line under the counts table: empty while no exam test is mapped, so the README
    names only what the package carries."""
    line = report.exam_tasks_line(corpus)
    if not line:
        return []
    lines = [
        line + " — zadaci završnog ispita iz matematike po godinama (`izvor/data/math/exam-tasks/`):",
        "za svaki zadatak samo broj, zvanična oblast, nivo i teme, bez teksta zadatka i bez rešenja;",
    ]
    if any(exam_year.test != "redovni" for exam_year in corpus.exam_years()):
        lines.append("paralelne forme istog testa (varijanta `redovni-N`) mapirane su, ali ne ulaze u učestanost tema na sajtu;")
    lines.extend(["mapa oblasti ispita je u `izvor/data/math/exam/`.", ""])
    return lines


def data_readme(corpus: Corpus, version: str) -> str:
    """PODACI.md: what the package is, the counts, the gate state per grade, the licence and the caveat."""
    status = report.status(corpus)
    lines = [
        "# Podaci Znanjografa",
        "",
        f"Verzija: {version}. Datum izdanja je u nazivu verzije.",
        "",
        "Ovo je izdanje podataka projekta Znanjograf: grafa znanja iz matematike za srpsku osnovnu školu",
        "(1–8. razred), s temama, granama i bankom zadataka, u oba pisma.",
        "",
        "## Šta paket sadrži",
        "",
        "- `izvor/data/` — izvorni podaci, kako ih alat čita;",
        "- `lat/podaci/` — spremljeni paketi za sajt na latinici;",
        "- `cir/podaci/` — isti paketi na ćirilici;",
        "- `PODACI.md` — ovaj opis, `LICENSE-DATA` — licenca podataka, `CITATION.cff` — kako se projekat citira.",
        "",
        "## Koliko čega ima",
        "",
        "Brojevi u tabeli dolaze iz alata, ne iz ruke.",
        "",
        report.readme_block(corpus),
        "",
        *exam_paragraph(corpus),
        "## Stanje provera po razredima",
        "",
        "| Razred | Kapije |",
        "|---|---|",
    ]
    for grade, row in status["grades"].items():
        gates = []
        for gate, data in row["gates"].items():
            if data.get("never_run"):
                gates.append(f"{gate}: nije pokrenuto")
            else:
                gates.append(f"{gate}: {data['verified']} provereno, {len(data['stale'])} zastarelo")
        lines.append(f"| {grade}. razred | " + "; ".join(gates) + " |")
    lines += [
        "",
        "Kapija „edges“ gleda grane, a ostale zadatke. Zastareo je zapis koji je promenjen od poslednje provere.",
        "",
        "## Licenca i citiranje",
        "",
        "Podaci su objavljeni pod licencom CC BY 4.0 (vidi `LICENSE-DATA`); kod projekta je pod licencom MIT.",
        "Citiraj: " + CITATION.format(version=version),
        "",
        "## Upozorenje",
        "",
        "Sadržaj su napisali AI agenti i nije ga pregledao nastavnik. Tabela iznad kaže šta je stvarno provereno;",
        "ono što u njoj nije navedeno nije provereno.",
        "",
    ]
    return "\n".join(lines)


def entries(root: Path, site: Path, version: str) -> list[tuple[str, Path | bytes]]:
    """Archive path → source, sorted by archive path: the README, the licence, the data and both bundles."""
    root, site = Path(root), Path(site)
    top = TOP_DIR.format(version=version)
    corpus = Corpus.load("math", root=root)
    found: list[tuple[str, Path | bytes]] = [(top + "PODACI.md", data_readme(corpus, version).encode("utf-8"))]
    for name in SOURCES:
        file = root / name
        if file.is_file():
            found.append((top + name, file))
    for file in sorted((root / "data").rglob("*.json")):
        relative = file.relative_to(root)
        if any(part.startswith(".") or part == "__pycache__" for part in relative.parts):
            continue
        found.append((top + "izvor/" + relative.as_posix(), file))
    for tree, folder in (("lat", site / "podaci"), ("cir", site / "cir" / "podaci")):
        for file in sorted(folder.rglob("*")):
            if file.is_file():
                found.append((top + tree + "/podaci/" + file.relative_to(folder).as_posix(), file))
    found.sort(key=lambda pair: pair[0])
    return found


def package(root: Path, site: Path, version: str, out_dir: Path, force: bool = False) -> Path:
    """Write ``out_dir/znanjograf-podaci-<version>.zip``; the same tree always gives the same bytes."""
    check_version(version)
    out_dir = Path(out_dir)
    path = out_dir / f"znanjograf-podaci-{version}.zip"
    if path.exists() and not force:
        raise FileExistsError(f"{path}: izdanje te verzije već postoji (probaj --force)")
    out_dir.mkdir(parents=True, exist_ok=True)
    partial = path.with_suffix(".zip.tmp")
    try:
        with zipfile.ZipFile(partial, "w", zipfile.ZIP_DEFLATED) as archive:
            for name, source in entries(root, site, version):
                info = zipfile.ZipInfo(name, date_time=FIXED_TIME)
                info.external_attr = 0o644 << 16
                info.compress_type = zipfile.ZIP_DEFLATED
                data = source if isinstance(source, bytes) else Path(source).read_bytes()
                archive.writestr(info, data)
        os.replace(partial, path)
    finally:
        partial.unlink(missing_ok=True)
    return path
