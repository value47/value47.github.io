#!/usr/bin/env python3
"""Build the value47 site from content/assets.json.

Pages (every parent lists its children and links down):

  /                          Assets
  /<id>/                     the asset
  /<id>/technical/           technical view, short term and long term
  /<id>/technical/short/     short-term fact sheet
  /<id>/technical/long/      long-term fact sheet
  /<id>/analytical/          analytical view (coming soon)
  /404.html

Python 3 standard library only. Run: python3 build.py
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
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

SECTIONS = [("technical", "Technical"), ("analytical", "Analytical")]
TERMS = [("short", "Short term"), ("long", "Long term")]
NOT_ADVICE = "These are research notes, not investment advice."


# Sets <html data-vt="down|up|side"> for the incoming page of a cross-document view
# transition, from the URL depth of the page we came from. The CSS slides the content
# from the right when going deeper and from the left when going up. Without view
# transitions (or JavaScript) nothing happens and the links work as usual.
DIRECTION_SCRIPT = """
addEventListener("pagereveal", function (ev) {
  var vt = ev.viewTransition;
  if (!vt) return;
  var from = "";
  try {
    var act = window.navigation && navigation.activation;
    from = act && act.from && act.from.url ? act.from.url : document.referrer;
  } catch (_) { from = document.referrer; }
  if (!from) return;
  function depth(u) {
    return new URL(u, location.href).pathname.replace(/index\\.html$/, "").split("/").filter(Boolean).length;
  }
  var a = depth(from), b = depth(location.href);
  var root = document.documentElement;
  root.dataset.vt = b > a ? "down" : b < a ? "up" : "side";
  vt.finished.finally(function () { delete root.dataset.vt; });
});
""".strip()


def e(text) -> str:
    return escape(str(text), quote=True)


# --- shared page parts -------------------------------------------------------

def breadcrumb(crumbs: list) -> str:
    """WAI-ARIA breadcrumb. crumbs = [(label, href, short_label or None), ...]; the last is the current page."""
    items = []
    last = len(crumbs) - 1
    for i, (label, href, short) in enumerate(crumbs):
        text = e(label)
        if short and short != label:
            text = f'<span class="full">{e(label)}</span><span class="abbr" aria-hidden="true">{e(short)}</span>'
        # One view-transition name per level: shared levels stay put, a new level fades in.
        li = f'<li style="view-transition-name: crumb-{i}">'
        if i == last:
            items.append(f'{li}<a href="{e(href)}" aria-current="page">{text}</a></li>')
        else:
            items.append(f'{li}<a href="{e(href)}">{text}</a></li>')
    return (
        '<nav class="crumbs" aria-label="Breadcrumb"><div class="wrap"><ol>'
        + "".join(items)
        + "</ol></div></nav>"
    )


def switcher(label: str, options: list, current: str) -> str:
    """Sibling switcher: plain links shown as a segmented control. options = [(key, text, href, badge)]."""
    links = []
    for key, text, href, badge in options:
        cur = ' aria-current="page"' if key == current else ""
        tag = f' <span class="badge">{e(badge)}</span>' if badge else ""
        links.append(f'<a href="{e(href)}"{cur}>{e(text)}{tag}</a>')
    return f'<nav class="switch" aria-label="{e(label)}">{"".join(links)}</nav>'


def title_block(kicker: str, title: str, extra: str = "") -> str:
    return f"""  <header class="page-title">
    <p class="kicker">{e(kicker)}</p>
    <h1 id="page-title">{e(title)}</h1>
{extra}  </header>"""


def page(title: str, description: str, crumbs: list, head: str, body: str, updated: str,
         main_current: bool = False) -> str:
    nav_attr = ' aria-current="page"' if main_current else ""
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
<script>{DIRECTION_SCRIPT}</script>
</head>
<body>
<div class="topbar">
<header class="site-head">
  <div class="wrap">
    <a class="brand" href="/">value<span>47</span></a>
    <nav class="nav" aria-label="Main"><a href="/"{nav_attr}>Assets</a></nav>
  </div>
</header>
{breadcrumb(crumbs)}
</div>
<main>
<div class="page"><div class="wrap">
{head}
  <div class="page-body">
{body}
  </div>
</div></div>
</main>
<footer class="site-foot">
  <div class="wrap">Research notes, not investment advice. Updated {e(updated)}.</div>
</footer>
</body>
</html>
"""


# --- the pages ---------------------------------------------------------------

def url(*parts: str) -> str:
    return "/" + "".join(f"{p}/" for p in parts)


def asset_crumbs(a: dict) -> list:
    return [("Assets", "/", None), (a["name"], url(a["id"]), a["symbol"])]


def index_page(assets: list, updated: str) -> str:
    items = "\n".join(
        f"""      <li><a href="{url(a['id'])}">
        <span class="sym">{e(a['symbol'])}</span>
        <span><span class="name">{e(a['name'])}</span><span class="intro">{e(a['intro'])}</span></span>
        <span class="arrow" aria-hidden="true">&rarr;</span>
      </a></li>"""
        for a in assets
    )
    body = f"""  <p class="lead">Our technical view on each asset, short term and long term. The analytical view is coming soon.</p>
  <div class="section-head"><h2>All assets</h2></div>
  <ul class="rows">
{items}
  </ul>"""
    return page(
        "Assets · value47",
        "value47 research notes: technical facts per asset, short term and long term.",
        [("Assets", "/", None)], title_block("Research notes", "Assets"), body, updated, main_current=True)


