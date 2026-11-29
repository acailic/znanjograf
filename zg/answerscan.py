"""The answer-in-text scan: candidates whose right answer a reader can already see.

A question whose answer is a number already written in the prompt, or in a string of its
figure (the alt text, a label), can be passed by copying, and the engine then reads that
as strong evidence of knowing the topic and everything before it. A question with choices
whose right option is repeated in the prompt can be passed the same way. ``candidates``
lists such questions; ``make_sheet`` hands them to a reader with the answer in view — this
pass is not blind — and the judgment itself stays with the reader. It is not a ledger gate.

The number forms are ported from the scratch scanner that reviewed grades 5–8: only its
token forms, not its file list, output paths or report format.
"""

from __future__ import annotations

import re
from fractions import Fraction

from . import dsl, mathcheck
from .corpus import Corpus
from .report import questions_of_grade

# Keys the figure schema shares with ``zg.build`` and ``zg.blind``: values a machine
# reads, never a reader; a number hiding inside them is not one a pupil sees.
MACHINE_KEYS = frozenset({"kind", "symbol"})

MATH_SEG = re.compile(r"\$([^$]*)\$")

# ----- numbers inside $…$ -------------------------------------------------------------------
MATH_NUM = re.compile(
    r"(?P<mixed>(?P<mw>\d+)\s*\\[dt]?frac\{(?P<mn>-?\d+)\}\{(?P<md>\d+)\})"
    r"|(?P<sci>(?P<sm>\d+(?:\{,\}\d+)?)\s*\\cdot\s*10\^\{?(?P<se>-?\d+)\}?)"
    r"|(?P<pow>(?P<pb>\d+(?:\{,\}\d+)?|\\[dt]?frac\{-?\d+\}\{\d+\})\s*\^\{?(?P<pe>-?\d+)\}?)"
    r"|(?P<frac>\\[dt]?frac\{(?P<fn>-?\d+)\}\{(?P<fd>\d+)\})"
    r"|(?P<sqrt>\\sqrt(?:\[(?P<si>\d+)\])?\{(?P<sv>\d+)\})"
    r"|(?P<pct>(?P<pc>-?\d+(?:\{,\}\d+)?)\s*(?:\\[,;:!]?\s*)?(?:\\text\{\\%\}|\\%))"
    r"|(?P<thou>\d{1,3}(?:\\,\d{3})+)"
    r"|(?P<dec>-?\d+\{,\}\d+)"
    r"|(?P<pi>\\pi)"
    r"|(?P<int>-?\d+)"
)
TOKEN_KINDS = ("mixed", "sci", "pow", "frac", "sqrt", "pct", "thou", "dec", "pi", "int")
# What a leading minus stands after when it belongs to the number: an opening bracket,
# a relation, an operator, the start of the formula.
UNARY_AFTER = re.compile(
    r"(?:\\left\(|\\big\(|\\Big\(|\(|\[|\{|=|<|>|,|;|:|\\leq?|\\geq?|\\neq?|\\approx|\\cdot|\\times|\\div|/|\\to|\\pm|\+|-|−|\||\\left\||\\lvert)$"
)
FRAC_BASE = re.compile(r"\\[dt]?frac\{(-?\d+)\}\{(\d+)\)")
MAX_EXPONENT = 40  # the largest exponent worth computing; a bigger one is not a number a reader sees

# ----- numbers in plain text ------------------------------------------------------------------
PLAIN_NUM = re.compile(
    r"(?<![A-Za-z\d,.])(?:(?P<pct>(?P<pc>\d+(?:,\d+)?)\s%)"
    r"|(?P<thou>\d{1,3}(?:[ \u00a0\u202f]\d{3})+)"
    r"|(?P<dec>\d+,\d+)"
    r"|(?P<int>\d+))(?![A-Za-z\d]|\.\d|,\d)"
)


def numbers_in(text) -> list[Fraction]:
    """Every number a reader sees in ``text``, in reading order: plain text and ``$…$`` formulas.

    Inside math: integers, decimals ``2{,}5``, thousands ``1\\,500``, ``\\frac{3}{4}``,
    mixed ``2\\frac{1}{3}``, percents (``15\\,\\%`` is 15) and powers — ``2^{3}`` gives its
    value 8, then the base and the exponent. Outside math: integers and decimals with a
    comma. A number is never split: ``150`` gives only 150.
    """
    if not isinstance(text, str):
        return []
    out: list[Fraction] = []
    last = 0
    for segment in MATH_SEG.finditer(text):
        out += _plain_numbers(text[last : segment.start()])
        out += _math_numbers(segment.group(1))
        last = segment.end()
    out += _plain_numbers(text[last:])
    return out


