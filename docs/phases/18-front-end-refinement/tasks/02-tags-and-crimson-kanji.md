# 02: Tags, POS labels and crimson kanji

**What to build:** Tags (common, JLPT) and part-of-speech labels render in `--tag`, and kanji characters render in `--accent` in the results' kanji side column, on the kanji page and in the kanji lists on word and name pages, in both palette presets (D182).

**Blocked by:** None (can start immediately)

**Covers:** R41.3, R41.5

**Status:** `🔵` built, not verified (branch `phase/18-front-end-refinement`)

- [ ] R41.3's criterion holds: 食べる's result row shows its common tag and POS labels in `--tag`.
- [ ] R41.5's criterion holds for the results' kanji side column in the Crimson preset and in the Burgundy preset.
- [ ] R41.5's criterion holds for the kanji page's character and for the kanji lists on a word page and a name page.
- [ ] The kanji stroke-order drawing still animates and stops under reduced motion (D186).