def asset_switch(assets: list, current: str) -> str:
    return switcher("Assets", [(a["id"], a["symbol"], url(a["id"]), None) for a in assets], current)


def section_switch(a: dict, current: str) -> str:
    opts = [("technical", "Technical", url(a["id"], "technical"), None),
            ("analytical", "Analytical", url(a["id"], "analytical"), "Soon")]
    return switcher(f"{a['name']} sections", opts, current)


def term_switch(a: dict, current: str) -> str:
    opts = [(tk, label, url(a["id"], "technical", tk), None) for tk, label in TERMS]
    return switcher(f"{a['name']} technical terms", opts, current)


def count(n: int, word: str) -> str:
    return f"{n} {word}" + ("" if n == 1 else "s")


def asof(date: str) -> str:
    return f'<time datetime="{e(date)}">{e(date)}</time>'


def asset_page(a: dict, assets: list, updated: str) -> str:
    tech = a["sections"]["technical"]
    term_rows = "\n".join(
        f"""        <li><a href="{url(a['id'], 'technical', tk)}">
          <span class="row-label">{e(label)}</span>
          <span><span class="name">{e(tech[tk]['headline'])}</span><span class="intro">As of {asof(tech[tk]['as_of'])}</span></span>
          <span class="arrow" aria-hidden="true">&rarr;</span>
        </a></li>"""
        for tk, label in TERMS
    )
    body = f"""  <p class="lead">{e(a['intro'])}</p>
  <p class="note small">{NOT_ADVICE}</p>
  <div class="section-head"><h2>Sections</h2></div>
  <div class="grid">
    <section class="card" aria-labelledby="sec-technical">
      <h3 class="card-title" id="sec-technical"><a href="{url(a['id'], 'technical')}">Technical <span aria-hidden="true">&rarr;</span></a></h3>
      <p class="card-text">Fact sheets for the short term and the long term.</p>
      <ul class="rows rows-compact">
{term_rows}
      </ul>
    </section>
    <section class="card card-soon" aria-labelledby="sec-analytical">
      <h3 class="card-title" id="sec-analytical"><a href="{url(a['id'], 'analytical')}">Analytical</a> <span class="badge">Coming soon</span></h3>
      <p class="card-text">Our analytical view on {e(a['name'])} is in preparation.</p>
    </section>
  </div>"""
    head = title_block(a["symbol"], a["name"], "    " + asset_switch(assets, a["id"]) + "\n")
    return page(f"{a['name']} ({a['symbol']}) · value47", a["intro"], asset_crumbs(a), head, body, updated)


def technical_page(a: dict, updated: str) -> str:
    tech = a["sections"]["technical"]
    rows = "\n".join(
        f"""    <li><a href="{url(a['id'], 'technical', tk)}">
      <span class="row-label">{e(label)}</span>
      <span><span class="name">{e(tech[tk]['headline'])}</span><span class="intro">As of {asof(tech[tk]['as_of'])} · {count(len(tech[tk]['facts']), 'fact')}, {count(len(tech[tk]['notes']), 'note')}</span></span>
      <span class="arrow" aria-hidden="true">&rarr;</span>
    </a></li>"""
        for tk, label in TERMS
    )
    body = f"""  <div class="section-head"><h2>Terms</h2></div>
  <ul class="rows rows-terms">
{rows}
  </ul>
  <p class="note small">{NOT_ADVICE}</p>"""
    crumbs = asset_crumbs(a) + [("Technical", url(a["id"], "technical"), None)]
    head = title_block(a["name"], "Technical", "    " + section_switch(a, "technical") + "\n")
    return page(f"Technical · {a['name']} · value47", f"Technical view on {a['name']}, short term and long term.",
                crumbs, head, body, updated)


def term_page(a: dict, tk: str, label: str, updated: str) -> str:
    sheet = a["sections"]["technical"][tk]
    if sheet["facts"]:
        fact_rows = "\n".join(
            f'      <tr><th scope="row">{e(k)}</th><td>{e(v)}</td></tr>' for k, v in sheet["facts"])
        facts = f"""  <table class="facts">
    <caption class="visually-hidden">{e(label)} facts for {e(a['name'])}</caption>
    <tbody>
{fact_rows}
    </tbody>
  </table>"""
    else:
        facts = '  <p class="muted">No facts yet.</p>'
    if sheet["notes"]:
        notes = '  <ul class="notes">\n' + "\n".join(
            f"    <li>{e(n)}</li>" for n in sheet["notes"]) + "\n  </ul>"
    else:
        notes = '  <p class="muted">No notes yet.</p>'
    body = f"""  <p class="asof small">As of {asof(sheet['as_of'])}</p>
  <p class="lead headline">{e(sheet['headline'])}</p>
  <div class="section-head"><h2>Facts</h2></div>
{facts}
  <div class="section-head"><h2>Notes</h2></div>
{notes}
  <p class="note small">{NOT_ADVICE}</p>"""
    crumbs = asset_crumbs(a) + [("Technical", url(a["id"], "technical"), None),
                                (label, url(a["id"], "technical", tk), None)]
    head = title_block(f"{a['name']} · Technical", label, "    " + term_switch(a, tk) + "\n")
    return page(f"{label} · Technical · {a['name']} · value47",
                f"{label} technical facts for {a['name']}.", crumbs, head, body, updated)


