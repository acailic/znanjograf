"""Builds ``_site/``: the static site twice — Latin at the root, Cyrillic under ``cir/`` — plus data bundles.

Only the text a pupil or teacher reads is transliterated. Ids, enum values and option ids stay
as they are, so the engine behaves identically in both trees.
"""

from __future__ import annotations

import hashlib
import html
import re
import shutil
import tempfile
import threading
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from zg import corpus as corpus_module
from zg import jsonio, ledger, meta, paths, topicpage, wording
from zg.mathcheck import parse_answer, rational
from zg.translit import rules as translit

LAT, CYR = "lat", "cyr"
DATA_DIR = "podaci"
MIRROR = "cir"
AREAS = ("numbers", "geometry", "data")
# Keys whose string values are machine values, never text to transliterate.
KEEP_KEYS = frozenset({"id", "outcome", "area", "level", "kind", "symbol", "edition", "match", "hours", "page", "applies_from", "strength"})
MANIFEST = "manifest.json"

_JS_STRING = re.compile(r"""("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)(\s*:)?""", re.S)
_JS_INTERP = re.compile(r"(\$\{[^}]*\})")  # the capturing group keeps each ${…} in the split
# The static text of a page: its title, its <noscript> sentence and the fallback inside <main>
# that the page script replaces (it must be readable before, or without, the script).
_HTML_TEXT = re.compile(r"(<(?:title|noscript|main)\b[^>]*>)(.*?)(</(?:title|noscript|main)>)", re.S | re.I)
_TITLE_TEXT = re.compile(r"<title\b[^>]*>(.*?)</title>", re.S | re.I)
# A page carries this mark where the notice about unfinished content belongs (right after the
# header). The build replaces it with the notice, or with nothing once every grade has questions.
DRAFT_MARK = "<!--zg:draft-->"
# A page carries this mark in its head where the build writes the description, canonical link,
# alternates between the scripts, Open Graph tags and JSON-LD.
HEAD_MARK = "<!--zg:head-->"
# The notice as the build writes it: a note, read once, in reading order (it is no landmark).
DRAFT_BLOCK = '<div class="zg-wrap zg-draft" role="note"><p class="zg-note zg-note-warn">{notice}</p></div>\n'
# A shell carries a font preload per subset, tagged with who needs it: "shared" is the Latin
# base where digits and punctuation live, kept by both trees; "lat" is the Latin extended
# subset (Serbian diacritics), kept by the Latin tree only; "cyr" belongs to the mirror alone.
FONT_LINK = re.compile(r'(?m)^[ \t]*<link\b[^>]*\bdata-zg-font="(shared|lat|cyr)"[^>]*>[ \t]*\n')
STATIC_TEXT_MARKERS = {
    "<!--zg:static:common.fallback.file-->": "common.fallback.file",
    "<!--zg:static:common.noscript-->": "common.noscript",
}


# ----- public ----------------------------------------------------------------------

def build_site(root: Path | str | None = None, out: Path | str | None = None, site_src: Path | str | None = None) -> dict:
    """Write the whole site for both scripts. Returns the manifest."""
    root = Path(root) if root is not None else paths.ROOT
    out = Path(out) if out is not None else root / "_site"
    source = Path(site_src) if site_src is not None else paths.SITE_SRC
    corpus = corpus_module.Corpus.load("math", root=root)
    if out.exists():
        shutil.rmtree(out)
    notice = draft_notice(corpus)
    passed = _passed(corpus)
    origin = paths.site_origin(root)
    notices = {LAT: notice, CYR: None if notice is None else translit.to_cyrillic(notice, corpus.lexicon)}
    for target, script in ((out, LAT), (out / MIRROR, CYR)):
        _copy_site(source, target)
        _fill_static_text(target)
        if script == CYR:
            _adapt_tree(target, corpus.lexicon)
        _write_pages(target, corpus, script, passed, origin)
        _fill_head(target, script, origin, corpus)
        _fill_fonts(target, script)
        _fill_draft(target, notices[script])
        _write_bundles(target / DATA_DIR, corpus, script, passed)
    pages = meta.sitemap_urls(corpus, origin)
    (out / "sitemap.xml").write_text(meta.sitemap_xml(pages), encoding="utf-8")
    (out / "robots.txt").write_text(meta.robots_txt(origin), encoding="utf-8")
    manifest = {"data": jsonio.sha256_obj(_index(corpus, _keep, passed)), "script": _script_hash(source), "built": _now()}
    jsonio.dump(manifest, out / MANIFEST)
    return manifest