def candidates(corpus: Corpus, grade: int, only: set[str] | None = None) -> list[dict]:
    """The questions of one grade whose answer a reader can already see, in file order.

    Each is ``{"id", "level", "where"}`` with ``where`` a list drawn from ``["prompt",
    "figure"]``. A numeric question is a candidate when the value of its ``check``
    (``dsl.parse`` + ``mathcheck.evaluate``) equals a number of ``numbers_in`` in its
    prompt, or a number in any string inside its figure — the alt text and the labels.
    A choice question is a candidate when the right option's text, whitespace-normalised,
    appears in the prompt. ``only`` keeps just those ids.
    """
    out = []
    for question in questions_of_grade(corpus, grade):
        question_id = question.get("id")
        if only is not None and question_id not in only:
            continue
        where = _where_the_answer_is_seen(question)
        if where:
            out.append({"id": question_id, "level": question.get("level"), "where": where})
    return out


def make_sheet(corpus: Corpus, grade: int, only: set[str] | None = None) -> dict:
    """The candidates of one grade with everything the reader needs to judge them.

    Not blind: an item carries ``{"id", "level", "topic", "prompt", "figure", "choices",
    "answer", "check", "explanation", "where"}`` — the reader judges with the answer in
    view. The sheet is ``{"grade", "items"}``, in file order.
    """
    questions = {question.get("id"): question for question in questions_of_grade(corpus, grade)}
    items = []
    for candidate in candidates(corpus, grade, only=only):
        question = questions.get(candidate["id"]) or {}
        items.append(
            {
                "id": candidate["id"],
                "level": candidate["level"],
                "topic": question.get("topic"),
                "prompt": question.get("prompt"),
                "figure": question.get("figure"),
                "choices": [
                    {"id": choice.get("id"), "text": choice.get("text")}
                    for choice in question.get("choices") or []
                    if isinstance(choice, dict)
                ],
                "answer": question.get("answer"),
                "check": question.get("check"),
                "explanation": question.get("explanation"),
                "where": candidate["where"],
            }
        )
    return {"grade": grade, "items": items}


# ----- where the answer is seen ----------------------------------------------------------------


def _where_the_answer_is_seen(question: dict) -> list[str]:
    if _is_choice(question):
        return ["prompt"] if _right_option_in_prompt(question) else []
    value = _check_value(question)
    if value is None:
        return []
    where = []
    if any(number == value for number in numbers_in(question.get("prompt"))):
        where.append("prompt")
    figure = question.get("figure")
    if isinstance(figure, dict) and any(number == value for number in _figure_numbers(figure)):
        where.append("figure")
    return where


def _is_choice(question: dict) -> bool:
    return question.get("type") == "choice" or bool(question.get("choices"))


def _check_value(question: dict):
    """The value of the question's ``check``; None when it does not compute."""
    try:
        return mathcheck.evaluate(dsl.parse(question.get("check")))
    except (ValueError, ArithmeticError, TypeError):
        return None


def _right_option_in_prompt(question: dict) -> bool:
    prompt = question.get("prompt")
    if not isinstance(prompt, str):
        return False
    answer = question.get("answer")
    for choice in question.get("choices") or []:
        if isinstance(choice, dict) and choice.get("id") == answer:
            text = choice.get("text")
            if isinstance(text, str) and _squeeze(text) and _squeeze(text) in _squeeze(prompt):
                return True
    return False


def _figure_numbers(figure) -> list[Fraction]:
    """Every number in every string of a figure: the alt text, the labels, the titles, the cells."""
    if isinstance(figure, dict):
        out = []
        for key, item in figure.items():
            if key in MACHINE_KEYS:
                continue
            out += _figure_numbers(item)
        return out
    if isinstance(figure, list):
        return [number for item in figure for number in _figure_numbers(item)]
    return numbers_in(figure) if isinstance(figure, str) else []


def _squeeze(value) -> str:
    """Text with every run of whitespace reduced to one space and nothing around it."""
    return " ".join(str(value).split())


# ----- reading the numbers ----------------------------------------------------------------------


def _math_numbers(segment: str) -> list[Fraction]:
    """The numbers of one ``$…$`` formula: the token forms, each with the value it denotes."""
    text = _mute(segment)
    out: list[Fraction] = []
    position = 0
    while True:
        match = MATH_NUM.search(text, position)
        if not match:
            break
        start, end = match.span()
        position = end
        kind = next(name for name in TOKEN_KINDS if match.group(name) is not None)
        token = match.group(kind)
        if kind in ("int", "dec") and token[:1] in "+-":  # the sign is judged by what stands before it
            token = token[1:]
            start += 1
        sign = _sign_before(text, start)
        out += _token_values(kind, match, token, sign)
    return out


