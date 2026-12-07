"""The static pages a topic gets: one page per topic, a page for each alias and a hub that lists
them all. The build writes them into each tree after the tree has been transliterated, so the
labels already carry the script; only data-derived strings go through ``text``."""

from __future__ import annotations

import html

from zg import meta

# The favicon is an inline SVG, the same mark the hand-written shells carry, so the
# generated topic pages need no icon file either.
FAVICON = '''<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20fill='%23faf7f0'/%3E%3Crect%20x='4'%20y='4'%20width='56'%20height='56'%20fill='none'%20stroke='%231d1a14'%20stroke-width='3'/%3E%3Crect%20x='10.5'%20y='10.5'%20width='43'%20height='43'%20fill='none'%20stroke='%231d1a14'%20stroke-width='1'%20opacity='0.5'/%3E%3Cg%20transform='translate%288.5,8.5%29%20scale%280.73%29'%3E%3Cg%20stroke='%231d1a14'%20stroke-width='5'%20stroke-linecap='round'%3E%3Cline%20x1='14'%20y1='15'%20x2='50'%20y2='15'/%3E%3Cline%20x1='50'%20y1='15'%20x2='14'%20y2='49'/%3E%3Cline%20x1='14'%20y1='49'%20x2='50'%20y2='49'/%3E%3C/g%3E%3Cg%20fill='%231d1a14'%3E%3Ccircle%20cx='14'%20cy='15'%20r='6.5'/%3E%3Ccircle%20cx='50'%20cy='15'%20r='6.5'/%3E%3Ccircle%20cx='14'%20cy='49'%20r='6.5'/%3E%3C/g%3E%3Ccircle%20cx='50'%20cy='49'%20r='7.5'%20fill='%230b5cab'/%3E%3C/g%3E%3C/svg%3E">'''

QUESTION_GATES = ("verify", "blind-solve", "classify", "cueing")
CHIP_KEYS = {
    "verify": "map.detail.checks.verify",
    "blind-solve": "map.detail.checks.blind",
    "classify": "map.detail.checks.classify",
    "cueing": "map.detail.checks.cueing",
    "edges": "map.detail.checks.edges",
}
AREA_KEYS = {"numbers": "area.numbers", "geometry": "area.geometry", "data": "area.data"}
KIND_KEYS = {
    "concept": "dash.kind.concept",
    "procedure": "dash.kind.procedure",
    "reasoning": "dash.kind.reasoning",
    "problem": "dash.kind.problem",
}

# What the pages read from strings.js, all of them on one line each.
TOPIC_KEYS = (
    "common.grade.n", "common.noscript",
    "map.detail.summary", "map.detail.mastery", "map.detail.mastery.lead",
    "map.detail.checks", "map.detail.checks.hint",
    "map.detail.checks.verify", "map.detail.checks.blind", "map.detail.checks.classify",
    "map.detail.checks.cueing", "map.detail.checks.edges", "map.detail.reviewHtml",
    "area.numbers", "area.geometry", "area.data",
    "dash.kind.concept", "dash.kind.procedure", "dash.kind.reasoning", "dash.kind.problem",
    "topic.title", "topic.page.title", "topic.lead", "topic.prereqs", "topic.dependents", "topic.checks.none",
    "topic.outcomes", "map.detail.outcomes.edition", "topic.licence", "topic.ai", "topic.open.map", "topic.open.diag",
    "topic.hub.title", "topic.hub.lead", "topic.alias.title", "topic.alias.text", "topic.alias.one",
    "topic.share.title", "topic.share.text", "topic.share.copy",
)


def fill_template(text: str, values: dict) -> str:
    """Replace each ``${name}`` whose name is in ``values``; leave the other placeholders alone."""
    for name, value in values.items():
        text = text.replace("${" + name + "}", str(value))
    return text