def check_site(root: Path | str | None = None, out: Path | str | None = None, site_src: Path | str | None = None) -> list[str]:
    """Rebuild into a temporary directory and list every file that would differ from ``out``."""
    root = Path(root) if root is not None else paths.ROOT
    out = Path(out) if out is not None else root / "_site"
    if not out.exists():
        return [f"{out.name}/ ne postoji; pokreni: python3 -m zg build"]
    with tempfile.TemporaryDirectory() as tmp:
        fresh = Path(tmp) / "site"
        build_site(root, fresh, site_src)
        return _diff_trees(fresh, out)


class _Server(ThreadingHTTPServer):
    # A browser opens about six connections at once and the browser tests run several browsers.
    # The default backlog of five overflows, and macOS answers an overflowed backlog with a
    # reset rather than a retry, so a page loses its module scripts and never starts.
    request_queue_size = 128


def make_server(root: Path | str | None = None, port: int = 8765) -> ThreadingHTTPServer:
    """The server of ``serve``, bound but not started; it rebuilds whenever a source file is newer than the built site."""
    root = Path(root) if root is not None else paths.ROOT
    out = root / "_site"
    rebuilding = threading.Lock()

    class Handler(SimpleHTTPRequestHandler):
        def do_GET(self) -> None:  # noqa: N802 — the name is the http.server API
            # One rebuild at a time: build_site removes _site before writing it again, and a
            # second request rebuilding beside it would delete or serve half a tree.
            with rebuilding:
                if _stale(root, out):
                    build_site(root, out)
            super().do_GET()

    def factory(*args, **kwargs) -> Handler:
        return Handler(*args, directory=str(out), **kwargs)

    if not out.exists():
        build_site(root, out)
    return _Server(("127.0.0.1", port), factory)


def serve(root: Path | str | None = None, port: int = 8765) -> None:
    """Local server that rebuilds whenever a source file is newer than the built site."""
    with make_server(root, port) as httpd:
        print(f"Znanjograf: http://127.0.0.1:{port}/  (Ctrl+C za kraj)")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass


# ----- site tree --------------------------------------------------------------------

def _copy_site(source: Path, target: Path) -> None:
    if not source.exists():
        target.mkdir(parents=True)
        return
    shutil.copytree(source, target, ignore=shutil.ignore_patterns(DATA_DIR))


def draft_notice(corpus: corpus_module.Corpus) -> str | None:
    """What a reader must know before relying on the site while the content is still being written.

    Says which grades have their program and which have topics with questions, so that nobody is
    sent to a diagnosis that has nothing to ask. ``None`` once every grade has questions, whatever
    the programs: the notice must not outlast the state it describes.
    """
    every = sorted(corpus.grades)
    asked = sorted({
        corpus.topics[record["topic"]]["grade"]
        for record in corpus.questions.values()
        if record.get("topic") in corpus.topics
    })
    if not every or asked == every:
        return None
    with_program = sorted({edition.grade for edition in corpus.editions.values()})
    if with_program:
        program = f"Nastavni program je upisan {wording.grades_text(with_program, every)}"
    else:
        program = "Nastavni program nije još upisan ni za jedan razred"
    if asked:
        waiting = [grade for grade in every if grade not in asked]
        content = f"teme i zadaci su upisani {wording.grades_text(asked, every)}, a {wording.grades_text(waiting, every)} su u pripremi"
    else:
        content = "teme i zadaci još nisu upisani ni za jedan razred, pa dijagnostika trenutno nema od čega da pita"
    return f"Sadržaj se još upisuje: ovo je rana javna verzija. {program}; {content}."


