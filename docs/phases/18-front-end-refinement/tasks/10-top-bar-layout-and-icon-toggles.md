# 10: Top bar layout and icon toggles

**Stale:** R43.2 changed, see HISTORY entry "2026-12-16: Amended R37.7, R43.2, R25.1 (R37.7, R43.2, R25.1)". Reconcile this doc with it, then delete this line.

**What to build:** At 960 px and wider, the inner-page top bar is the seal on the left, the search with its tool icons centred at a capped width (560 px, a token), and History, Lists, About and the two toggles on the right on one row (D194). Dark and Palette become Phosphor icon toggle buttons with `aria-pressed` and accessible names from `strings.ts` (D195); the implementer picks the glyphs. Theme and palette storage stay as they are. A 960 px breakpoint token is added, mirroring the CSS value. VISUAL-IDENTITY's top bar line is rewritten for this layout.

**Blocked by:** 06, 07

**Covers:** R43.1, R43.2, R37.3

**Status:** `✅` verified (branch `phase/18-front-end-refinement`)

- [x] R43.1's criterion holds: at 1280 px the search's centre is within 8 px of the viewport's centre, and the links and toggles sit right of it on one row (manual, D189).
- [x] R43.2's criterion holds: Dark flips `aria-pressed` and the theme and survives a reload; Palette recolours to Burgundy.
- [x] Each icon toggle has an accessible name from `strings.ts`.
- [x] R37.3's criterion holds: each link opens its page, each toggle switches, and the seal opens home.
- [x] The 560 px cap and the 960 px breakpoint are tokens, and the lint passes.
- [x] VISUAL-IDENTITY's top bar line describes the new layout.
