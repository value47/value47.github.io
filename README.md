# value47.github.io

Rules for content and code: [docs/RULES.md](docs/RULES.md). Read them before changing anything.

Research notes per asset, served by GitHub Pages at https://value47.github.io from the repository root.
Plain HTML, one stylesheet and one small script; no external fonts, libraries or trackers. Every page works
without JavaScript; the script only adds the jump palette and keyboard shortcuts.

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

Pages are responsive from 320 px up (fluid type, 44 px touch targets, facts stacked under 420 px).
The breadcrumb shows the current page as text (not a link). Design choices and their sources:
`docs/design-research.md`.

### Keyboard and jump palette (`js/site.js`)

| Key | Action |
|---|---|
| ⌘K / Ctrl K, or `/` | open the jump palette: type part of a name ("eth long"), ↑ ↓ to choose, Enter to open |
| ← → | previous / next sibling (BTC ⇄ ETH, Technical ⇄ Analytical, Short term ⇄ Long term) |
| Esc | close the palette; with nothing open, go up one level |

Keys are ignored while typing in a field or when Alt, Ctrl or ⌘ is held (except ⌘K / Ctrl K). On phones the
"Jump to" button in the header opens the same palette. `/` replaces Firefox's quick find on this site.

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
            "state": "bearish",
            "facts": [["Label", "Value"], ["Daily trend", "Bearish", "From the last four confirmed daily pivots."],
                      ["Last daily pivot", 84250]],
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

- `id`: lowercase letters, digits and `-`; used in the URLs. Not `css`, `js`, `docs`, `content`, `index`, `404`
  or `favicon`.
- `technical.short` and `technical.long` are fact sheets: `as_of` is a date `YYYY-MM-DD`; `headline` is text;
  `facts` is a list of `[label, value]` pairs (label text, value text or a number), shown as a two-column table;
  `notes` is a list of short texts. Empty `facts` show "No facts yet"; empty `notes` show nothing.
  Aim for 5–10 short facts per sheet; put the explanation in the notes or a hint, not in the value.
- Optional on a fact sheet: `state`, one of `bullish`, `bearish`, `neutral`. It is shown as a small chip (an arrow
  and the word, never colour alone) on the asset list, the asset and technical pages, the sheet and the jump
  palette. Leave it out while there is no reading: nothing is shown.
- Optional on a fact: a third item, a short hint, shown behind an info button next to the label (hover, focus or
  tap). Example: `["Daily trend", "Bearish", "From the last four confirmed daily pivots."]`.
- `analytical` must be `null` for now: the analytical pages show "Coming soon".
- All text is HTML-escaped; `build.py` stops with a message if a field is missing or malformed.

## Build and publish

1. Edit `content/assets.json` and update the `updated` date at the top.
2. Build the pages (Python 3, standard library only):

   ```sh
   python3 build.py
   ```

   This rewrites `index.html`, every page under `<id>/` and `404.html`. Do not edit those files by hand.
   The stylesheet and script links carry a hash of the file (`?v=…`), so rebuild after changing `css/site.css`
   or `js/site.js`, or browsers keep the old copy.
   If you remove an asset, delete its folder too.
3. Commit the JSON and the generated pages, then push to `main`. GitHub Pages publishes within a minute or two.

## Preview locally

```sh
python3 -m http.server 8000
```

Run it in this folder and open http://localhost:8000. (This server does not serve `404.html` for missing
paths; open `/404.html` directly.)