def records(corpus, passed: dict) -> dict[str, dict]:
    """One record per topic in learning order, with the edges, outcomes and gate counts it shows."""
    questions = {}
    for question in corpus.questions.values():
        topic_id = question.get("topic")
        if isinstance(topic_id, str):
            questions.setdefault(topic_id, []).append(question)
    edges = {}
    for edge in corpus.edge_list:
        topic_id, requires = edge.get("topic"), edge.get("requires")
        if not (isinstance(topic_id, str) and isinstance(requires, str)):
            continue
        edges.setdefault(topic_id, []).append(f"{topic_id}>{requires}")
        edges.setdefault(requires, []).append(f"{topic_id}>{requires}")
    out = {}
    for topic in sorted(corpus.topic_list, key=lambda record: (record.get("grade") or 0, str(record.get("id")))):
        topic_id = topic.get("id")
        if not isinstance(topic_id, str) or corpus.topics.get(topic_id) is not topic:
            continue
        pool = questions.get(topic_id, [])
        checks = {}
        for gate in QUESTION_GATES:
            asked = [question for question in pool if gate != "cueing" or question.get("type") == "choice"]
            done = passed.get(gate) or set()
            checks[gate] = (sum(1 for question in asked if question.get("id") in done), len(asked))
        touching = edges.get(topic_id, [])
        reviewed = passed.get("edges") or set()
        checks["edges"] = (sum(1 for edge_id in touching if edge_id in reviewed), len(touching))
        out[topic_id] = {
            "id": topic_id,
            "name": topic.get("name") or "",
            "grade": topic.get("grade"),
            "unit": topic.get("unit") or "",
            "area": topic.get("area"),
            "kind": topic.get("kind"),
            "summary": topic.get("summary") or "",
            "mastery": [item for item in topic.get("mastery") or [] if isinstance(item, str)],
            "prereqs": [
                {"id": edge["requires"], "strength": edge.get("strength", "soft")}
                for edge in corpus.edge_list
                if edge.get("topic") == topic_id and isinstance(edge.get("requires"), str)
            ],
            "dependents": [
                {"id": edge["topic"], "strength": edge.get("strength", "soft")}
                for edge in corpus.edge_list
                if edge.get("requires") == topic_id and isinstance(edge.get("topic"), str)
            ],
            "outcomes": _outcomes(topic, corpus),
            "review": corpus.review.get(topic_id) if isinstance(corpus.review, dict) else None,
            "checks": checks,
            "has_ledger": bool(passed),
        }
    return out


def _outcomes(topic: dict, corpus) -> list[dict]:
    found = []
    for ref in topic.get("curriculum") or []:
        if not isinstance(ref, dict):
            continue
        edition_id, outcome_id = ref.get("edition"), ref.get("outcome")
        edition = corpus.editions.get(edition_id) if isinstance(edition_id, str) else None
        record = edition.outcomes.get(outcome_id) if edition is not None else None
        found.append({
            "id": outcome_id,
            "text": record.get("text") if isinstance(record, dict) else None,
            "page": record.get("page") if isinstance(record, dict) else None,
            "match": ref.get("match"),
            "edition": edition_id,
            "applies_from": edition.raw.get("applies_from") if edition is not None else None,
        })
    return found


