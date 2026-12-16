# 04: Token file, themes and lint

**What to build:** One token file holds colour, type, spacing and motion values for light and dark and for the Crimson and Burgundy presets (D167). A script in the HTML shell applies the saved theme and palette before first paint, and a minimal Dark and Palette toggle component is included (D179). A lint rule keeps those values out of components. This is a web prefactor.

**Blocked by:** None (can start immediately)

**Covers:** R37.6, R37.7, N4.6, [R37.8: motion tokens and reduced-motion off switch]

**Status:** `🟡` in progress (branch `phase/10-front-end-history-about-lists-import-export-t04`)

- [ ] N4.6's criterion holds: a lint rule fails on a hex colour, font family or duration outside the token file, and runs with the N4.5 strings rule in one lint run.
- [ ] R37.6's criterion holds: a system set to dark opens dark, and picking light survives a reload.
- [ ] R37.7's criterion holds: picking Burgundy recolours the seal, links and tags, and survives a reload.
- [ ] There is no flash of the wrong theme on first paint (the pre-paint script applies the saved choice).
- [ ] With prefers-reduced-motion on, the motion tokens resolve to no animation.
- [ ] axe passes on the pages restyled so far.