def analytical_page(a: dict, updated: str) -> str:
    body = f"""  <div class="soon-box">
    <p class="badge">Coming soon</p>
    <p class="soon-text">Our analytical view on {e(a['name'])} is in preparation. Short-term and long-term pages will appear here.</p>
    <p class="small"><a href="{url(a['id'], 'technical')}">See the technical view &rarr;</a></p>
  </div>"""
    crumbs = asset_crumbs(a) + [("Analytical", url(a["id"], "analytical"), None)]
    head = title_block(a["name"], "Analytical", "    " + section_switch(a, "analytical") + "\n")
    return page(f"Analytical · {a['name']} · value47", f"Analytical view on {a['name']}: coming soon.",
                crumbs, head, body, updated)


def not_found_page(updated: str) -> str:
    body = """  <p class="lead">This page does not exist, or it has moved.</p>
  <p><a href="/">&larr; Back to the assets</a></p>"""
    return page("Page not found · value47", "Page not found.",
                [("Assets", "/", None), ("Page not found", "/404.html", None)],
                title_block("404", "Page not found"), body, updated)


# --- validation --------------------------------------------------------------

def fail(msg: str) -> None:
    sys.exit(f"content/assets.json: {msg}")


def is_text(v) -> bool:
    return isinstance(v, str) and v.strip() != ""


def validate_sheet(aid: str, tk: str, sheet) -> None:
    where = f"asset '{aid}': sections.technical.{tk}"
    if not isinstance(sheet, dict):
        fail(f"{where} must be an object with as_of, headline, facts, notes")
    for field in ("as_of", "headline", "facts", "notes"):
        if field not in sheet:
            fail(f"{where}: missing '{field}'")
    if not isinstance(sheet["as_of"], str) or not DATE_RE.match(sheet["as_of"]):
        fail(f"{where}.as_of must be a date YYYY-MM-DD")
    if not is_text(sheet["headline"]):
        fail(f"{where}.headline must be non-empty text")
    if not isinstance(sheet["facts"], list):
        fail(f"{where}.facts must be a list of [label, value] pairs")
    for i, fact in enumerate(sheet["facts"]):
        ok = (isinstance(fact, list) and len(fact) == 2 and is_text(fact[0])
              and (is_text(fact[1]) or (isinstance(fact[1], (int, float)) and not isinstance(fact[1], bool))))
        if not ok:
            fail(f"{where}.facts[{i}] must be [label, value] (text label; text or number value)")
    if not isinstance(sheet["notes"], list) or not all(is_text(n) for n in sheet["notes"]):
        fail(f"{where}.notes must be a list of non-empty texts")


def validate(data: dict) -> None:
    if not is_text(data.get("updated")):
        fail("missing 'updated'")
    seen = set()
    for a in data.get("assets", []):
        for field in ("id", "name", "symbol", "intro", "sections"):
            if field not in a:
                fail(f"asset {a.get('id', '?')}: missing '{field}'")
        aid = a["id"]
        if not isinstance(aid, str) or not ID_RE.match(aid) or aid in RESERVED:
            fail(f"asset id '{aid}': use lowercase letters, digits and '-', not a reserved name")
        if aid in seen:
            fail(f"asset id '{aid}' appears twice")
        seen.add(aid)
        sections = a["sections"]
        tech = sections.get("technical")
        if not isinstance(tech, dict):
            fail(f"asset '{aid}': missing sections.technical")
        for tk, _ in TERMS:
            validate_sheet(aid, tk, tech.get(tk))
        if "analytical" not in sections or sections["analytical"] is not None:
            fail(f"asset '{aid}': sections.analytical must be null (the analytical view is coming soon)")


# --- main --------------------------------------------------------------------

def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
    print("wrote", path.relative_to(ROOT))


def main() -> None:
    data = json.loads(CONTENT.read_text(encoding="utf-8"))
    validate(data)
    updated, assets = data["updated"], data["assets"]
    write(ROOT / "index.html", index_page(assets, updated))
    for a in assets:
        base = ROOT / a["id"]
        write(base / "index.html", asset_page(a, assets, updated))
        write(base / "technical" / "index.html", technical_page(a, updated))
        for tk, label in TERMS:
            write(base / "technical" / tk / "index.html", term_page(a, tk, label, updated))
        write(base / "analytical" / "index.html", analytical_page(a, updated))
    write(ROOT / "404.html", not_found_page(updated))


if __name__ == "__main__":
    main()