def page_html(record: dict, names: dict[str, dict], labels: dict[str, str], script: str, text,
              origin: str) -> str:
    name = text(record["name"])
    title = fill_template(labels["topic.page.title"], {
        "name": html.escape(name),
        "grade": record["grade"],
        "unit": html.escape(text(record["unit"])),
    })
    parts = [
        f'<div class="zg-wrap zg-narrow">',
        f'<p class="zg-eyebrow"><a href="../">' + html.escape(labels["topic.hub.title"]) + "</a></p>",
        f"<h1>{html.escape(name)}</h1>",
        f'<p class="zg-lead">{html.escape(labels["topic.lead"])}</p>',
        f'<p class="zg-hint">{_meta_line(record, labels, text)}</p>',
    ]
    if record["summary"]:
        parts.append(f'<section><h2>{html.escape(labels["map.detail.summary"])}</h2>'
                     f'<p data-zg-math>{html.escape(text(record["summary"]))}</p></section>')
    if record["mastery"]:
        items = "".join(f'<li data-zg-math>{html.escape(text(item))}</li>' for item in record["mastery"])
        parts.append(f'<section><h2>{html.escape(labels["map.detail.mastery"])}</h2>'
                     f'<p>{html.escape(labels["map.detail.mastery.lead"])}</p><ul>{items}</ul></section>')
    for key, heading in (("prereqs", "topic.prereqs"), ("dependents", "topic.dependents")):
        links = _topic_links(record[key], names, text)
        if links:
            parts.append(f'<section><h2>{html.escape(labels[heading])}</h2>{links}</section>')
    outcomes = _outcome_list(record["outcomes"], text, labels)
    if outcomes:
        parts.append(f'<section><h2>{html.escape(labels["topic.outcomes"])}</h2>{outcomes}</section>')
    parts.append(_checks_html(record, labels))
    parts.append(_share_html(record, labels, script, text, origin))
    review = record["review"]
    if isinstance(review, dict) and isinstance(review.get("name"), str) and review["name"]:
        body = fill_template(labels["map.detail.reviewHtml"], {
            "name": html.escape(text(review["name"])),
            "role": html.escape(text(str(review.get("role") or ""))),
            "date": html.escape(str(review.get("date") or "")),
        })
        note = review.get("note")
        if isinstance(note, str) and note:
            body += " " + html.escape(text(note))
        parts.append(f'<p class="zg-note zg-note-ok">{body}</p>')
    parts.append(f'<p class="zg-hint">{html.escape(labels["topic.licence"])} {html.escape(labels["topic.ai"])}</p>')
    topic_id = html.escape(record["id"], quote=True)
    parts.append('<p class="zg-actions">'
                 f'<a class="zg-btn zg-btn-secondary" href="../../mapa/#{topic_id}">{html.escape(labels["topic.open.map"])}</a> '
                 f'<a class="zg-btn zg-btn-primary" href="../../dijagnostika/#{topic_id}">{html.escape(labels["topic.open.diag"])}</a>'
                 "</p></div>")
    attrs = f' data-zg-topic="{topic_id}"'
    return _shell(title, parts, labels, script, depth=2, body_attrs=attrs)


def hub_html(records: dict[str, dict], labels: dict[str, str], script: str, text) -> str:
    hub_title = labels["topic.hub.title"]
    title = fill_template(labels["topic.title"], {"name": html.escape(hub_title)})
    parts = [f'<div class="zg-wrap">',
             f"<h1>{html.escape(hub_title)}</h1>",
             f'<p class="zg-lead">{html.escape(labels["topic.hub.lead"])}</p>']
    grade = None
    for record in records.values():
        if record["grade"] != grade:
            if grade is not None:
                parts.append("</section>")
            grade = record["grade"]
            parts.append(f"<section><h2>{html.escape(fill_template(labels['common.grade.n'], {'n': grade}))}</h2>")
        parts.append(f'<p><a href="{html.escape(record["id"], quote=True)}/">{html.escape(text(record["name"]))}</a> '
                     f'<span class="zg-hint">{html.escape(text(record["unit"]))}</span></p>')
    if grade is not None:
        parts.append("</section>")
    parts.append("</div>")
    return _shell(title, parts, labels, script, depth=1)


def alias_html(alias: str, targets: list[str], records: dict[str, dict], labels: dict[str, str],
               script: str, text) -> str:
    title = labels["topic.alias.title"]
    links = "".join(
        f'<li><a href="../{html.escape(target, quote=True)}/">{html.escape(text(records[target]["name"]))}</a></li>'
        for target in targets if target in records
    )
    parts = [f'<div class="zg-wrap zg-narrow">',
             f"<h1>{html.escape(title)}</h1>",
             f'<p class="zg-lead">{html.escape(labels["topic.alias.text"])}</p>',
             f"<ul>{links}</ul>"]
    if len(targets) == 1 and targets[0] in records:
        parts.append(f'<p class="zg-hint">{html.escape(labels["topic.alias.one"])}</p>')
    parts.append("</div>")
    refresh, robots = "", '<meta name="robots" content="noindex,follow">'
    if len(targets) == 1 and targets[0] in records:
        # An instant redirect reads as permanent; the canonical link already points at the
        # target, and pairing it with noindex would send Google two contradictory signals.
        refresh = f'<meta http-equiv="refresh" content="0; url=../{html.escape(targets[0], quote=True)}/">'
        robots = ""
    return _shell(title, parts, labels, script, depth=2, head_extra=refresh + robots)


