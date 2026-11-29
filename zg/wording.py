"""Serbian number agreement and grade ranges, shared by the build and the report.

Only the words a pupil or teacher reads live here; every caller passes its own counts.
"""

from __future__ import annotations


def count_word(n: int, one: str, few: str, many: str) -> str:
    """The number with the word in the right form: ``1 tema``, ``2 teme``, ``5 tema``.

    Serbian agreement: the last digit decides (2–4 → ``few``), except 11–14, which are
    always ``many``. Numbers of a thousand and more carry a space as the separator.
    """
    if n % 10 == 1 and n % 100 != 11:
        form = one
    elif n % 10 in (2, 3, 4) and n % 100 not in (12, 13, 14):
        form = few
    else:
        form = many
    return f"{n:,}".replace(",", " ") + " " + form


def grades_text(grades: list[int], every: list[int]) -> str:
    """„za 1. razred“, „za 1. i 5. razred“, „za 2–4. razred“, „za sve razrede“ ili „ni za jedan razred“."""
    if not grades:
        return "ni za jedan razred"
    if grades == every:
        return "za sve razrede"
    parts: list[str] = []
    run: list[int] = []
    for grade in grades:
        if run and grade == run[-1] + 1:
            run.append(grade)
            continue
        parts += _run_parts(run)
        run = [grade]
    parts += _run_parts(run)
    if len(parts) == 1:
        return f"za {parts[0]} razred"
    return "za " + ", ".join(parts[:-1]) + " i " + parts[-1] + " razred"


def _run_parts(run: list[int]) -> list[str]:
    """Three or more grades in a row are a range; one or two are still named one by one."""
    if len(run) > 2:
        return [f"{run[0]}–{run[-1]}."]
    return [f"{grade}." for grade in run]
