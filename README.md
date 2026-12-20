# value47.github.io

Research notes per asset, served by GitHub Pages at https://value47.github.io from the repository root.
Plain HTML and one stylesheet; no external fonts, scripts or trackers.

## Pages

| URL | Page | Lists |
|---|---|---|
| `/` | Assets | every asset |
| `/<id>/` | the asset | Technical (with its two terms) and Analytical |
| `/<id>/technical/` | Technical | Short term, Long term |
| `/<id>/technical/short/` | Short-term fact sheet | — |
| `/<id>/technical/long/` | Long-term fact sheet | — |
| `/<id>/analytical/` | Analytical: coming soon | — |
| `/404.html` | Page not found | — |

Every page has a breadcrumb under the header (sticky with it) and, below the asset level, a switcher to its
siblings (BTC ⇄ ETH, Technical ⇄ Analytical, Short term ⇄ Long term). In browsers with cross-document View
Transitions, going deeper slides the content in from the right and going up from the left; elsewhere, and with
reduced motion preferred, pages simply load.

## Content: `content/assets.json`

```json
{
  "updated": "2026-12-20",
  "assets": [
    {
      "id": "btc",
      "name": "Bitcoin",
      "symbol": "BTC",
      "intro": "One or two sentences about the asset.",
      "sections": {
        "technical": {
          "short": {
            "as_of": "2026-12-20",
            "headline": "One line: the current short-term picture.",
            "facts": [["Label", "Value"], ["Daily trend", "Bearish"], ["Last daily pivot", 84250]],
            "notes": ["A short note.", "Another short note."]
          },
          "long": { "as_of": "…", "headline": "…", "facts": [], "notes": [] }
        },
        "analytical": null
      }
    }
  ]
}
```

- `id`: lowercase letters, digits and `-`; used in the URLs. Not `css`, `content`, `index`, `404` or `favicon`.
- `technical.short` and `technical.long` are fact sheets: `as_of` is a date `YYYY-MM-DD`; `headline` is text;
  `facts` is a list of `[label, value]` pairs (label text, value text or a number), shown as a two-column table;
  `notes` is a list of short texts. Empty `facts` or `notes` show "No facts yet" / "No notes yet".
- `analytical` must be `null` for now: the analytical pages show "Coming soon".
- All text is HTML-escaped; `build.py` stops with a message if a field is missing or malformed.

## Build and publish

1. Edit `content/assets.json` and update the `updated` date at the top.
2. Build the pages (Python 3, standard library only):

   ```sh
   python3 build.py
   ```

   This rewrites `index.html`, every page under `<id>/` and `404.html`. Do not edit those files by hand.
   If you remove an asset, delete its folder too.
3. Commit the JSON and the generated pages, then push to `main`. GitHub Pages publishes within a minute or two.

## Preview locally

```sh
python3 -m http.server 8000
```

Run it in this folder and open http://localhost:8000. (This server does not serve `404.html` for missing
paths; open `/404.html` directly.)