def jsonld_topic(topic: dict, origin: str, script: str, hub_label: str) -> dict:
    lang = "sr-Cyrl" if script == "cyr" else "sr-Latn"
    path = f"/cir/tema/{topic['id']}/" if script == "cyr" else f"/tema/{topic['id']}/"
    hub = f"{origin}/cir/tema/" if script == "cyr" else f"{origin}/tema/"
    home = f"{origin}/cir/" if script == "cyr" else f"{origin}/"
    url = origin + path
    return {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "Znanjograf", "item": home},
                    {"@type": "ListItem", "position": 2, "name": hub_label, "item": hub},
                    {"@type": "ListItem", "position": 3, "name": topic.get("name") or "", "item": url},
                ],
            },
            {
                "@type": "CreativeWork",
                "name": topic.get("name") or "",
                "url": url,
                "inLanguage": lang,
                "isPartOf": {"@type": "WebSite", "url": home},
                "license": "https://creativecommons.org/licenses/by/4.0/",
            },
        ],
    }


def _meta_line(record: dict, labels: dict[str, str], text) -> str:
    parts = [fill_template(labels["common.grade.n"], {"n": record["grade"]})]
    unit = text(record["unit"]) if record["unit"] else ""
    if unit:
        parts.append(html.escape(unit))
    area = labels.get(AREA_KEYS.get(record["area"], ""))
    if area and area != unit:
        parts.append(html.escape(area))
    kind = labels.get(KIND_KEYS.get(record["kind"], ""))
    if kind:
        parts.append(html.escape(kind))
    return " · ".join(parts)


def _topic_links(items: list[dict], names: dict[str, dict], text) -> str:
    if not items:
        return ""
    links = []
    for item in items:
        record = names.get(item["id"])
        label = text(record["name"]) if record else item["id"]
        links.append(f'<li><a href="../{html.escape(item["id"], quote=True)}/">{html.escape(label)}</a></li>')
    return "<ul>" + "".join(links) + "</ul>"


def _outcome_list(outcomes: list[dict], text, labels: dict) -> str:
    """The outcomes in the order the topic names them, in groups by the program they come from:
    a topic may name the edition that holds now and the one that applies from 2027/28."""
    parts = []
    for applies_from, group in _by_edition(outcomes):
        if applies_from:
            hint = fill_template(labels["map.detail.outcomes.edition"], {"year": html.escape(text(applies_from))})
            parts.append(f'<p class="zg-hint">{hint}</p>')
        items = [f'<li data-zg-math>{html.escape(text(outcome["text"]))}</li>' for outcome in group if outcome["text"]]
        parts.append("<ul>" + "".join(items) + "</ul>")
    return "".join(parts)


def _by_edition(outcomes: list[dict]) -> list[tuple[str, list[dict]]]:
    """Consecutive outcomes of the same program as ``(applies_from, group)``; a program without a year shares the group."""
    groups: list[tuple[str, list[dict]]] = []
    for outcome in outcomes:
        year = outcome.get("applies_from") if isinstance(outcome.get("applies_from"), str) else ""
        if groups and groups[-1][0] == year:
            groups[-1][1].append(outcome)
        else:
            groups.append((year, [outcome]))
    return groups


def _share_html(record: dict, labels: dict[str, str], script: str, text, origin: str) -> str:
    prefix = "/cir" if script == "cyr" else ""
    url = html.escape(f"{origin}{prefix}/tema/{record['id']}/", quote=True)
    pitch = fill_template(labels["topic.share.text"], {
        "name": html.escape(text(record["name"])),
        "grade": record["grade"],
    })
    return (f'<section data-zg-share-topic>'
            f'<h2>{html.escape(labels["topic.share.title"])}</h2>'
            f'<p data-zg-share-text>{pitch}</p>'
            f'<p><a data-zg-share-link href="{url}">{url}</a></p>'
            f'<p class="zg-actions"><button type="button" class="zg-btn zg-btn-secondary" data-zg-share-copy>'
            f'{html.escape(labels["topic.share.copy"])}</button></p>'
            f"</section>")


