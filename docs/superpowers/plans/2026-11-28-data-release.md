# Data Release Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A dated, versioned data release a programmer can cite and download: `python3 -m zg release --version vYYYY.MM.DD` writes one deterministic zip with the source `data/`, the built bundles in both scripts and a generated `PODACI.md`, and pushing a tag `v*` publishes it as a GitHub Release (spec §14, phase 8).

**Architecture:** `zg/release.py` holds pure functions. `data_readme` writes the description from `report.stats` and `report.status`, and `package` writes the zip with sorted entries and fixed timestamps, so the same tree always gives the same bytes. `run_release` in `__main__.py` refuses to package unless every gate passes and `_site/` is current. A separate workflow `.github/workflows/release.yml` runs on tags only, reusing the same commands as CI.

**Tech Stack:** Python 3.12 standard library (`zipfile`, `re`, `datetime`), `unittest`; GitHub Actions with `gh release create`.

**Spec:** `docs/superpowers/specs/2026-11-26-znanjograf-design.md` §1 (programmer downloads JSON in both scripts), §14 phase 8; `docs/superpowers/specs/2026-11-28-poredjenje-cn-math-taxonomy.md` §3 item 7.

## Global Constraints

- Python standard library only; no `eval`.
- Version format exactly `^v\d{4}\.\d{2}\.\d{2}(\.\d+)?$` (a second release on the same day adds `.1`), and the date part must be a real date.
- The zip's single top directory is `znanjograf-podaci-<version>/`.
- `PODACI.md` is Serbian Latin; every number in it comes from `report.stats`/`report.status`, none is typed.
- Data licence CC BY 4.0 (`LICENSE-DATA`) travels inside the zip; `PODACI.md` says how to cite and that the content is AI-written and not teacher-reviewed until `data/review/teachers.json` says otherwise.
- `_release/` is build output: ignored by git.
- Green before each commit: `python3 -m unittest discover -s tests -q`, `python3 -m zg all`.

## Review Focus

1. Running `release` with a stale `_site/`: refused with `pokreni: python3 -m zg build`, no zip written.
2. Running it twice on the same tree: byte-identical zips (no wall-clock time inside the zip or `PODACI.md`).
3. Junk in `data/` (`.DS_Store`, `__pycache__`): not packaged; only `*.json` files under `data/` go in.
4. An existing zip of the same version: refused unless `--force`, so a published version is never silently replaced.
5. `--version v2026.02.30`: refused as not a real date.

---

### Task 1: `zg/release.py`

**Files:**
- Create: `zg/release.py`
- Test: `tests/test_release.py` (builds a temp repository with `helpers.write_corpus` and `build.build_site(root=…)`)

**Interfaces:**
- Consumes: `report.stats(corpus)`, `report.status(corpus)`, `build.build_site`, `build.check_site`.
- Produces:
  - `VERSION_RE = re.compile(r"^v(\d{4})\.(\d{2})\.(\d{2})(\.\d+)?$")`
  - `check_version(version: str) -> None` — `ValueError` (Serbian) when the format or the date is wrong
  - `data_readme(corpus: Corpus, version: str) -> str` — sections: what this is, version, counts table (same columns as the README table), gate status per grade (verified / stale / never run), file layout of the zip, licence and citation line (`Znanjograf, <version>, https://github.com/acailic/znanjograf`), the AI-content warning
  - `entries(root: Path, site: Path, version: str) -> list[tuple[str, Path | bytes]]` — archive path → source file or bytes, sorted by archive path: `PODACI.md` (bytes), `LICENSE-DATA`, `CITATION.cff` when present, `izvor/data/**/*.json`, `lat/podaci/**` from `site/podaci`, `cir/podaci/**` from `site/cir/podaci`
  - `package(root: Path, site: Path, version: str, out_dir: Path, force: bool = False) -> Path` — writes `out_dir/znanjograf-podaci-<version>.zip`; every `ZipInfo` has `date_time=(1980, 1, 1, 0, 0, 0)`, `external_attr = 0o644 << 16`, `ZIP_DEFLATED`; refuses an existing file unless `force`

- [ ] **Step 1: Write the failing tests**

