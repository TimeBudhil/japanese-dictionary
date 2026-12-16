# 02: Tags, POS labels and crimson kanji

**What to build:** Tags (the common tag) and part-of-speech labels render in `--tag`, and kanji characters render in `--accent` in the results' kanji side column, on the kanji page and in the kanji lists on word and name pages, in both palette presets (D182).

**Blocked by:** None (can start immediately)

**Covers:** R41.3, R41.5

**Status:** `🔵` built, not verified (branch `phase/18-front-end-refinement`)

- [x] R41.3's criterion holds: 食べる's result row shows its common tag and POS labels in `--tag`.
- [x] R41.5's criterion holds for the results' kanji side column in the Crimson preset and in the Burgundy preset.
- [x] R41.5's criterion holds for the kanji page's character and for the kanji lists on a word page and a name page.
- [x] The kanji stroke-order drawing still animates and stops under reduced motion (D186).

_Verified by the user on screen, 2026-12-16._ 食べる's row shows the common tag, and the crimson kanji (results side column, kanji page character, kanji lists on word and name pages) and the stroke-order animation look right. jsdom reads `var(--…)` rather than real colours, so the tests check the token names, not the pixels.
