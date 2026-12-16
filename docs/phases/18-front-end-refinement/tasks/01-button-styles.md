# 01: Button styles and prototype paper

**What to build:** Every button in the Front-end stops using the browser's default look. One base button reset plus three classes, `.btn` (bordered action buttons), `.btn-text` (link-like text buttons) and `.btn-icon` (quiet tool icons), are applied to every existing button on every page (D193). Paper goes back to `#fffafa` and every colour in the token file equals VISUAL-IDENTITY in both themes (D182).

**Blocked by:** None (can start immediately)

**Covers:** R41.1, R41.2

**Status:** `🟡` in progress (branch `phase/18-front-end-refinement-t01`)

- [ ] A component test over every page finds every `<button>` carrying one of `.btn`, `.btn-text` or `.btn-icon`.
- [ ] R41.1's criterion holds: hovering a `.btn` turns its border and text accent.
- [ ] `.btn-text` buttons look like links and `.btn-icon` buttons are quiet until hover or open.
- [ ] A tokens test passes: R41.2's criterion holds in the light and the dark theme, with paper `#fffafa`.
- [ ] Both palette presets still apply (D167).