```python
def test_bad_versions(self):
    for bad in ("2026.11.28", "v2026.1.28", "v2026.02.30", "v2026.11.28-rc"):
        with self.assertRaises(ValueError):
            release.check_version(bad)
    release.check_version("v2026.11.28")
    release.check_version("v2026.11.28.1")

def test_layout(self):
    path = release.package(self.root, self.site, "v2026.11.28", self.out)
    names = zipfile.ZipFile(path).namelist()
    top = "znanjograf-podaci-v2026.11.28/"
    self.assertTrue(all(n.startswith(top) for n in names))
    self.assertIn(top + "PODACI.md", names)
    self.assertIn(top + "LICENSE-DATA", names)
    self.assertIn(top + "izvor/data/math/g1/topics.json", names)
    self.assertIn(top + "lat/podaci/index.lat.json", names)
    self.assertIn(top + "cir/podaci/index.cyr.json", names)
    self.assertEqual(names, sorted(names))

def test_deterministic(self):
    first = release.package(self.root, self.site, "v2026.11.28", self.out).read_bytes()
    second = release.package(self.root, self.site, "v2026.11.28", self.out, force=True).read_bytes()
    self.assertEqual(first, second)

def test_junk_skipped(self):
    (self.root / "data" / ".DS_Store").write_bytes(b"x")
    names = zipfile.ZipFile(release.package(self.root, self.site, "v2026.11.28", self.out)).namelist()
    self.assertFalse(any(n.endswith(".DS_Store") for n in names))

def test_existing_refused(self):
    release.package(self.root, self.site, "v2026.11.28", self.out)
    with self.assertRaises(FileExistsError):
        release.package(self.root, self.site, "v2026.11.28", self.out)

def test_readme_counts_from_data(self):
    text = release.data_readme(self.corpus, "v2026.11.28")
    self.assertIn("v2026.11.28", text)
    self.assertIn("| Ukupno | 11 | 8 | 8 |", text)  # fixture: 11 outcomes, 8 topics, 8 edges (prefix of the row)
    self.assertIn("CC BY 4.0", text)
```

(If the doc-counts plan has landed, the totals row also carries hard/soft columns; assert the prefix only.)

- [ ] **Step 2:** `python3 -m unittest tests.test_release -v` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `python3 -m unittest discover -s tests -q` → PASS.
- [ ] **Step 5:** `git add zg/release.py tests/test_release.py && git commit -m "feat(zg): paket izdanja podataka"`

### Task 2: Command and workflow

**Files:**
- Modify: `zg/__main__.py` (command `release --version V [--out DIR] [--force]`, default `--out _release`), `.gitignore` (`_release/`)
- Create: `.github/workflows/release.yml`
- Test: `tests/test_cli.py`

**Interfaces:**
- Consumes: `release.check_version`, `release.package`, `run_all` (with `skip_site=False`).
- `run_release(args) -> int`: check the version, then `run_all`; on failure print `izdanje odbijeno: kapije nisu prošle` and return 1; then `release.package(…)` and print `upisano: <path>`.

- [ ] **Step 1:** CLI tests on a temp root: `release --version v2026.11.28` with a stale `_site/` → exit 1, no file in `_release/`; after `build` → exit 0 and the zip exists; `--version x` → exit 1 with the format message.
- [ ] **Step 2:** `python3 -m unittest tests.test_cli -v` → FAIL.
- [ ] **Step 3:** Implement `run_release`; add `_release/` to `.gitignore`.
- [ ] **Step 4:** Write `.github/workflows/release.yml`:

```yaml
name: Izdanje podataka
on:
  push:
    tags: ["v*"]
permissions:
  contents: write
jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.12" }
      - uses: actions/setup-node@v4
        with: { node-version: "22" }
      - run: python3 -m unittest discover -s tests -q
      - run: node --test "tests/node/**/*.test.js"
      - run: python3 -m zg build
      - run: python3 -m zg release --version "$GITHUB_REF_NAME"
      - run: gh release create "$GITHUB_REF_NAME" "_release/znanjograf-podaci-$GITHUB_REF_NAME.zip" --title "Podaci $GITHUB_REF_NAME" --notes "Opis podataka je u PODACI.md unutar paketa."
        env:
          GH_TOKEN: ${{ github.token }}
```

- [ ] **Step 5:** `python3 -m unittest discover -s tests -q && python3 -m zg all` → PASS. Locally: `python3 -m zg build && python3 -m zg release --version v$(date +%Y.%m.%d)`; unzip it in a fresh scratch dir and open `PODACI.md`.
- [ ] **Step 6:** `git add zg/__main__.py .gitignore .github/workflows/release.yml tests/test_cli.py && git commit -m "feat(ci): izdanje podataka na tag"`

### Task 3: Docs

**Files:** `README.md` (section „Preuzimanje podataka“: link to `https://github.com/acailic/znanjograf/releases/latest`, what the zip holds, one line on versions), `docs/format-podataka.md` (new section after §18: zip layout and `PODACI.md`), `CONTRIBUTING.md` (who tags and when: only when `zg status` shows no stale record), `CITATION.cff` (tracked; `version` left out, the release name carries it).

- [ ] **Step 1:** Edit; `python3 -m zg report --write` (README twin).
- [ ] **Step 2:** `python3 -m zg all` → `SVE PROŠLO`.
- [ ] **Step 3:** `git add README.md README.cir.md docs/format-podataka.md CONTRIBUTING.md CITATION.cff && git commit -m "docs: preuzimanje i izdanja podataka"`
- [ ] **Step 4 (owner, not an agent):** first release: `git tag v<YYYY.MM.DD> && git push origin v<YYYY.MM.DD>` → the workflow publishes the release.
