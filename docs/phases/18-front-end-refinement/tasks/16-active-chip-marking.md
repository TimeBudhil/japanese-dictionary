# 16: Active filter chip marking

**What to build:** An active results filter chip is visibly marked: accent border and text, or an accent fill, distinct from an inactive chip and from hover, in both themes (R44.3).

**Blocked by:** None (can start immediately)

**Covers:** R44.3

**Status:** `✅` verified (branch `phase/18-front-end-refinement`)

- [x] R44.3's criterion holds: with Kanji on, its chip's computed border colour equals `--accent` and differs from the inactive chips.
- [x] The marking holds in dark mode and in a second palette.
- [x] Chip behaviour (R44.1) and axe still pass.

_Verified: dark mode by a headless run (active chip border = `--accent`); a second palette by the user on screen, 2026-12-16._
