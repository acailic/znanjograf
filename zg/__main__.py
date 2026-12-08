"""Command line: ``python3 -m zg <command>``. ``all`` is the only command CI needs."""

from __future__ import annotations

import argparse
import importlib
import json
from fractions import Fraction
from pathlib import Path

from zg import corpus as corpus_module
from zg import issues as issues_module
from zg import build, jsonio, paths, release as release_module

# A gate is a module with ``run(corpus, issues)`` (mathcheck names it ``verify``).
GATES: dict[str, list[str]] = {
    "validate": ["zg.checks.schema", "zg.checks.graph", "zg.checks.coverage", "zg.checks.bank", "zg.checks.figure", "zg.checks.textbooks"],
    "verify": ["zg.mathcheck"],
    "lint": ["zg.lint.notation", "zg.lint.text", "zg.lint.links"],
}
NOT_IMPLEMENTED = 2


def _load(module_name: str):
    """Import a module; None while it does not exist yet (a real import error still raises)."""
    try:
        return importlib.import_module(module_name)
    except ModuleNotFoundError as exc:
        missing = exc.name or ""
        if missing == module_name or missing.startswith(module_name + ".") or missing.startswith("zg."):
            return None  # the module, or a zg module it needs, does not exist yet
        raise


def run_gate(name: str, args: argparse.Namespace) -> int:
    corpus = corpus_module.Corpus.load(args.subject, root=args.root)
    issues = issues_module.Issues()
    # A file that could not be load must fail every gate: schema reports it for validate itself.
    if name != "validate":
        for path, message in corpus.load_errors:
            issues.add(path, "-", "V1-duplicate-key" if "dupliran ključ" in message else "V1-json", message)
    missing = []
    for module_name in GATES[name]:
        module = _load(module_name)
        if module is None:
            missing.append(module_name)
            continue
        gate = module.verify if module_name == "zg.mathcheck" else module.run
        gate(corpus, issues)
    if missing:
        print(f"nije implementirano: {', '.join(missing)}")
        return NOT_IMPLEMENTED
    return 1 if issues.report() else 0


def run_build(args: argparse.Namespace) -> int:
    build = _load("zg.build")
    if build is None:
        print("nije implementirano: zg.build")
        return NOT_IMPLEMENTED
    if not args.check:
        build.build_site(root=args.root)
        print(f"izgrađeno: {paths.SITE_OUT if args.root is None else Path(args.root) / '_site'}")
        return 0
    differences = build.check_site(root=args.root)
    if differences:
        print("_site nije ažuriran; pokreni: python3 -m zg build")
        for line in differences:
            print(f"  {line}")
        return 1
    print("OK")
    return 0


def run_serve(args: argparse.Namespace) -> int:
    build = _load("zg.build")
    if build is None:
        print("nije implementirano: zg.build")
        return NOT_IMPLEMENTED
    build.serve(root=args.root, port=args.port)
    return 0


README_BEGIN, README_END = "<!-- zg:stats -->", "<!-- /zg:stats -->"


def _with_stats_block(text: str, block: str) -> str:
    """Put ``block`` between the markers, adding them at the end when they are missing."""
    if README_BEGIN in text and README_END in text:
        head, rest = text.split(README_BEGIN, 1)
        _, tail = rest.split(README_END, 1)
        return f"{head}{README_BEGIN}\n{block.rstrip()}\n{README_END}{tail}"
    return f"{text.rstrip()}\n\n{README_BEGIN}\n{block.rstrip()}\n{README_END}\n"


def _rel(root: Path, path: Path) -> str:
    """The path as a reader types it: relative to the root, with forward slashes."""
    try:
        return path.relative_to(root).as_posix()
    except ValueError:
        return str(path)


