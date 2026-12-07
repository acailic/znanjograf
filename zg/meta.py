"""What every page head carries: the description, the canonical address, the link to the other
script, the Open Graph tags and, where it helps, JSON-LD. The build fills the marker in each page
after the tree has been transliterated, so ``labels`` come from that tree's own strings.js."""

from __future__ import annotations

import html
import json
import re

# Machine values: a URL, a type name or an identifier never goes through transliteration.
JSONLD_KEEP = frozenset({
    "@context", "@type", "@id", "url", "item", "inLanguage", "license", "version", "identifier",
    "sameAs", "position", "encodingFormat", "contentUrl", "datePublished", "isAccessibleForFree",
})

# The page name the build looks up in strings.js, per folder of the site tree.
PAGE_IDS = {
    "mapa": "map",
    "karta": "karta",
    "graf": "dash",
    "indeks": "catalog",
    "dijagnostika": "diagnose",
    "greske": "notebook",
    "plan": "plan",
    "pregled": "review",
    "razred": "grade",
    "zavrsni": "zavrsni",
    "o-projektu": "about",
}
JSONLD_PAGES = frozenset({"home", "about"})

# Every hand-written page of the site, as a path below the tree root.
SHELL_PATHS = ("", "mapa/", "karta/", "graf/", "indeks/", "dijagnostika/", "greske/", "plan/", "pregled/", "razred/", "zavrsni/", "o-projektu/")

# One static card for both trees: brand and domain only, so there is nothing to transliterate.
OG_IMAGE = "assets/og-card.jpg"

_FRACTION = re.compile(r"\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}")
_MATH_COMMANDS = {"\\cdot": "·", "\\times": "×", "\\div": ":", "\\%": "%"}
_COMMAND = re.compile(r"\\[a-zA-Z]+")
_THIN_SPACE = re.compile(r"\\[,;! ]")


def plain_summary(summary: str, limit: int = 110) -> str:
    """The summary as one plain sentence for a meta description: maths flattened, cut at a word."""
    text = summary
    while _FRACTION.search(text):
        text = _FRACTION.sub(r"\1/\2", text)
    for command, plain in _MATH_COMMANDS.items():
        text = text.replace(command, plain)
    text = _THIN_SPACE.sub(" ", text)
    text = _COMMAND.sub("", text)
    text = text.replace("$", "").replace("{", "").replace("}", "")
    text = " ".join(text.split())
    if len(text) <= limit:
        return text
    window = text[:limit]
    space = window.rfind(" ")
    if space > 0:
        window = window[:space]
    return window.rstrip(" .,;:!?—–-") + "…"


def sitemap_urls(corpus, origin: str) -> list[dict]:
    """Every indexable page in both trees, with its Latin and Cyrillic address. Aliases are left out."""
    paths = list(SHELL_PATHS) + ["tema/"] + [f"tema/{topic_id}/" for topic_id in sorted(corpus.topics)]
    return [
        {"path": path, "lat": f"{origin}/{path}", "cyr": f"{origin}/cir/{path}"}
        for path in paths
    ]


def sitemap_xml(pages: list[dict]) -> str:
    """One sitemap for both trees: each address carries all three alternates."""
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ]
    for page in pages:
        for loc in (page["lat"], page["cyr"]):
            lines.append("  <url>")
            lines.append(f"    <loc>{html.escape(loc, quote=False)}</loc>")
            lines.append(f'    <xhtml:link rel="alternate" hreflang="sr-Latn" href="{html.escape(page["lat"], quote=True)}"/>')
            lines.append(f'    <xhtml:link rel="alternate" hreflang="sr-Cyrl" href="{html.escape(page["cyr"], quote=True)}"/>')
            lines.append(f'    <xhtml:link rel="alternate" hreflang="x-default" href="{html.escape(page["cyr"], quote=True)}"/>')
            lines.append("  </url>")
    lines.append("</urlset>")
    return "\n".join(lines) + "\n"


def robots_txt(origin: str) -> str:
    return f"User-agent: *\nAllow: /\n\nSitemap: {origin}/sitemap.xml\n"