def _fill_draft(target: Path, notice: str | None) -> None:
    """Put ``notice`` where each page carries ``DRAFT_MARK``, and take the mark away when there is none.

    The mark itself is replaced wherever it stands, so one that is not on a line of its own is not
    left behind unnoticed.
    """
    block = "" if notice is None else DRAFT_BLOCK.format(notice=html.escape(notice))
    for file in target.rglob("*.html"):
        content = file.read_text(encoding="utf-8")
        if DRAFT_MARK in content:
            file.write_text(content.replace(DRAFT_MARK, block), encoding="utf-8")


def _fill_fonts(target: Path, script: str) -> None:
    """Drop every font preload this tree does not render: keep the shared Latin base and its own script."""
    for file in target.rglob("*.html"):
        content = file.read_text(encoding="utf-8")
        updated = FONT_LINK.sub(
            lambda match: match.group(0) if match.group(1) in ("shared", script) else "", content
        )
        if updated != content:
            file.write_text(updated, encoding="utf-8")


def _has_string(source: str, key: str) -> bool:
    return re.search(rf'(?m)^\s*(?:"{re.escape(key)}"|{re.escape(key)}): "', source) is not None


def _string_values(source: str, keys, where: str = "strings.js") -> dict[str, str]:
    """The values of ``keys`` as strings.js writes them: one quoted key and one plain value per line."""
    values = {}
    for key in keys:
        pattern = rf'(?m)^\s*(?:"{re.escape(key)}"|{re.escape(key)}): "([^"\\\n]*)",?$'
        match = re.search(pattern, source)
        if match is None:
            raise ValueError(f"{where}: nedostaje tekst za ključ {key}")
        values[key] = match.group(1)
    return values


def _fill_static_text(target: Path) -> None:
    """Expand shell-message markers from strings.js before building either script tree."""
    files = list(target.rglob("*.html"))
    has_marker = any(
        "<!--zg:static:" in file.read_text(encoding="utf-8")
        for file in files
    )
    if not has_marker:
        return
    strings_file = target / "js" / "strings.js"
    if not strings_file.is_file():
        raise ValueError(f"{strings_file}: nedostaje izvor statičkih poruka")
    source = strings_file.read_text(encoding="utf-8")
    values = _string_values(source, STATIC_TEXT_MARKERS.values(), str(strings_file))

    for file in files:
        content = file.read_text(encoding="utf-8")
        updated = content
        for marker, key in STATIC_TEXT_MARKERS.items():
            if marker in updated:
                updated = updated.replace(marker, html.escape(values[key]))
        if "<!--zg:static:" in updated:
            raise ValueError(f"{file}: nepoznata oznaka statičke poruke")
        if updated != content:
            file.write_text(updated, encoding="utf-8")


def _adapt_tree(target: Path, lexicon: dict[str, str]) -> None:
    """Turn the copied Latin tree into the Cyrillic mirror."""
    for file in target.rglob("*.html"):
        text = file.read_text(encoding="utf-8")
        text = _HTML_TEXT.sub(lambda m: m.group(1) + translit.to_cyrillic(m.group(2), lexicon) + m.group(3), text)
        text = text.replace('data-pismo="lat"', 'data-pismo="cyr"').replace('lang="sr-Latn"', 'lang="sr-Cyrl"')
        file.write_text(text, encoding="utf-8")
    strings = target / "js" / "strings.js"
    if strings.exists():
        strings.write_text(_translit_js_strings(strings.read_text(encoding="utf-8"), lexicon), encoding="utf-8")