def _token_values(kind: str, match, token: str, sign: int) -> list[Fraction]:
    """The numbers one token stands for: its value first, then the parts a reader sees.

    A power gives its value and then its base and exponent; a scientific form its value,
    the mantissa, the ten and the exponent; a root its value, the index and the radicand.
    Everything else is one number.
    """
    if kind == "mixed":
        return [sign * (Fraction(int(match["mw"])) + Fraction(int(match["mn"]), int(match["md"])))]
    if kind == "sci":
        value = _decimal(match["sm"]) * Fraction(10) ** int(match["se"])
        return [sign * value, _decimal(match["sm"]), Fraction(10), Fraction(int(match["se"]))]
    if kind == "pow":
        base = _pow_base(match["pb"])
        exponent = int(match["pe"])
        value = base**exponent if abs(exponent) <= MAX_EXPONENT else None
        return ([sign * value] if value is not None else []) + [base, Fraction(exponent)]
    if kind == "frac":
        return [sign * Fraction(int(match["fn"]), int(match["fd"]))]
    if kind == "sqrt":
        index = int(match["si"]) if match["si"] is not None else None
        radicand = int(match["sv"])
        root = _exact_root(radicand, index or 2)
        out = [sign * root] if root is not None else []
        if index is not None:
            out.append(Fraction(index))
        out.append(Fraction(radicand))
        return out
    if kind == "pct":
        return [sign * _decimal(match["pc"].lstrip("+-"))]
    if kind == "thou":
        return [sign * Fraction(int(token.replace("\\,", "")))]
    if kind == "dec":
        return [sign * _decimal(token)]
    if kind == "pi":
        return []
    return [sign * Fraction(int(token))]


def _plain_numbers(text: str) -> list[Fraction]:
    """The numbers of plain text: integers, decimals with a comma, thousands, percents."""
    out = []
    for match in PLAIN_NUM.finditer(text):
        start, _ = match.span()
        if match.group("pct") is not None:
            out.append(_decimal(match["pc"]))
        elif match.group("thou") is not None:
            out.append(Fraction(int(re.sub(r"\D", "", match.group("thou")))))
        else:
            token = match.group("dec") or match.group("int")
            value = _decimal(token) if match.group("dec") is not None else Fraction(int(token))
            out.append(-value if _minus_before(text, start) else value)
    return out


def _minus_before(text: str, start: int) -> bool:
    """A plain minus belongs to the number when it opens the text or follows a bracket or a space."""
    index = start - 1
    return index >= 0 and text[index] in "-−–" and (index == 0 or text[index - 1] in " (")


def _sign_before(text: str, start: int) -> int:
    """−1 when the minus before the token belongs to the number, 1 otherwise."""
    index = start - 1
    while index >= 0 and text[index] == " ":
        index -= 1
    if index < 0 or text[index] not in "-−–":
        return 1
    head = text[:index].rstrip()
    if not head or UNARY_AFTER.search(head):
        return -1
    return 1


def _decimal(text: str) -> Fraction:
    """A number the math writes with ``{,}`` or the plain text with ``,`` as a decimal comma."""
    return Fraction(text.replace("{,}", ".").replace(",", "."))


def _pow_base(text: str) -> Fraction:
    if text.startswith("\\"):
        numerator, denominator = FRAC_BASE.match(text).groups()
        return Fraction(int(numerator), int(denominator))
    return _decimal(text)


def _exact_root(radicand: int, index: int) -> Fraction | None:
    """The exact root when there is one; None when the value is not a rational number."""
    root = round(radicand ** (1.0 / index))
    return Fraction(root) if root**index == radicand else None


def _mute(segment: str) -> str:
    """Blank what is not a number a reader sees: text macros, degrees, overlines, letter indices.

    Each run is replaced by spaces of the same length, so a sign still sees what stood
    before the number it belongs to.
    """
    text = segment
    text = re.sub(r"\\text\{(?![^}]*%)[^}]*\}(?:\^\{?\d+\}?)?", _blank, text)
    text = re.sub(r"\\(?:mathrm|textit|textbf|operatorname)\{[^}]*\}", _blank, text)
    text = re.sub(r"\\circ", _blank, text)
    text = re.sub(r"\\overline\{[A-Za-z]+\}", _blank, text)
    text = re.sub(r"(?<=[A-Za-z])_\{?\d+\}?", _blank, text)
    text = re.sub(r"(?<=[A-Za-z)])\^\{?-?\d+\}?", _blank, text)
    return text


def _blank(match) -> str:
    return " " * len(match.group())