def page_id(rel_path: str) -> str | None:
    """The page name for a tree-relative page path, or ``None`` for a page the head cannot name."""
    if rel_path == "index.html":
        return "home"
    parts = rel_path.split("/")
    if len(parts) == 2 and parts[1] == "index.html":
        return PAGE_IDS.get(parts[0])
    return None


def page_path(rel_path: str) -> str:
    """The address of the page below the tree root, with the trailing slash a folder URL has."""
    return "" if rel_path == "index.html" else rel_path[:-len("index.html")]


def head_markup(rel_path: str, title: str, description: str, script: str, origin: str,
                jsonld: dict | None = None, text=None,
                canonical: str | None = None, alternates: bool = True) -> str:
    """The head block for one page. ``text`` transliterates the JSON-LD for the mirror.

    ``canonical`` overrides the page's own address; an empty string leaves the link out.
    ``alternates`` False drops the links to the other script, for pages that must not be indexed.
    """
    path = page_path(rel_path)
    lat = f"{origin}/{path}"
    cyr = f"{origin}/cir/{path}"
    own = cyr if script == "cyr" else lat
    canonical = own if canonical is None else canonical
    locale = "sr_Cyrl_RS" if script == "cyr" else "sr_RS"
    lines = [
        f'<meta name="description" content="{html.escape(description, quote=True)}">',
    ]
    if canonical:
        lines.append(f'<link rel="canonical" href="{html.escape(canonical, quote=True)}">')
    if alternates:
        lines += [
            f'<link rel="alternate" hreflang="sr-Latn" href="{html.escape(lat, quote=True)}">',
            f'<link rel="alternate" hreflang="sr-Cyrl" href="{html.escape(cyr, quote=True)}">',
            f'<link rel="alternate" hreflang="x-default" href="{html.escape(cyr, quote=True)}">',
        ]
    image = f"{origin}/{OG_IMAGE}"
    lines += [
        '<meta property="og:type" content="website">',
        f'<meta property="og:url" content="{html.escape(canonical or own, quote=True)}">',
        f'<meta property="og:locale" content="{locale}">',
        f'<meta property="og:title" content="{html.escape(title, quote=True)}">',
        f'<meta property="og:description" content="{html.escape(description, quote=True)}">',
        f'<meta property="og:image" content="{html.escape(image, quote=True)}">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{html.escape(title, quote=True)}">',
        f'<meta name="twitter:description" content="{html.escape(description, quote=True)}">',
        f'<meta name="twitter:image" content="{html.escape(image, quote=True)}">',
    ]
    if jsonld is not None:
        payload = _transliterated(jsonld, text or (lambda value: value))
        body = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
        lines.append(f'<script type="application/ld+json">{body}</script>')
    return "\n".join(lines)


def jsonld_page(origin: str, script: str, site_name: str, site_description: str) -> dict:
    """The site description and its dataset, for the landing and the about page."""
    lang = "sr-Cyrl" if script == "cyr" else "sr-Latn"
    home = f"{origin}/cir/" if script == "cyr" else f"{origin}/"
    about = f"{origin}/cir/o-projektu/" if script == "cyr" else f"{origin}/o-projektu/"
    website = {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "name": site_name,
        "url": home,
        "inLanguage": lang,
        "description": site_description,
    }
    dataset = {
        "@context": "https://schema.org",
        "@type": "Dataset",
        "name": site_name,
        "description": site_description,
        "url": about,
        "inLanguage": [lang],
        "license": "https://creativecommons.org/licenses/by/4.0/",
        "isAccessibleForFree": True,
    }
    return {"@context": "https://schema.org", "@graph": [website, dataset]}


def _transliterated(value, text):
    """Every string in the JSON-LD goes through ``text``, except the machine values in JSONLD_KEEP."""
    if isinstance(value, str):
        return text(value)
    if isinstance(value, list):
        return [_transliterated(item, text) for item in value]
    if isinstance(value, dict):
        return {name: (item if name in JSONLD_KEEP else _transliterated(item, text)) for name, item in value.items()}
    return value