def _fill_head(target: Path, script: str, origin: str, corpus: corpus_module.Corpus) -> None:
    """Put the head block where each page carries ``HEAD_MARK`` (see zg/meta.py)."""
    strings_file = target / "js" / "strings.js"
    source = None
    text = _text_factory(script, corpus.lexicon)
    for file in target.rglob("*.html"):
        content = file.read_text(encoding="utf-8")
        if HEAD_MARK not in content:
            continue
        if source is None:
            if not strings_file.is_file():
                raise ValueError(f"{strings_file}: nedostaje izvor opisa stranica")
            source = strings_file.read_text(encoding="utf-8")
        rel = file.relative_to(target).as_posix()
        title = _TITLE_TEXT.search(content)
        page_title = html.unescape(title.group(1)) if title else ""
        canonical, alternates = None, True
        if rel.startswith("tema/"):
            description, jsonld, canonical, alternates = _tema_head(rel, source, str(strings_file), corpus, text, origin, script)
        else:
            page = meta.page_id(rel)
            if page is None:
                raise ValueError(f"{file}: nepoznata stranica za {HEAD_MARK}")
            key = f"page.{page}.description"
            description = _string_values(source, (key,), str(strings_file))[key]
            jsonld = None
            if page in meta.JSONLD_PAGES:
                site = _string_values(source, ("site.name", "site.description"), str(strings_file))
                jsonld = meta.jsonld_page(origin, script, site["site.name"], site["site.description"])
        block = meta.head_markup(rel, page_title, description, script, origin, jsonld, text,
                                 canonical=canonical, alternates=alternates)
        file.write_text(content.replace(HEAD_MARK, block), encoding="utf-8")


def _tema_head(rel: str, source: str, where: str, corpus: corpus_module.Corpus, text, origin: str,
               script: str) -> tuple[str, dict | None, str | None, bool]:
    """The description, JSON-LD and canonical overrides of a generated topic page, a hub or an alias page."""
    if rel == "tema/index.html":
        description = _string_values(source, ("topic.hub.description",), where)["topic.hub.description"]
        return description, None, None, True
    topic_id = rel.split("/")[1]
    if topic_id in corpus.topics:
        labels = _string_values(source, ("topic.meta.description", "topic.hub.title"), where)
        topic = corpus.topics[topic_id]
        description = topicpage.fill_template(labels["topic.meta.description"], {
            "name": text(topic.get("name") or ""),
            "grade": topic.get("grade") or "",
            "summary": text(meta.plain_summary(topic.get("summary") or "")),
        })
        return description, topicpage.jsonld_topic(topic, origin, script, labels["topic.hub.title"]), None, True
    if topic_id in corpus.aliases:
        description = _string_values(source, ("topic.alias.description",), where)["topic.alias.description"]
        targets = corpus.aliases[topic_id]
        if isinstance(targets, list) and len(targets) == 1 and targets[0] in corpus.topics:
            prefix = "/cir" if script == "cyr" else ""
            return description, None, f"{origin}{prefix}/tema/{targets[0]}/", False
        return description, None, "", False
    raise ValueError(f"{rel}: nepoznata stranica teme")


def _write_pages(target: Path, corpus: corpus_module.Corpus, script: str, passed: dict, origin: str) -> None:
    """Write one static page per topic, a page per alias and the hub (see zg/topicpage.py)."""
    strings_file = target / "js" / "strings.js"
    if not strings_file.is_file():
        return
    source = strings_file.read_text(encoding="utf-8")
    if not _has_string(source, "topic.title"):
        return  # a tree whose site has no topic sentences gets no generated pages
    labels = _string_values(source, topicpage.TOPIC_KEYS, str(strings_file))
    text = _text_factory(script, corpus.lexicon)
    records = topicpage.records(corpus, passed)
    for record in records.values():
        file = target / "tema" / record["id"] / "index.html"
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(topicpage.page_html(record, records, labels, script, text, origin), encoding="utf-8")
    for alias, targets in sorted(corpus.aliases.items()):
        if not isinstance(targets, list) or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", alias):
            raise ValueError(f"alias „{alias}“ nije bezbedan za adresu stranice")
        file = target / "tema" / alias / "index.html"
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(topicpage.alias_html(alias, targets, records, labels, script, text), encoding="utf-8")
    hub = target / "tema" / "index.html"
    hub.write_text(topicpage.hub_html(records, labels, script, text), encoding="utf-8")