def run_report(args: argparse.Namespace) -> int:
    report = _load("zg.report")
    if report is None:
        print("nije implementirano: zg.report")
        return NOT_IMPLEMENTED
    corpus = corpus_module.Corpus.load(args.subject, root=args.root)
    if not (args.check or args.write):
        print(report.dumps_stats(corpus))
        line = report.exam_tasks_line(corpus)
        if line:
            print(line)
        return 0
    root = paths.ROOT if args.root is None else Path(args.root)
    readme, twin = root / "README.md", root / "README.cir.md"
    if not readme.exists():
        print(f"{readme}: ne postoji; pokreni: python3 -m zg report --write")
        return 1
    files = report.doc_files(root)
    texts: dict[Path, str] = {}
    failed = False
    for path in files:
        try:
            texts[path] = _read_text(path)
        except ValueError as exc:
            print(f"{_rel(root, path)}: {exc}")
            failed = True
    if args.write:
        if failed:
            return 1
        filled: dict[Path, str] = {}
        for path, text in texts.items():
            try:
                changed = report.fill_blocks(text, corpus)
            except ValueError as exc:
                print(f"{_rel(root, path)}: {exc}")
                failed = True
                break
            if path == readme and report.START not in changed:
                changed = _with_stats_block(changed, report.readme_block(corpus))
            filled[path] = changed
        if failed:
            return 1  # nothing is written: a file the tool cannot fill must not end up truncated
        written = []
        for path, changed in filled.items():
            if changed != texts[path]:
                path.write_text(changed, encoding="utf-8")
                written.append(_rel(root, path))
        twin.write_text(build.cyrillic_readme(filled[readme], corpus.lexicon), encoding="utf-8")
        names = ", ".join(written) if written else "ništa nije menjano"
        print(f"upisano: {names}; {twin.name}")
        return 0
    for path, text in texts.items():
        for name in report.stale_blocks(text, corpus):
            if name.startswith("?"):
                print(f"{_rel(root, path)}: nepoznat blok „{name[1:]}“; izbriši ga ili ispravi ime")
            else:
                print(f"{_rel(root, path)}: blok „{name}“ nije tekući; pokreni: python3 -m zg report --write")
            failed = True
    if readme in texts:
        if report.START not in texts[readme] or report.END not in texts[readme]:
            print(f"{_rel(root, readme)}: nedostaje blok „stats“; pokreni: python3 -m zg report --write")
            failed = True
        if not twin.exists() or twin.read_text(encoding="utf-8") != build.cyrillic_readme(texts[readme], corpus.lexicon):
            print("README.cir.md nije u skladu sa README.md; pokreni: python3 -m zg report --write")
            failed = True
    if not failed:
        print("OK")
    return 1 if failed else 0


def run_unmapped(args: argparse.Namespace) -> int:
    """Bring ``unmapped.json`` in line with the corpus: every outcome no topic carries, nothing else."""
    corpus = corpus_module.Corpus.load(args.subject, root=args.root)
    target = (paths.ROOT if args.root is None else Path(args.root)) / "data" / "curriculum" / "unmapped.json"
    current = corpus.unmapped if isinstance(corpus.unmapped, dict) else {}
    carried = {
        entry.get("outcome")
        for topic in corpus.topic_list
        if isinstance(topic, dict)
        for entry in topic.get("curriculum") or []
        if isinstance(entry, dict)
    }
    grade_of = {outcome_id: edition.grade for edition in corpus.editions.values() for outcome_id in edition.outcomes}
    wanted = {outcome_id for outcome_id in grade_of if outcome_id not in carried}
    unknown = sorted(outcome_id for outcome_id in current if outcome_id not in grade_of)
    added = sorted(wanted - set(current))
    removed = sorted(set(current) - wanted)
    merged = {outcome_id: current[outcome_id] for outcome_id in sorted(set(current) & wanted)}
    merged.update({outcome_id: f"Teme za {grade_of[outcome_id]}. razred još nisu upisane." for outcome_id in added})
    if args.write:
        jsonio.dump(merged, target)
    print(f"ishoda bez teme: {len(merged)} (dodato {len(added)}, uklonjeno {len(removed)}); nepoznatih stavki u spisku: {len(unknown)}")
    for outcome_id in added:
        print(f"  + {outcome_id}")
    for outcome_id in removed:
        print(f"  − {outcome_id}")
    stale = 1 if (added or removed or unknown) and not args.write else 0
    return stale


