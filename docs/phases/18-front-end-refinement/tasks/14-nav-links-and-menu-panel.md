# 14: Nav links and menu panel fix

**What to build:** History, Lists and About become `.btn-text` links in `--ink` with no underline at any time; on hover the colour moves to `--accent` over `--dur-popover`, and the current page is `--accent` with `aria-current="page"` (D204). In `Layout.css` the old accent colour, hover underline and current-page border-bottom go, in the bar and in the menu panel. The menu panel's five items stack vertically and stay inside the viewport at 800 px and 360 px (R43.3). VISUAL-IDENTITY's top bar line describes ink nav links.

**Blocked by:** None (can start immediately)

**Covers:** R43.5, R43.3 [panel defect]

**Status:** `🔵` built, not verified (branch `phase/18-front-end-refinement`)

- [x] R43.5's criterion holds: no nav link has a text-decoration or border-bottom on hover or as the current page.
- [ ] Hovering History changes its computed colour to the accent; on /lists the Lists link has `aria-current="page"` and the accent colour.
- [x] At 800 px and 360 px the menu panel's five items are stacked and its edges are inside the viewport (manual, D189).
- [x] The links in the menu panel follow the same rules, and axe reports no violations with the menu open.
- [x] VISUAL-IDENTITY's top bar line is updated, and the lint passes.

_Unverified:_ Hovering History changes its computed colour to the accent: the hover rule is asserted in the CSS test and the current-page accent was read in a headless browser, but no browser hover was run.
