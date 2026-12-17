# japanese-dictionary: Visual identity

_Last updated: 2026-12-16_

## Principles

- Calm when idle, dense when working: home is one centred search on an empty page; results are dictionary-dense; a word page reads like a page of a book.
- One search input for the whole app; it moves between home and the top bar and is never remounted.
- Hierarchy through size, weight and space only: no cards or boxes, and no shadows except the one on tool popovers (`--shadow-popover`); hairline rules separate rows.
- One accent colour, the user's chosen palette (Crimson by default, R37.7), used for the seal, tags, links and kanji; everything else is ink on paper.
- Motion moves only `transform` and `opacity`, and is off under `prefers-reduced-motion`; Enter that confirms an IME composition never searches.

## Tokens

- **Colour:** accent `#c8203c`, tag `#a3182f`, paper `#fffcfb`, ink `#3a2a2a`, quiet `#7a6d6d`, rule `#ecdede`, popover `#ffffff`; dark: paper `#1b1617`, ink `#e6dcdc`, quiet `#9a8d8d`, rule `#3a2f30`, popover `#151011` (D216, darker than the page so every dark accent is 3:1 on it); six accent and tag pairs from Sanzo Wada's A Dictionary of Color Combinations, picked from the Palette menu, the same in both themes: Crimson `#c8203c` / `#a3182f` (default), Diamine Green `#1a7444` / `#1c4286`, Rosolanc Purple `#b73f74` / `#005b8d`, Antwarp Blue `#007190` / `#59256a`, Ochre Red `#ab544d` / `#1c4286`, Carmine Red `#a62c37` / `#4f4086` (dark-mode accent `#b8343f`, D208); in dark mode tags show their text in `--ink` with the tag colour as the border (part-of-speech labels show `--ink` text only); light quiet `#7a6d6d` is D215; values are tuned after implementation to pass N4.1 (D167)
- **Type:** "Hiragino Mincho ProN", "Noto Serif JP", "Yu Mincho", Georgia, serif for Japanese and English; sizes home search `40px`, bar search `18px`, word headword `64px`, kanji `150px`, result headword `28px`, side kanji `40px`, sense `16px`, reading sense `18px`, sentence `17px`, links `14px`, quiet `13.5px`, part of speech and section label `12.5px`, tag `11.5px`; ruby `16px` on headwords; weights 400, 500 (labels), 600 (tags); section labels uppercase, letter-spacing `.18em`
- **Spacing:** base `4px`; scale 6, 8, 12, 16, 24, 32px; radius `2px` tags, `3px` seal in the bar, `4px` seal on home
- **Shadow:** the only one, on tool popovers: `--shadow-popover` `0 4px 16px rgba(58,42,42,.14)`; popover radius `4px` (`--radius-popover`)
- **Motion:** easing `cubic-bezier(.2,.8,.2,1)`; search glide `420ms` (FLIP, translate + scale); screen cross-fade out `220ms`, in `300ms`; result rows `240ms`, staggered `25ms`, first 8 only; popover `200ms`; dark mode `350ms`; first load fade `600ms`

## Layout

- Seal: crimson square with 辞 in paper colour; `44px`, centred above the search on home; `28px`, top-left of the `56px` top bar elsewhere; it goes home.
- Top bar: at `960px` and wider, three parts on one `56px` row: the seal on the left, the search with its tool icons centred in the bar at up to `560px` (`--bar-search-max`), and History, Lists, About and the Dark and Palette icon toggles (`aria-pressed`) on the right. The links are `.btn-text` in ink, never underlined; they turn accent on hover (over `--dur-popover`) and for the current page. The `960px` breakpoint is `--breakpoint-bar`.
- Home: search `min(640px, 86vw)` wide at `27vh`, word of the day in small type below, centred in a `520px` column.
- Results: `1040px` max; main column of entry rows (`200px` headword column, then numbered senses with part-of-speech labels above each) and a `280px` kanji side column.
- Word page: `680px` reading column; breadcrumb back to results; headword with furigana, tag and other forms, numbered senses, kanji, sentences as indented lines with a rule on the left.
- Kanji page: `220px` character column beside a label/value table (meanings, on, kun, strokes, grade), words using it below.
- Below `760px`: every two-column shape stacks into one column; home search drops to `28px`.

## How it was picked

- `japanese-dictionary-webapp/prototypes/visual-identity/` (gitignored), variant `focus` ("Focus (ink seal + serif)"), picked in two rounds over Liquid glass, Jisho-style, Minimalist, Maximalist, Ink and Ledger; recorded as D164 (HISTORY 2026-12-16).