def _translit_js_strings(text: str, lexicon: dict[str, str]) -> str:
    """Transliterate the string literals of a JS file that are values, leaving keys and code alone."""

    def replace(match: re.Match) -> str:
        literal, colon = match.group(1), match.group(2)
        if colon:  # an object key written in quotes
            return match.group(0)
        quote, body = literal[0], literal[1:-1]
        pieces = _JS_INTERP.split(body)  # alternates: static text, ${…}, static text, …
        for index in range(0, len(pieces), 2):
            pieces[index] = translit.to_cyrillic(pieces[index], lexicon)
        return quote + "".join(pieces) + quote

    return _JS_STRING.sub(replace, text)


def _script_hash(source: Path) -> str:
    digest = hashlib.sha256()
    files = [p for p in source.rglob("*") if p.is_file()] if source.exists() else []
    for file in sorted(files):
        if DATA_DIR in file.relative_to(source).parts:
            continue
        digest.update(file.relative_to(source).as_posix().encode("utf-8"))
        digest.update(b"\0")
        digest.update(hashlib.sha256(file.read_bytes()).digest())
    return digest.hexdigest()


def _now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _stale(root: Path, out: Path) -> bool:
    manifest = out / MANIFEST
    if not manifest.exists():
        return True
    stamp = manifest.stat().st_mtime
    for folder in (paths.SITE_SRC, root / "data"):
        if folder.exists() and any(p.stat().st_mtime > stamp for p in folder.rglob("*") if p.is_file()):
            return True
    return False


def _diff_trees(fresh: Path, built: Path) -> list[str]:
    def files(base: Path) -> dict[str, Path]:
        return {p.relative_to(base).as_posix(): p for p in base.rglob("*") if p.is_file()}

    left, right = files(fresh), files(built)
    differences = []
    for name in sorted(set(left) | set(right)):
        if name not in left:
            differences.append(f"{name}: višak u izgrađenom sajtu")
        elif name not in right:
            differences.append(f"{name}: nedostaje u izgrađenom sajtu")
        elif name == MANIFEST:
            if _without_built(left[name]) != _without_built(right[name]):
                differences.append(f"{name}: drugačiji sadržaj")
        elif left[name].read_bytes() != right[name].read_bytes():
            differences.append(f"{name}: drugačiji sadržaj")
    return differences


def _without_built(path: Path) -> dict:
    data = jsonio.load(path)
    data.pop("built", None)
    return data


# ----- README in Cyrillic ---------------------------------------------------------------

# Fenced code, inline code and link targets stay as they are; only prose is transliterated.
_MD_PROTECTED = re.compile(r"(```.*?```|`[^`\n]*`|\]\([^)\n]*\))", re.S)


def cyrillic_readme(text: str, lexicon: dict[str, str]) -> str:
    """The Cyrillic twin of a Markdown file: prose transliterated, code and link targets kept."""
    parts = _MD_PROTECTED.split(text)
    for index in range(0, len(parts), 2):
        parts[index] = translit.to_cyrillic(parts[index], lexicon)
    return "".join(parts)


# ----- data bundles -------------------------------------------------------------------

def _keep(text):  # the Latin "transliteration"
    return text


def _text_factory(script: str, lexicon: dict[str, str]):
    if script == LAT:
        return _keep
    return lambda text: "" if text is None else translit.to_cyrillic(str(text), lexicon)


def _write_bundles(data_dir: Path, corpus: corpus_module.Corpus, script: str, passed: dict) -> None:
    text = _text_factory(script, corpus.lexicon)
    jsonio.dump(_index(corpus, text, passed), data_dir / f"index.{script}.json")
    for grade in corpus.grades:
        jsonio.dump(_grade(corpus, grade, text, passed), data_dir / f"g{grade}.{script}.json")
    for edition_id, edition in corpus.editions.items():
        jsonio.dump(_outcomes(edition, text), data_dir / "ishodi" / f"{edition_id}.{script}.json")


# The gates that look at questions; ``edges`` looks at edges and goes into the index.
QUESTION_GATES = ("verify", "blind-solve", "classify", "cueing")