def _checks_html(record: dict, labels: dict[str, str]) -> str:
    heading = f'<h2>{html.escape(labels["map.detail.checks"])}</h2>'
    if not record["has_ledger"]:
        return f'<section>{heading}<p class="zg-note">{html.escape(labels["topic.checks.none"])}</p></section>'
    chips = []
    for gate in QUESTION_GATES + ("edges",):
        done, total = record["checks"][gate]
        if gate == "edges" and total == 0:
            continue
        tone = " zg-badge-ok" if total > 0 and done == total else ""
        chips.append(f'<span class="zg-badge{tone}">{html.escape(fill_template(labels[CHIP_KEYS[gate]], {"done": done, "total": total}))}</span>')
    return (f'<section>{heading}<p class="zg-checks">{"".join(chips)}</p>'
            f'<p class="zg-hint">{html.escape(labels["map.detail.checks.hint"])}</p></section>')


def _shell(title: str, parts: list[str], labels: dict[str, str], script: str, depth: int, body_attrs: str = "",
           head_extra: str = "") -> str:
    up = "../" * depth
    lang = "sr-Cyrl" if script == "cyr" else "sr-Latn"
    script_attr = "cyr" if script == "cyr" else "lat"
    head_extra = head_extra + "\n" if head_extra else ""
    return f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
{FAVICON}
<link rel="preload" as="font" type="font/woff2" crossorigin href="{up}vendor/inter/inter-latin.woff2" data-zg-font="shared">
<link rel="preload" as="font" type="font/woff2" crossorigin href="{up}vendor/inter/inter-latin-ext.woff2" data-zg-font="lat">
<link rel="preload" as="font" type="font/woff2" crossorigin href="{up}vendor/inter/inter-cyrillic.woff2" data-zg-font="cyr">
<link rel="preload" as="font" type="font/woff2" crossorigin href="{up}vendor/playfair/playfair-latin.woff2" data-zg-font="shared">
<link rel="preload" as="font" type="font/woff2" crossorigin href="{up}vendor/playfair/playfair-latin-ext.woff2" data-zg-font="lat">
<link rel="preload" as="font" type="font/woff2" crossorigin href="{up}vendor/playfair/playfair-cyrillic.woff2" data-zg-font="cyr">
<link rel="preload" as="font" type="font/woff2" crossorigin href="{up}vendor/playfair/playfair-italic-latin.woff2" data-zg-font="shared">
<link rel="preload" as="font" type="font/woff2" crossorigin href="{up}vendor/playfair/playfair-italic-latin-ext.woff2" data-zg-font="lat">
<link rel="preload" as="font" type="font/woff2" crossorigin href="{up}vendor/playfair/playfair-italic-cyrillic.woff2" data-zg-font="cyr">
<link rel="preload" as="font" type="font/woff2" crossorigin href="{up}vendor/plexmono/plexmono-400-latin.woff2" data-zg-font="shared">
<link rel="preload" as="font" type="font/woff2" crossorigin href="{up}vendor/plexmono/plexmono-400-latin-ext.woff2" data-zg-font="lat">
<link rel="preload" as="font" type="font/woff2" crossorigin href="{up}vendor/plexmono/plexmono-400-cyrillic.woff2" data-zg-font="cyr">
<link rel="stylesheet" href="{up}css/zg.css">
<script type="module" src="{up}js/pages/tema.js"></script>
{head_extra}<!--zg:head-->
</head>
<body data-pismo="{script_attr}" data-podaci="{up}podaci/" data-page="map"{body_attrs}>
<a id="zg-skip" class="zg-skip" href="#zg-main"></a>
<header id="zg-header" class="zg-header"></header>
<!--zg:draft-->
<main id="zg-main" class="zg-main" tabindex="-1">
{"".join(parts)}
</main>
<noscript>{html.escape(labels["common.noscript"])}</noscript>
</body>
</html>
"""
