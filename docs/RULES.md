# value47: rule set

Every change to the site, by a person or a tool, follows these rules. `build.py` enforces the rules marked **[checked]**;
the rest are checked by review. If a rule must change, change it here first, then the code.

## 1. Semantic rules: what each thing means

### 1.1 Hierarchy (four levels, no more)
| Level | URL | Means | Holds |
|---|---|---|---|
| Assets | `/` | Everything we cover | One row per asset: symbol, name, optional state chips. Nothing else |
| Asset | `/<id>/` | One market | Intro (behind the info tip only), its sections |
| Section | `/<id>/technical/`, `/<id>/analytical/` | One way of looking at the market | Its terms; Analytical shows "Coming soon" until it has content |
| Term | `/<id>/technical/short/`, `/<id>/technical/long/` | One time horizon | One fact sheet |

- **Technical** = what the price and our pivot rules say now: market condition, trends, pivots, signals, volatility.
- **Analytical** = why, and what history says about it (simulations, success rates). **Coming soon**: `null` until it has
  real content **[checked]**.
- **Short term** = daily and 4-hour candles: days to a few weeks. **Long term** = weekly candles: months.
- A new level is added only by changing this file first. Prefer shortcuts (palette, switchers) over depth.
- **Research apps** sit outside the asset hierarchy at `/<app>/` (first: `/ai_supply_chain/`). Source in `apps/<app>/`,
  built with `npm run build` into one self-contained `index.html` (no CDN, no external requests). They may use React,
  OpenUI Lang and Material 3 tokens; section 1.2 content rules and section 3 accessibility and responsive rules still apply.

### 1.2 Content
- **Facts, not principles.** A fact sheet holds measured values from our system on a stated date. Explanations of how
  the method works belong in a hint (one per fact) or a future method page, never in the facts or headline.
- **Every figure has a date** (`as_of`) and comes from a run we can reproduce. No hand-typed or rounded-by-feel numbers.
- **Never advice.** Describe what the rules see; never tell the reader to buy, sell, wait, hold, enter or size.
  Forbidden on the page: "should", "buy", "sell", "entry", "target", "we recommend", "opportunity".
- **Simulated results** are always labelled "simulation on past data" and never shown without the holding benchmark.
- **One idea per item.** A headline is one sentence; a note is one sentence; a fact is one label and one value.
- **State** (`bullish`, `bearish`, `neutral`) is the market condition of that horizon from our rules, not an opinion.
- **No placeholder text on the live site.** "TBD" may exist locally, never in a push.
- **No personal names, no contact data, no trackers.**

### 1.3 Disclosure (less text on screen)
- Visible by default: names, headlines, fact labels and values, dates, state chips.
- One step away (info tip, folded notes, deeper page): intros, hints, notes, explanations.
- The "not investment advice" line appears once per page, in the footer.

## 2. Syntax rules: how things are written

### 2.1 `content/assets.json`
```json
{
  "updated": "YYYY-MM-DD",
  "assets": [{
    "id": "btc", "name": "Bitcoin", "symbol": "BTC", "intro": "One or two sentences.",
    "sections": {
      "technical": {
        "short": {"as_of": "YYYY-MM-DD", "headline": "…", "state": "bearish",
                  "facts": [["Label", "Value", "Optional hint"]], "notes": ["…"]},
        "long":  {"as_of": "…", "headline": "…", "facts": [], "notes": []}
      },
      "analytical": null
    }
  }]
}
```
- `id`: lowercase letters, digits and `-`; unique; not `css js docs content index 404 favicon` **[checked]**.
- `as_of`, `updated`: `YYYY-MM-DD` **[checked]**. `updated` = the newest `as_of`.
- `state`: absent, `bullish`, `bearish` or `neutral` **[checked]**.
- `facts`: `[label, value]` or `[label, value, hint]`; label and hint text, value text or number **[checked]**.
- `notes`: a list of non-empty texts **[checked]**.

### 2.2 Lengths
| Field | Limit |
|---|---|
| `intro` | ≤ 2 sentences, ≤ 220 characters |
| `headline` | 1 sentence, ≤ 90 characters |
| fact label | ≤ 4 words, sentence case ("Last daily pivot") |
| fact value | ≤ 28 characters |
| hint | 1 sentence, ≤ 140 characters |
| notes | ≤ 3 per sheet, 1 sentence each |
| facts | 5–10 per sheet |

### 2.3 Numbers, dates and words
- Prices in US dollars with thousands separators: `$87,410` (no cents above $1,000; two decimals below).
- Percentages with one decimal and a sign where it is a change: `+4.2%`, `−3.1%` (true minus sign). Levels without
  sign: `6.6%`.
- Trend scores as signed integers: `+2`, `−1`, `0`.
- Dates on the page: `20 Dec 2026`; in data: `2026-12-20`. Times in UTC, said so.
- Market condition words, always these: hyper-bearish, bearish, neutral, bullish, hyper-bullish.
- Plain English, sentence case for labels and headings, no exclamation marks, no emoji.
- Asset names as the market uses them (Bitcoin, Ethereum); symbols in capitals (BTC, ETH).

## 3. Build and code rules
- Pages come only from `python3 build.py`; never edit the generated HTML by hand. Commit source and output together.
- Python standard library only; no frameworks, web fonts, external scripts, trackers or CDNs.
- CSS and JS are linked with a content hash (`?v=`) so browsers never use an old copy; rebuild after editing them.
- Everything works without JavaScript; JS only adds the palette, shortcuts and the direction of page slides.
- Accessibility: WAI-ARIA breadcrumb and tooltip patterns, `aria-current` on the current page, keyboard reachable,
  state never by colour alone, `prefers-reduced-motion` respected, touch targets ≥ 44 px.
- Responsive: no horizontal scroll from 320 to 1440 px; facts stack under 420 px; tips stay inside the viewport.
- Before every push: build, serve locally, check the changed pages at 390 px and desktop, in dark and light mode.
- After every push: wait for the Pages build, check the live pages answer 200 and show the change.
- Commits: small, saying what changed and why; no mention of tools that wrote them, no co-author lines.
