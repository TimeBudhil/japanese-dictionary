# 16: Active filter chip marking

**What to build:** An active results filter chip is visibly marked: accent border and text, or an accent fill, distinct from an inactive chip and from hover, in both themes (R44.3).

**Blocked by:** None (can start immediately)

**Covers:** R44.3

**Status:** `🔵` built, not verified (branch `phase/18-front-end-refinement`)

- [x] R44.3's criterion holds: with Kanji on, its chip's computed border colour equals `--accent` and differs from the inactive chips.
- [ ] The marking holds in dark mode and in a second palette.
- [x] Chip behaviour (R44.1) and axe still pass.

_Unverified:_ "The marking holds in dark mode and in a second palette": dark mode ran and passed (headless: active chip border rgb(200, 32, 60) = `--accent`, inactive rgb(58, 47, 48)), but no second palette was run in a browser (one headless run allowed); the rule uses only `var(--accent)`, covered by a CSS test, but not checked under a palette preset.
