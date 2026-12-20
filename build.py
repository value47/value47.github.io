#!/usr/bin/env python3
"""Build the value47 site from content/assets.json.

Writes index.html (the Assets page), <id>/index.html for each asset and
404.html. Python 3 standard library only. Run: python3 build.py
"""
from __future__ import annotations

import json
import re
import sys
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CONTENT = ROOT / "content" / "assets.json"
RESERVED = {"css", "content", "index", "404", "favicon"}
ID_RE = re.compile(r"^[a-z0-9][a-z0-9-]*$")

SECTIONS = [("technical", "Technical"), ("analytical", "Analytical")]
TERMS = [("long", "Long term"), ("short", "Short term")]


def e(text) -> str:
    return escape(str(text), quote=True)


def page(title: str, description: str, body: str, updated: str, current: str = "") -> str:
    nav_attr = ' aria-current="page"' if current == "assets" else ""
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(description)}">
<meta name="theme-color" content="#fbfaf7" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#15161a" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/css/site.css">
</head>
<body>
<header class="site-head">
  <div class="wrap">
    <a class="brand" href="/">value<span>47</span></a>
    <nav class="nav" aria-label="Main"><a href="/"{nav_attr}>Assets</a></nav>
  </div>
</header>
<main>
{body}
</main>
<footer class="site-foot">
  <div class="wrap">Research notes, not investment advice. Updated {e(updated)}.</div>
</footer>
</body>
</html>
"""


def index_body(assets: list) -> str:
    items = "\n".join(
        f"""      <li><a href="/{e(a['id'])}/">
        <span class="sym">{e(a['symbol'])}</span>
        <span><span class="name">{e(a['name'])}</span><span class="intro">{e(a['intro'])}</span></span>
        <span class="arrow" aria-hidden="true">&rarr;</span>
      </a></li>"""
        for a in assets
    )
    return f"""<div class="page"><div class="wrap">
  <p class="kicker">Research notes</p>
  <h1>Assets</h1>
  <p class="lead">Short summaries of our technical and analytical view on each asset, long term and short term.</p>
  <div class="section-head"><h2>All assets</h2></div>
  <ul class="asset-list">
{items}
  </ul>
</div></div>"""


def asset_body(a: dict) -> str:
    parts = []
    for key, label in SECTIONS:
        section = a["sections"][key]
        cards = "\n".join(
            f"""    <div class="card">
      <h3 class="term">{e(term)}</h3>
      <p>{e(section[tk])}</p>
    </div>"""
            for tk, term in TERMS
        )
        parts.append(
            f"""  <section aria-labelledby="{key}">
  <div class="section-head"><h2 id="{key}">{e(label)}</h2></div>
  <div class="grid">
{cards}
  </div>
  </section>"""
        )
    sections = "\n".join(parts)
    return f"""<div class="page"><div class="wrap">
  <p class="kicker">{e(a['symbol'])}</p>
  <h1>{e(a['name'])}</h1>
  <p class="lead">{e(a['intro'])}</p>
  <p class="note small">These are research notes, not investment advice. The figures come from simulations on past data.</p>
{sections}
  <p class="back small"><a href="/">&larr; All assets</a></p>
</div></div>"""


NOT_FOUND = """<div class="page"><div class="wrap">
  <p class="kicker">404</p>
  <h1>Page not found</h1>
  <p class="lead">This page does not exist, or it has moved.</p>
  <p><a href="/">&larr; Back to the assets</a></p>
</div></div>"""


def validate(data: dict) -> None:
    seen = set()
    for a in data["assets"]:
        for field in ("id", "name", "symbol", "intro", "sections"):
            if field not in a:
                sys.exit(f"asset {a.get('id', '?')}: missing '{field}'")
        aid = a["id"]
        if not ID_RE.match(aid) or aid in RESERVED:
            sys.exit(f"asset id '{aid}': use lowercase letters, digits and '-', not a reserved name")
        if aid in seen:
            sys.exit(f"asset id '{aid}' appears twice")
        seen.add(aid)
        for key, _ in SECTIONS:
            for tk, _ in TERMS:
                if not a["sections"].get(key, {}).get(tk):
                    sys.exit(f"asset '{aid}': missing sections.{key}.{tk}")


def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
    print("wrote", path.relative_to(ROOT))


def main() -> None:
    data = json.loads(CONTENT.read_text(encoding="utf-8"))
    validate(data)
    updated, assets = data["updated"], data["assets"]
    write(ROOT / "index.html", page(
        "Assets · value47",
        "value47 research notes: technical and analytical summaries per asset, long term and short term.",
        index_body(assets), updated, current="assets"))
    for a in assets:
        write(ROOT / a["id"] / "index.html", page(
            f"{a['name']} ({a['symbol']}) · value47", a["intro"], asset_body(a), updated))
    write(ROOT / "404.html", page("Page not found · value47", "Page not found.", NOT_FOUND, updated))


if __name__ == "__main__":
    main()