def _passed(corpus: corpus_module.Corpus) -> dict:
    """Per gate, the ids the ledger in the corpus root holds a current hash for; ``{}`` without a ledger.

    The site shows these counts next to a topic (spec 12.1). A gate that never ran passes
    nothing, which is what its empty set says.
    """
    path = corpus.root / "data" / "ledger.json"
    if not path.exists():
        return {}
    return {gate: ledger.passed(gate, corpus, path) for gate in ledger.GATES}


# In a figure, ``unit`` is a unit symbol ("cm"), not the name of a program theme.
FIGURE_KEYS = KEEP_KEYS | {"unit"}


def _deep(value, text, key=None, keep=KEEP_KEYS):
    """Transliterate every string under ``value`` except machine values (see ``keep``)."""
    if isinstance(value, str):
        return value if key in keep else text(value)
    if isinstance(value, list):
        return [_deep(item, text, key, keep) for item in value]
    if isinstance(value, dict):
        return {name: _deep(item, text, name, keep) for name, item in value.items()}
    return value


def _published_exam_id(corpus: corpus_module.Corpus) -> str | None:
    """The id of the exam map the index bundle publishes: the first, in id order, that has a list of areas."""
    for exam_id in sorted(corpus.exams):
        record = corpus.exams[exam_id]
        if isinstance(record, dict) and isinstance(record.get("areas"), list):
            return exam_id
    return None


def _exam(corpus: corpus_module.Corpus, text) -> dict | None:
    """The exam-area map for the index bundle: ids stay, only area names are text; dates are machine values."""
    exam_id = _published_exam_id(corpus)
    if exam_id is not None:
        record = corpus.exams[exam_id]
        areas = record["areas"]
        exam = {
            "exam": exam_id,
            "areas": [
                {
                    "id": area.get("id"),
                    "name": text(area.get("name")),
                    "topics": [topic for topic in area.get("topics") or [] if isinstance(topic, str)],
                }
                for area in areas
                if isinstance(area, dict) and isinstance(area.get("id"), str)
            ],
        }
        dates = record.get("dates")
        if isinstance(dates, dict) and dates:
            exam["dates"] = {day: day_date for day, day_date in dates.items() if isinstance(day, str) and isinstance(day_date, str)}
        return exam
    return None


def _exam_frequency(corpus: corpus_module.Corpus) -> tuple[dict, dict]:
    """How often each topic was on the real tests, and how many tasks an area carries on average.

    ``examWeights`` counts the tasks whose main topic (the first listed) a topic is, with
    the years they came from; a topic listed only beside the main one is used in the
    solution but is not what the task measures, so it carries no weight.
    ``examAreaTasks`` averages the tasks of an area over every mapped year, so the
    site can say how much of the test the area is worth. Both are machine values.
    Only the June tests (``redovni``) filed under the published exam map count: a test of
    another map or another variant would weigh topics against areas it does not share.
    """
    published = _published_exam_id(corpus)
    counts: dict[str, int] = {}
    years: dict[str, set[int]] = {}
    per_year: list[dict[str, int]] = []
    for exam_year in corpus.exam_years():
        if exam_year.exam != published or exam_year.test != "redovni":
            continue
        area_counts: dict[str, int] = {}
        for task in exam_year.tasks:
            main = corpus_module.main_topic(task)
            if main is not None:
                counts[main] = counts.get(main, 0) + 1
                years.setdefault(main, set()).add(exam_year.year)
            area = task.get("area")
            if isinstance(area, str):
                area_counts[area] = area_counts.get(area, 0) + 1
        per_year.append(area_counts)
    weights = {
        topic_id: {"count": counts[topic_id], "years": sorted(year for year in years[topic_id] if isinstance(year, int))}
        for topic_id in sorted(counts)
    }
    area_tasks = {
        area: round(sum(counts_by_year.get(area, 0) for counts_by_year in per_year) / len(per_year), 2)
        for area in sorted({name for counts_by_year in per_year for name in counts_by_year})
    }
    return weights, area_tasks