def run_blind(args: argparse.Namespace) -> int:
    """``blind sheet`` writes what an independent solver may see; ``blind diff`` reads what it answered."""
    blind = _load("zg.blind")
    if blind is None:
        print("nije implementirano: zg.blind")
        return NOT_IMPLEMENTED
    ledger = _load("zg.ledger") if args.stale else None
    if args.stale and ledger is None:
        print("nije implementirano: zg.ledger")
        return NOT_IMPLEMENTED
    corpus = corpus_module.Corpus.load(args.subject, root=args.root)

    def stale_ids() -> set[str]:
        """The grade's questions that changed since their last blind pass; the ledger is only read."""
        report = _load("zg.report")
        mine = {question.get("id") for question in report.questions_of_grade(corpus, args.grade)}
        path = corpus.root / "data" / "ledger.json"  # the ledger of this corpus, as zg.report finds it
        return {qid for qid in ledger.stale("blind-solve", corpus, path) if qid in mine}

    if args.action == "sheet":
        if args.out_dir is None and args.slices is not None:
            print("--slices ima smisla samo uz --out-dir")
            return 1
        if args.slices is not None and args.slices < 1:
            print(f"--slices mora biti najmanje 1, a nije {args.slices}")
            return 1
        only = stale_ids() if args.stale else None
        if args.stale and not only:
            print("nema zastarelih zadataka")
            return 0
        sheet = blind.make_sheet(corpus, args.grade, script=args.script, seed=args.seed, only=only)
        if args.out_dir is not None:
            args.out_dir.mkdir(parents=True, exist_ok=True)
            for number, part in enumerate(blind.split_sheet(sheet, args.slices if args.slices is not None else 1), 1):
                path = args.out_dir / f"g{args.grade}-slice-{number}.json"
                path.write_text(json.dumps(part, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
                print(f"list upisan: {path}")
            return 0
        text = json.dumps(sheet, ensure_ascii=False, indent=2) + "\n"
        if args.out is None:
            print(text, end="")
        else:
            args.out.write_text(text, encoding="utf-8")
            print(f"list upisan: {args.out}")
        return 0
    answers, error = _merge_answer_files(args.answers, "„id zadatka“ → odgovor rešavača")
    if error:
        print(error)
        return 1
    hand = None
    if args.accept is not None:
        try:
            hand = jsonio.load(args.accept)
        except jsonio.JsonError as exc:
            print(str(exc))
            return 1
        if not isinstance(hand, dict) or not all(isinstance(key, str) and isinstance(value, str) for key, value in hand.items()):
            print(f"{args.accept}: sadržaj mora biti objekat „id zadatka“ → prihvaćena provera rešavača")
            return 1
    only = None
    if args.stale:
        only = stale_ids()
        if not only:
            print("nema zastarelih zadataka")
            return 0
    answers, accepted = blind.accept_equivalent(corpus, answers, hand)
    failures = blind.diff(corpus, args.grade, answers, only=only)
    print(f"prihvaćeno istovetnih provera: {len(accepted)}" + (f" ({', '.join(accepted)})" if accepted else ""))
    for failure in failures:
        print(f"{failure['id']}: {', '.join(failure['reasons'])}")
    print(issues_module._summary(len(failures)))
    return 1 if failures else 0


def _write_blind_sheet(out: Path, sheet: dict, key: dict) -> None:
    """Write a blind sheet and, beside it, the key that translates its opaque ids; print both paths.

    The key is a separate file on purpose: the reader opens the sheet and nothing else, and the
    tool that checks the answers opens the key.
    """
    key_file = out.with_suffix(".key.json")
    out.write_text(json.dumps(sheet, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    jsonio.dump(key, key_file)
    print(f"list upisan: {out}; ključ (ne otvarati): {key_file}")


def _load_key(path: Path | None) -> tuple[dict | None, str]:
    if path is None:
        return None, ""
    try:
        key = jsonio.load(path)
    except jsonio.JsonError as exc:
        return None, str(exc)
    if not isinstance(key, dict):
        return None, f"{path}: ključ mora biti objekat „šifrovani id“ → id zadatka"
    return key, ""


def _opaque_without_key(answers: dict, corpus, key: dict | None) -> bool:
    """True when the answers use the sheet's opaque ids and no key was given: nothing can match."""
    return not key and bool(answers) and all(question_id not in corpus.questions for question_id in answers)


OPAQUE_HINT = "odgovori koriste šifrovane id-ove (q001…); dodaj --key <list>.key.json"


def _stale_question_ids(corpus, args, gate: str) -> set[str]:
    """The questions of one grade changed since their last mark for ``gate`` (or never marked)."""
    ledger = _load("zg.ledger")
    report = _load("zg.report")
    path = report._ledger_path(corpus, None)
    stale = set(ledger.stale(gate, corpus, path))
    return {question.get("id") for question in report.questions_of_grade(corpus, args.grade) if question.get("id") in stale}


def run_classify(args: argparse.Namespace) -> int:
    """``classify sheet`` writes unlabelled questions and the topic catalogue; ``classify diff`` reads the labels."""
    classify = _load("zg.classify")
    if classify is None:
        print("nije implementirano: zg.classify")
        return NOT_IMPLEMENTED
    corpus = corpus_module.Corpus.load(args.subject, root=args.root)
    if args.action == "sheet":
        only = _stale_question_ids(corpus, args, "classify") if args.stale else None
        if only is not None and not only:
            print("nema zastarelih zadataka")
            return 0
        sheet, key = classify.make_sheet_and_key(corpus, args.grade, script=args.script, seed=args.seed, only=only)
        if args.out is None:
            print(json.dumps(sheet, ensure_ascii=False, indent=2) + "\n", end="")  # for looking at, not for a blind pass: no key is written
            return 0
        _write_blind_sheet(args.out, sheet, key)
        return 0
    answers, error = _merge_answer_files(args.answers, "„id zadatka“ → {topic, level, grade}")
    if error:
        print(error)
        return 1
    key, error = _load_key(args.key)
    if error:
        print(error)
        return 1
    if _opaque_without_key(answers, corpus, key):
        print(OPAQUE_HINT)
        return 1
    try:
        allowed_neighbors = classify.load_allowed_neighbors(corpus, paths.classify_neighbors_file(args.root))
    except ValueError as exc:
        print(str(exc))
        return 1
    only = _stale_question_ids(corpus, args, "classify") if args.stale else None
    if only is not None and not only:
        print("nema zastarelih zadataka")
        return 0
    failures = classify.diff(corpus, args.grade, answers, key=key, only=only, allowed_neighbors=allowed_neighbors)
    for failure in failures:
        print(f"{failure['id']}: {', '.join(failure['reasons'])}")
    print(issues_module._summary(len(failures)))
    return 1 if failures else 0


def run_cueing(args: argparse.Namespace) -> int:
    """``cueing sheet`` writes only the options; ``cueing diff`` judges the guesses against chance."""
    cueing = _load("zg.cueing")
    if cueing is None:
        print("nije implementirano: zg.cueing")
        return NOT_IMPLEMENTED
    corpus = corpus_module.Corpus.load(args.subject, root=args.root)
    if args.action == "sheet":
        sheet, key = cueing.make_sheet_and_key(corpus, args.grade, script=args.script, seed=args.seed)
        if args.out is None:
            print(json.dumps(sheet, ensure_ascii=False, indent=2) + "\n", end="")
            return 0
        _write_blind_sheet(args.out, sheet, key)
        return 0
    answers, error = _merge_answer_files(args.answers, "„id zadatka“ → slovo ponude ili objekat {pick, pattern, why}")
    if error:
        print(error)
        return 1
    key, error = _load_key(args.key)
    if error:
        print(error)
        return 1
    if _opaque_without_key(answers, corpus, key):
        print(OPAQUE_HINT)
        return 1
    replica = None
    if args.replica is not None:
        replica, error = _merge_answer_files([args.replica], "„id zadatka“ → objekat {pick, pattern, why}")
        if error:
            print(error)
            return 1
        if _opaque_without_key(replica, corpus, key):
            print(OPAQUE_HINT)
            return 1
    try:
        if replica is not None:
            cueing.validate_replica(corpus, args.grade, replica, key=key)
        result = cueing.judge(corpus, args.grade, answers, key=key)
        second = None if replica is None else cueing.judge(corpus, args.grade, replica, key=key)
    except ValueError as exc:
        print(exc)
        return 1
    # p is computed on the trials only (picks that are not „novčić“), so the line says how many there
    # were and how many of them hit: from it alone the number can be recomputed.
    print(
        f"n = {result['n']}, pogodaka = {result['hits']}, "
        f"u testu: {len(result['cued'])} od {result['trials']}, p = {_decimal(result['p'])}"
    )
    if result["n"] == 0:
        print("nema zadataka s ponudama u ovom razredu; nema šta da se testira")
        return 0
    if not result["cued"]:
        print("nema pogodaka s obrascem")
    for finding in result["findings"]:
        print(f"nalazi (obrazac): {finding['id']} — {finding['pattern']} — {finding['why']}")
    if not result["passed"]:
        # a declared coin is no cue: only the hits that fed the test go on the rework list
        print(f"p < 1/20: ponude odaju odgovor; kandidati za prepravku: {', '.join(result['cued'])}")
        return 1
    if result["findings"]:
        # p passes, so a single reader's structural hits may be chance: a nalaz stands only when a
        # second independent reader, on the same sheet, also hits that question with a structural pattern
        if second is None:
            print("nalazi čekaju drugog čitaoca: pokreni ponovo sa --replica <odgovori drugog čitaoca na istom listu>")
            return 1
        repeated = cueing.replicated(result, second)
        if repeated:
            print(f"ponovljeni nalazi (prepravka): {', '.join(repeated)}")
            return 1
        print("drugi čitalac nije ponovio nijedan nalaz")
    print("OK")
    return 0


def _decimal(value: Fraction) -> str:
    """A fraction with four decimal places, rounded half away from zero, never in scientific notation."""
    scaled = value * 10_000
    whole, fraction = divmod(abs(round(scaled)), 10_000)
    return f"{'-' if scaled < 0 else ''}{whole}.{fraction:04d}"


def _merge_answer_files(paths: list[Path], shape: str) -> tuple[dict, str]:
    """Every file read as one object, merged in order so a later file wins; ``({}, message)`` when one is unusable."""
    merged: dict = {}
    for path in paths:
        try:
            loaded = jsonio.load(path)
        except jsonio.JsonError as exc:
            return {}, str(exc)
        if not isinstance(loaded, dict):
            return {}, f"{path}: sadržaj mora biti objekat {shape}"
        merged.update(loaded)
    return merged, ""


def run_edges(args: argparse.Namespace) -> int:
    """``edges packet`` writes the packets an adversarial reviewer of the prerequisite edges reads."""
    edgereview = _load("zg.edgereview")
    if edgereview is None:
        print("nije implementirano: zg.edgereview")
        return NOT_IMPLEMENTED
    if args.size < 1:
        print(f"edges packet: --size mora biti najmanje 1; dato je {args.size}")
        return 1
    corpus = corpus_module.Corpus.load(args.subject, root=args.root)
    only = None
    if args.stale:
        ledger = _load("zg.ledger")
        if ledger is None:
            print("nije implementirano: zg.ledger")
            return NOT_IMPLEMENTED

        def grade_of(topic_id) -> object:
            return corpus.topics.get(topic_id, {}).get("grade") if isinstance(topic_id, str) else None

        # the ledger that belongs to this corpus, as zg/report.py::_ledger_path
        path = corpus.root / "data" / "ledger.json"
        grade_ids = {ledger.edge_id(edge) for edge in corpus.edge_list if grade_of(edge.get("topic")) == args.grade}
        only = {record_id for record_id in ledger.stale("edges", corpus, path) if record_id in grade_ids}
        if not only:
            print("nema zastarelih grana")
            return 0
    parts = edgereview.packets(corpus, args.grade, size=args.size, only=only, script=args.script)
    if not parts:
        print(f"nema grana u {args.grade}. razredu")
        return 0
    for number, items in enumerate(parts, 1):
        path = args.out_dir / f"g{args.grade}-edges-{number}.json"
        jsonio.dump({"grade": args.grade, "script": args.script, "packet": number, "of": len(parts), "items": items}, path)
        print(f"paket upisan: {path}")
    return 0


def run_ledger(args: argparse.Namespace) -> int:
    """``mark`` records that a gate passed for one grade; ``except`` records that a classify verdict stands."""
    ledger = _load("zg.ledger")
    if ledger is None:
        print("nije implementirano: zg.ledger")
        return NOT_IMPLEMENTED
    if args.action == "except":
        return _ledger_except(args, ledger)
    corpus = corpus_module.Corpus.load(args.subject, root=args.root)
    path = None if args.root is None else Path(args.root) / "data" / "ledger.json"

    def grade_of(topic_id) -> object:
        return corpus.topics.get(topic_id, {}).get("grade") if isinstance(topic_id, str) else None

    if args.gate == "edges":
        ids = [ledger.edge_id(edge) for edge in corpus.edge_list if grade_of(edge.get("topic")) == args.grade]
    else:
        ids = [qid for qid, question in corpus.questions.items() if grade_of(question.get("topic")) == args.grade]
    if args.only_ids is not None:
        # The gate ran on the grade and passed some of it: record exactly those, so the ledger says
        # "verified: n, stale: the rest" instead of pretending the gate never ran.
        try:
            wanted = jsonio.load(args.only_ids)
        except jsonio.JsonError as exc:
            print(str(exc))
            return 1
        if not isinstance(wanted, list) or not all(isinstance(qid, str) for qid in wanted):
            print(f"{args.only_ids}: mora biti JSON niz id-ova")
            return 1
        strangers = [qid for qid in wanted if qid not in ids]
        if strangers:
            for qid in strangers:
                print(f"{qid}: nije zapis {args.grade}. razreda za kapiju „{args.gate}“")
            return 1
        if not wanted:
            print("ništa za beleženje: spisak je prazan")
            return 1
        ids = wanted
    if args.gate == "verify":
        issues = issues_module.Issues()
        _load("zg.mathcheck").verify(corpus, issues)
        mine = [issue for issue in issues if issue.where in set(ids)]
        if mine:
            for issue in mine:
                print(issue.line())
            print(f"kapija „verify“ nije čista za {args.grade}. razred; ništa nije zabeleženo")
            return 1
    else:
        print(f"beležim da je kapija „{args.gate}“ prošla za {args.grade}. razred (odgovornost onoga ko je sproveo prolaz)")
    try:
        ledger.mark(args.gate, ids, ledger.gate_records(corpus, args.gate), path)
    except jsonio.JsonError as exc:
        print(str(exc))
        return 1
    print(f"zabeleženo: {len(ids)} zapisa")
    return 0


def _ledger_except(args: argparse.Namespace, ledger) -> int:
    """``ledger except``: the verdict stands, with the recorded reason, at the hash the judgment read."""
    if args.gate != "classify":
        print(f"izuzeci se za sada vode samo za kapiju „classify“, a ne za „{args.gate}“")
        return 1
    corpus = corpus_module.Corpus.load(args.subject, root=args.root)
    try:
        reasons = jsonio.load(args.reasons)
    except jsonio.JsonError as exc:
        print(str(exc))
        return 1
    if not isinstance(reasons, dict) or not all(isinstance(qid, str) and isinstance(reason, str) for qid, reason in reasons.items()):
        print(f"{args.reasons}: sadržaj mora biti objekat „id zadatka“ → razlog")
        return 1
    refused = False
    for qid, reason in reasons.items():
        if qid not in corpus.questions:
            print(f"{qid}: nema takvog zadatka u korpusu")
            refused = True
        elif not reason.strip():
            print(f"{qid}: razlog ne sme biti prazan")
            refused = True
    if refused:
        return 1  # nothing is written: the valid reasons wait for the list to be fixed
    path = None if args.root is None else Path(args.root) / "data" / "ledger.json"
    try:
        ledger.except_records(args.gate, reasons, corpus.questions, path)
    except jsonio.JsonError as exc:
        print(str(exc))
        return 1
    print(f"zabeleženo: {len(reasons)} {_exception_word(len(reasons))}")
    return 0


def _exception_word(count: int) -> str:
    """The right Serbian form after a count: 1 izuzetak, 2 izuzetka, 5 izuzetaka."""
    if count % 10 == 1 and count % 100 != 11:
        return "izuzetak"
    if 2 <= count % 10 <= 4 and not 12 <= count % 100 <= 14:
        return "izuzetka"
    return "izuzetaka"


def run_scan(args: argparse.Namespace) -> int:
    """List the questions whose answer a reader can already see; a reader judges them, answer in view."""
    answerscan = _load("zg.answerscan")
    if answerscan is None:
        print("nije implementirano: zg.answerscan")
        return NOT_IMPLEMENTED
    corpus = corpus_module.Corpus.load(args.subject, root=args.root)
    only = None
    if args.stale:
        ledger = _load("zg.ledger")
        report = _load("zg.report")
        stale_ids = set(ledger.stale("blind-solve", corpus, report._ledger_path(corpus, None)))
        grade_ids = {question.get("id") for question in report.questions_of_grade(corpus, args.grade)}
        only = stale_ids & grade_ids
        if not only:
            print("nema zastarelih zadataka")
    found = answerscan.candidates(corpus, args.grade, only=only)
    print(f"kandidata: {len(found)}")
    text = json.dumps(answerscan.make_sheet(corpus, args.grade, only=only), ensure_ascii=False, indent=2) + "\n"
    if args.out is None:
        print(text, end="")
    else:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(text, encoding="utf-8")
        print(f"list upisan: {args.out}")
    return 0


def run_review(args: argparse.Namespace) -> int:
    """Add a teacher's review to the topic review file."""
    review = _load("zg.review")
    if review is None:
        print("nije implementirano: zg.review")
        return NOT_IMPLEMENTED
    corpus = corpus_module.Corpus.load(args.subject, root=args.root)
    path = corpus.root / "data" / "review" / "teachers.json"
    try:
        review.add_review(
            corpus,
            path,
            topic_id=args.topic,
            name=args.name,
            role=args.role,
            date=args.date,
            note=args.note,
            replace=args.replace,
        )
    except ValueError as exc:
        print(str(exc))
        return 1
    print(f"upisano: {args.topic}")
    return 0


def run_status(args: argparse.Namespace) -> int:
    report = _load("zg.report")
    if report is None:
        print("nije implementirano: zg.report")
        return NOT_IMPLEMENTED
    try:
        print(report.dumps_status(corpus_module.Corpus.load(args.subject, root=args.root)))
    except jsonio.JsonError as exc:
        print(str(exc))
        return 1
    return 0


def _read_text(path: Path) -> str:
    try:
        return path.read_text(encoding="utf-8")
    except UnicodeDecodeError as exc:
        raise ValueError(f"fajl nije UTF-8 ({exc.reason} na bajtu {exc.start}); sačuvaj ga kao UTF-8") from None


def _with(args: argparse.Namespace, **changes) -> argparse.Namespace:
    clone = argparse.Namespace(**vars(args))
    for key, value in changes.items():
        setattr(clone, key, value)
    return clone


def run_all(args: argparse.Namespace) -> int:
    results = [("validate", run_gate("validate", args)), ("verify", run_gate("verify", args)), ("lint", run_gate("lint", args))]
    if not args.skip_site:
        results.append(("report --check", run_report(_with(args, check=True, write=False))))
        results.append(("build --check", run_build(_with(args, check=True))))
    failed = [name for name, code in results if code != 0]
    print("SVE PROŠLO" if not failed else "PALO: " + ", ".join(failed))
    return 0 if not failed else 1


def run_release(args: argparse.Namespace) -> int:
    try:
        release_module.check_version(args.version)
    except ValueError as exc:
        print(str(exc))
        return 1
    if run_all(_with(args, skip_site=False)) != 0:
        print("izdanje odbijeno: kapije nisu prošle")
        return 1
    root = paths.ROOT if args.root is None else Path(args.root)
    out_dir = args.out if args.out is not None else root / "_release"
    try:
        path = release_module.package(root, root / "_site", args.version, out_dir, force=args.force)
    except FileExistsError as exc:
        print(str(exc))
        return 1
    print(f"upisano: {path}")
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="python3 -m zg", description="Znanjograf: provera podataka i izgradnja sajta.")
    parser.add_argument("--root", type=Path, default=None, help="koren repozitorijuma (podrazumevano: ovaj repo)")
    parser.add_argument("--subject", default="math", help="predmet u data/ (podrazumevano: math)")
    sub = parser.add_subparsers(dest="command", required=True)
    for name in ("validate", "verify", "lint"):
        sub.add_parser(name)
    status = sub.add_parser("status", help="šta je provereno, a šta zastarelo, po razredu")
    status.add_argument("--skip-site", action="store_true", help="nema efekta; postoji da `all --skip-site` ima parnjaka")
    build = sub.add_parser("build", help="izgradi _site/ u oba pisma")
    build.add_argument("--check", action="store_true", help="samo proveri da li je _site/ ažuriran")
    serve = sub.add_parser("serve", help="lokalni server sa izgradnjom pri svakom zahtevu")
    serve.add_argument("--port", type=int, default=8765)
    report = sub.add_parser("report", help="statistika i blok za README")
    report.add_argument("--check", action="store_true", help="proveri da li README ima tekuće brojeve")
    report.add_argument("--write", action="store_true", help="upiši tabelu u README.md i generiši README.cir.md")
    blind = sub.add_parser("blind", help="slepi prolaz: list nezavisnom rešavaču i poređenje njegovih odgovora")
    blind_action = blind.add_subparsers(dest="action", required=True)
    sheet = blind_action.add_parser("sheet", help="samo tekstovi, bez odgovora i objašnjenja")
    sheet.add_argument("--grade", type=int, required=True)
    sheet.add_argument("--script", choices=("cyr", "lat"), default="cyr")
    sheet.add_argument("--seed", type=int, default=None)
    sheet.add_argument("--out", type=Path, default=None, help="upiši list u fajl umesto na standardni izlaz")
    sheet.add_argument("--stale", action="store_true", help="samo zadaci promenjeni od poslednjeg slepog prolaza")
    sheet.add_argument("--out-dir", type=Path, default=None, help="upiši list kao g<N>-slice-<k>.json u fasciklu")
    sheet.add_argument("--slices", type=int, default=None, help="koliko delova uz --out-dir (podrazumevano 1)")
    difference = blind_action.add_parser("diff", help="poredi odgovore rešavača s bankom")
    difference.add_argument("--grade", type=int, required=True)
    difference.add_argument("--answers", type=Path, required=True, nargs="+", help="jedan ili više fajlova; kasniji pobeđuje")
    difference.add_argument("--accept", type=Path, default=None, help="ručno prihvaćene provere: „id zadatka“ → rešavačeva provera")
    difference.add_argument("--stale", action="store_true", help="proveri samo zadatke promenjene od poslednjeg slepog prolaza")
    classify = sub.add_parser("classify", help="slepi klasifikator: list bez etiketa i poređenje dato etiketa")
    classify_action = classify.add_subparsers(dest="action", required=True)
    classify_sheet = classify_action.add_parser("sheet", help="samo tekstovi i katalog tema, bez etiketa")
    classify_sheet.add_argument("--grade", type=int, required=True)
    classify_sheet.add_argument("--script", choices=("cyr", "lat"), default="cyr")
    classify_sheet.add_argument("--seed", type=int, default=None)
    classify_sheet.add_argument("--stale", action="store_true", help="samo zadaci promenjeni od poslednjeg prolaza klasifikatora")
    classify_sheet.add_argument("--out", type=Path, default=None, help="upiši list u fajl umesto na standardni izlaz")
    classify_diff = classify_action.add_parser("diff", help="poredi etikete čitaoca s bankom")
    classify_diff.add_argument("--grade", type=int, required=True)
    classify_diff.add_argument("--answers", type=Path, required=True, nargs="+", help="jedan ili više fajlova; kasniji pobeđuje")
    classify_diff.add_argument("--key", type=Path, default=None, help="ključ lista (<list>.key.json) kad su id-ovi šifrovani")
    classify_diff.add_argument("--stale", action="store_true", help="poredi samo zadatke promenjene od poslednjeg prolaza klasifikatora")
    cueing = sub.add_parser("cueing", help="test ponuda: samo ponude, pogađanje tačne i probit slučaja")
    cueing_action = cueing.add_subparsers(dest="action", required=True)
    cueing_sheet = cueing_action.add_parser("sheet", help="samo ponude, bez teksta zadatka")
    cueing_sheet.add_argument("--grade", type=int, required=True)
    cueing_sheet.add_argument("--script", choices=("cyr", "lat"), default="cyr")
    cueing_sheet.add_argument("--seed", type=int, default=None)
    cueing_sheet.add_argument("--out", type=Path, default=None, help="upiši list u fajl umesto na standardni izlaz")
    cueing_diff = cueing_action.add_parser("diff", help="poredi pogođaje sa slučajem; p se računa samo na pogođke s obrascem")
    cueing_diff.add_argument("--grade", type=int, required=True)
    cueing_diff.add_argument("--answers", type=Path, required=True, nargs="+", help="jedan ili više fajlova; kasniji pobeđuje; vrednost je slovo ponude ili {pick, pattern, why}")
    cueing_diff.add_argument("--key", type=Path, default=None, help="ključ lista (<list>.key.json) kad su id-ovi šifrovani")
    cueing_diff.add_argument(
        "--replica",
        type=Path,
        default=None,
        help="odgovori drugog nezavisnog čitaoca na istom listu; kad p prolazi, nalaz važi samo ako ga i on pogodi s obrascem",
    )
    edges = sub.add_parser("edges", help="pregled grana: paketi za protivnički pregled preduslova jednog razreda")
    edges_action = edges.add_subparsers(dest="action", required=True)
    edges_packet = edges_action.add_parser("packet", help="upiši pakete grana razreda za protivnički pregled")
    edges_packet.add_argument("--grade", type=int, required=True)
    edges_packet.add_argument("--size", type=int, default=24, help="najveći broj grana po paketu")
    edges_packet.add_argument("--stale", action="store_true", help="samo grane promenjene od poslednjeg pregleda")
    edges_packet.add_argument("--out-dir", type=Path, default=Path("_work/blind"), help="gde se paketi upisuju (podrazumevano _work/blind)")
    edges_packet.add_argument("--script", choices=("cyr", "lat"), default="cyr")
    unmapped = sub.add_parser("unmapped", help="spisak ishoda bez teme: pokaži razliku ili je upiši")
    unmapped.add_argument("--write", action="store_true", help="upiši spisak koji tačno odgovara korpusu")
    ledger = sub.add_parser("ledger", help="evidencija: zabeleži da je kapija prošla za jedan razred")
    ledger_action = ledger.add_subparsers(dest="action", required=True)
    mark = ledger_action.add_parser("mark")
    mark.add_argument("--gate", choices=("verify", "blind-solve", "classify", "cueing", "edges"), required=True)
    mark.add_argument("--grade", type=int, required=True)
    mark.add_argument("--only-ids", type=Path, default=None, help="JSON niz id-ova koje je kapija prošla; ostali zapisi razreda ostaju nezabeleženi")
    exception = ledger_action.add_parser("except", help="upiši da etiketa stoji uz zapisan razlog (za sada samo kapija „classify“)")
    exception.add_argument("--gate", choices=("verify", "blind-solve", "classify", "cueing", "edges"), required=True)
    exception.add_argument("--reasons", type=Path, required=True, help="JSON objekat „id zadatka“ → razlog zbog koga etiketa ostaje")
    scan = sub.add_parser("scan", help="sken odgovora vidljivog u tekstu: kandidate sudi čitalac s odgovorom pred sobom")
    scan.add_argument("--grade", type=int, required=True)
    scan.add_argument("--stale", action="store_true", help="samo zadaci promenjeni od poslednjeg slepog prolaza")
    scan.add_argument("--out", type=Path, default=None, help="upiši list u fajl umesto na standardni izlaz")
    review = sub.add_parser("review", help="evidencija ljudskog pregleda tema")
    review_action = review.add_subparsers(dest="action", required=True)
    review_add = review_action.add_parser("add", help="upiši da je nastavnik pregledao temu")
    review_add.add_argument("--topic", required=True, help="tekući id teme")
    review_add.add_argument("--name", required=True, help="ime ili inicijali nastavnika")
    review_add.add_argument("--role", required=True, help="uloga nastavnika")
    review_add.add_argument("--date", required=True, help="datum pregleda u obliku YYYY-MM-DD")
    review_add.add_argument("--note", default=None, help="opciona napomena")
    review_add.add_argument("--replace", action="store_true", help="zameni postojeći pregled")
    everything = sub.add_parser("all", help="sve kapije; jedina komanda koju pokreće CI")
    everything.add_argument("--skip-site", action="store_true", help="preskoči izveštaj i izgradnju (testovi)")
    release = sub.add_parser("release", help="izdanje podataka: zip sa izvorom, paketima i opisom")
    release.add_argument("--version", required=True, help="verzija oblika vGGGG.MM.DD")
    release.add_argument("--out", type=Path, default=None, help="gde se zip upisuje (podrazumevano _release)")
    release.add_argument("--force", action="store_true", help="zameni postojeći zip iste verzije")
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    runners = {
        "build": run_build, "serve": run_serve, "report": run_report, "status": run_status, "all": run_all,
        "blind": run_blind, "ledger": run_ledger, "unmapped": run_unmapped, "classify": run_classify, "cueing": run_cueing,
        "edges": run_edges,
        "scan": run_scan,
        "review": run_review,
        "release": run_release,
    }
    if args.command in GATES:
        return run_gate(args.command, args)
    return runners[args.command](args)


if __name__ == "__main__":
    raise SystemExit(main())
