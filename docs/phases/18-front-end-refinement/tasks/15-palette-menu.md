# 15: Palette menu with six Wada combinations

**What to build:** The Palette icon button gets `aria-expanded` and opens the palette menu, a tool popover in the layout's one-open state (one open at a time, Esc, outside click, focus back on the icon), listing six swatch buttons with the current one `aria-pressed` (D205). Combinations: Crimson (default) plus Diamine Green, Rosolanc Purple, Antwarp Blue, Ochre Red and Carmine Red, each an accent and tag pair from R37.7, kept as one `[data-palette]` block per id in `tokens.css`, and the same in both themes except Carmine Red's dark accent `#b8343f` (D208). In dark mode only, tags render their text in `--ink` with the tag colour as the border. `index.html`'s inline script and the saved value accept the six ids and fall back to Crimson (an old `burgundy` too). Names come from `strings.ts`. The About page credits the Wada colour data (mattdesl/dictionary-of-colour-combinations, MIT) and Sanzo Wada's book. N4.1 carries the recorded dark accent exception (3:1). VISUAL-IDENTITY's colour line is rewritten.

**Blocked by:** 14

**Covers:** R37.7, R43.2, R25.1, N4.1 [dark accent exception, D208]

**Status:** `🟡` in progress (branch `phase/18-front-end-refinement-t15`)

- [x] R43.2's criterion holds: Palette has `aria-expanded`, opens six swatches, the current one `aria-pressed`, and Esc or an outside click closes it; opening another popover closes it.
- [x] R37.7's criterion holds: picking Antwarp Blue / Red Violet recolours the seal, links and kanji to #007190 and tags to #59256a, and survives a reload; an old `burgundy` value gives Crimson.
- [x] Contrast test: every accent and tag is at least 4.5:1 on `#fffcfb`; in dark mode tag text is `--ink` (at least 4.5:1) and every accent, with Carmine Red at `#b8343f`, is at least 3:1 on `#1b1617`.
- [x] In dark mode a tag shows its text in `--ink` with the palette tag colour as its border.
- [x] R25.1's criterion holds: the About page credits the Wada data and Sanzo Wada's book.
- [x] Axe reports no violations with the palette menu open; VISUAL-IDENTITY's colour line is updated.