def _index(corpus: corpus_module.Corpus, text, passed: dict | None = None) -> dict:
    passed = passed or {}
    topics, units = [], {}
    for record in corpus.topic_list:
        topic_id = record.get("id")
        if not isinstance(topic_id, str) or corpus.topics.get(topic_id) is not record:
            continue  # a duplicate id: the first occurrence is the topic
        grade, unit = record.get("grade"), record.get("unit")
        topics.append({
            "id": topic_id, "grade": grade, "area": record.get("area"), "unit": text(unit),
            "kind": record.get("kind"), "name": text(record.get("name")),
        })
        if isinstance(grade, int):
            names = units.setdefault(str(grade), [])
            if unit not in names:
                names.append(unit)
    grade_by_topic = {topic_id: record.get("grade") for topic_id, record in corpus.topics.items()}
    questions_by_grade = {str(grade): 0 for grade in corpus.grades}
    for question in corpus.questions.values():
        grade = grade_by_topic.get(question.get("topic"))
        if isinstance(grade, int):
            questions_by_grade[str(grade)] = questions_by_grade.get(str(grade), 0) + 1
    exam_weights, exam_area_tasks = _exam_frequency(corpus)
    return {
        "subject": corpus.subject,
        "name": text(corpus.meta.get("name", "Matematika")),
        "grades": list(corpus.grades),
        "areas": corpus.meta.get("areas", list(AREAS)),
        "topics": topics,
        "edges": [[e.get("topic"), e.get("requires"), e.get("strength")] for e in corpus.edge_list],
        "edgeReasons": {f"{e.get('topic')}>{e.get('requires')}": text(e.get("reason", "")) for e in corpus.edge_list},
        "passedEdges": None if not passed else [edge_id for edge_id in (ledger.edge_id(e) for e in corpus.edge_list) if edge_id in passed.get(ledger.EDGES, ())],
        "aliases": dict(corpus.aliases),
        "units": {grade: [text(name) for name in names] for grade, names in units.items()},
        "exam": _exam(corpus, text),
        "examWeights": exam_weights,
        "examAreaTasks": exam_area_tasks,
        "counts": {"topics": len(topics), "edges": len(corpus.edge_list), "questions": len(corpus.questions)},
        "questionsByGrade": questions_by_grade,
    }


def _grade(corpus: corpus_module.Corpus, grade: int, text, passed: dict | None = None) -> dict:
    topics = {}
    for topic_id, record in corpus.topics.items():
        if record.get("grade") != grade:
            continue
        topics[topic_id] = {
            "summary": text(record.get("summary", "")),
            "mastery": [text(item) for item in record.get("mastery", [])],
            "curriculum": _deep(record.get("curriculum", []), text),
            "review": _deep(corpus.review.get(topic_id) or None, text),
        }
        if isinstance(record.get("root_reason"), str):
            topics[topic_id]["root_reason"] = text(record["root_reason"])
    questions = {}
    for question_id, record in corpus.questions.items():
        if record.get("topic") not in topics:
            continue
        item = {key: record[key] for key in ("level", "type", "prompt", "answer", "round_to", "explanation", "points_to") if key in record}
        item["prompt"] = text(item.get("prompt", ""))
        item["explanation"] = text(item.get("explanation", ""))
        if "figure" in record:
            item["figure"] = _deep(record["figure"], text, keep=FIGURE_KEYS)
        if "choices" in record:
            item["choices"] = [{"id": choice.get("id"), "text": text(choice.get("text"))} for choice in record["choices"]]
        if record.get("type") == "numeric" and isinstance(record.get("answer"), str):
            value = parse_answer(record["answer"], canonical=True)
            if value is not None:
                item["answerRational"] = rational(value, record.get("round_to"))
        questions[question_id] = item
    bundle = {"topics": topics, "questions": questions}
    if passed:
        bundle["passed"] = {gate: [question_id for question_id in questions if question_id in passed.get(gate, ())] for gate in QUESTION_GATES}
    return bundle


def _outcomes(edition: corpus_module.Edition, text) -> dict:
    return {
        "edition": edition.id,
        "grade": edition.grade,
        "applies_from": edition.raw.get("applies_from"),
        "themes": _deep(edition.raw.get("themes") or [], text),
        "outcomes": _deep(edition.raw.get("outcomes") or [], text),
    }
