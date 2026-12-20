# Design research: what award-winning and best-practice sites suggest for value47

December 2026. Question: how can a tiny static research site (no framework, no external libraries) become more
elegant and easier to use, with less text on each page and the detail one step away?

## Examples looked at

| # | Example (award or standing) | What makes the UX special | Fits value47? |
|---|---|---|---|
| 1 | [Lando Norris](https://www.awwwards.com/websites/sites_of_the_year/) by OFF+BRAND, Awwwards Site of the Year 2025 + Developer Award | A brand show: heavy WebGL and motion; the experience is the content | No. Heavy, slow on phones, nothing to read quickly |
| 2 | [Messenger](https://www.awwwards.com/websites/sites_of_the_year/) by abeto, Awwwards Site of the Year 2025 | A small 3D world to explore; delight through play | No. Exploration is the opposite of "find the fact fast" |
| 3 | [Igloo Inc](https://www.awwwards.com/websites/sites_of_the_year/) by abeto, Awwwards Site of the Year 2024 (with Don't Board Me and Opal Tadpole) | Immersive 3D landing page | No, for the same reasons. Useful as the "award" reference point only |
| 4 | [stripe.dev](https://www.awwwards.com/sites/stripe-dot-dev), Awwwards Site of the Day 9 Oct 2024 + Dev Award | A working console, colour themes, an endless footer: a developer site that rewards the keyboard | Yes, the idea: a keyboard way to jump anywhere (command palette), without the gimmicks |
| 5 | [Poor Charlie's Almanack](https://www.awwwards.com/sites/poor-charlies-almanack) (Stripe Press), Awwwards Site of the Day | A calm, book-like reading experience; typography first | Yes, as tone: our journal look already follows it |
| 6 | [Wakuli Impact Report](https://blog.readymag.com/websites-of-the-year-2025/), Readymag Websites of the Year 2025, community choice | Dense data unfolds step by step; short blocks, whitespace | Yes: the closest match to the owner's "less text, go deeper" |
| 7 | [People Look at Art or Art Looks at People](https://blog.readymag.com/websites-of-the-year-2025/) by Anton Repponen, Readymag 2025 jury choice | Minimal, restrained type; the content is the only hero | Yes, as restraint: one accent, no decoration |
| 8 | [GOV.UK](https://www.gov.uk/government/news/govuk-wins-design-of-the-year-2013), Design Museum Design of the Year 2013 ("well thought out, yet understated") | Plain words, one task per page, and the [summary list](https://design-system.service.gov.uk/components/summary-list/): key, value, optional action | Yes: our fact sheet is a summary list; a short hint per fact can sit behind an info tip |
| 9 | [Our World in Data](https://ourworldindata.org/we-won-the-lovie-award), Lovie Award 2019; RSS award for data visualisation 2024 | A one-line takeaway above every chart; the data one click deeper | Yes: headline first, facts below, notes folded |
| 10 | [Edward Tufte, sparklines](https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/) | "Word-sized graphics": a line the size of a word, a dot on the last value, a grey band for normal | Later: we have no price series yet |
| 11 | [Rauno Freiberg, interaction design](https://rauno.me/craft/interaction-design) (designer of Vercel's command menu, built on Paco Coursey's [cmdk](https://www.npmjs.com/package/cmdk)) | Frequent keyboard actions must be instant (no opening animation); motion must start from where things live | Yes: palette opens instantly; page slides keep their direction |
| 12 | [Nielsen Norman Group: breadcrumbs](https://www.nngroup.com/articles/breadcrumbs/) and [progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/) | Breadcrumbs show the place in the hierarchy, never wrap on phones; disclosure works best with at most two levels | Yes, and it changes the build (see below) |

Webby Awards: the 2025 Financial Services & Banking category ([winners page](https://winners.webbyawards.com/winners/websites-and-mobile-sites/general-desktop-mobile-sites/financial-services-banking)) shows a People's Voice winner, Lighthouse Credit Union; it was not reviewed further. Our World in Data's Lovie Award (row 9) comes from the same academy (IADAS) as the Webbys.

Not found: The FWA (thefwa.com) and CSS Design Awards (cssdesignawards.com) pages did not list their winners to an
automated reader, so no example is cited from them. Linear's site is a well-known style reference for the ⌘K menu,
but no award for it was found, so none is claimed.

## What the examples say about value47

- **The famous winners are not the model.** Sites of the Year 2024 and 2025 are 3D brand experiences. value47 is the
  opposite job: read one state quickly and trust it. The award-winning ideas that transfer are the quiet ones
  (stripe.dev's keyboard, GOV.UK's summary list, Our World in Data's takeaway first, Tufte's word-sized data).
- **Depth is already at the limit.** NN/g warns that more than two levels of disclosure lose people; value47 has
  four (Assets, asset, Technical, term). So the answer to "show less text" is not more levels but **shortcuts across
  levels**: a jump-anywhere palette, and the state of each sheet shown one or two levels up.

## Ideas chosen

| Idea | Why (sources) | Verdict |
|---|---|---|
| **Command palette** (⌘K / Ctrl K, also `/`): type "eth long" and jump; a native `<dialog>` with plain links; opens instantly | stripe.dev (4), Vercel / cmdk (11), NN/g depth limit (12) | **Build.** Hidden without JavaScript; the breadcrumb and links still work. `/` overrides Firefox quick find on this site only |
| **Keyboard shortcuts:** ← → switch siblings (BTC ⇄ ETH, Short ⇄ Long), Esc goes up one level | stripe.dev (4), Rauno (11) | **Build.** Only when focus is not in a field and no modifier is pressed. Backspace-to-go-up rejected: browsers removed it on purpose |
| **State chips:** an optional `state` per fact sheet (bullish, bearish, neutral) shown as a small chip with an arrow and a word, on the asset list, the asset page and the sheet | Our World in Data takeaway (9), Tufte's dense small signals (10), NN/g depth (12) | **Build.** Optional field; while absent, nothing is shown. Never colour alone (WCAG 1.4.1) |
| **Fact hints:** an optional third item per fact, shown behind an info tip | GOV.UK summary list (8), owner's "detail on hover" | **Build.** Optional; the table stays a clean list of label and value |
| **Breadcrumb current page as text, not a link** | NN/g breadcrumbs (12) | **Build.** WAI-ARIA's example links it; NN/g's research says do not. We follow NN/g and keep `aria-current="page"` on the text |

## Ideas rejected or deferred

| Idea | Why not (sources) |
|---|---|
| WebGL, scroll-jacking, custom cursors | Sites of the Year 2024 / 2025 (1–3): wrong job, slow on phones, bad with reduced motion |
| Hover previews of the next page | Nothing on touch screens; the info tips already cover hover (NN/g: one clear way to the detail) |
| Sparklines | Deferred until a price or score series exists in the content (Tufte, 10). Inventing data is out of scope |
| An opening animation for the palette | Rauno (11): frequent actions must feel instant |
| Fixed sizes with one breakpoint | Replaced by fluid type (clamp), 44 px touch targets and stacked facts under 420 px; checked from 320 to 1440 px |
| Web fonts | Privacy and speed; system fonts already give a good serif and sans |
