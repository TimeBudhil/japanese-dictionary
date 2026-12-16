# 01: Button styles and prototype paper

**Stale:** D182, R41.2 changed, see HISTORY entry "2026-12-16: Amended D182, R41.2 (D182, R41.2)". Reconcile this doc with it, then delete this line.

**What to build:** Every button in the Front-end stops using the browser's default look. One base button reset plus three classes, `.btn` (bordered action buttons), `.btn-text` (link-like text buttons) and `.btn-icon` (quiet tool icons), are applied to every existing button on every page (D193). Paper goes back to `#fffafa` and every colour in the token file equals VISUAL-IDENTITY in both themes (D182).

**Blocked by:** None (can start immediately)

**Covers:** R41.1, R41.2

**Status:** `✅` verified (branch `phase/18-front-end-refinement`)

- [x] A component test over every page finds every `<button>` carrying one of `.btn`, `.btn-text` or `.btn-icon`.
- [x] R41.1's criterion holds: hovering a `.btn` turns its border and text accent.
- [x] `.btn-text` buttons look like links and `.btn-icon` buttons are quiet until hover or open.
- [x] A tokens test passes: R41.2's criterion holds in the light and the dark theme, with paper `#fffafa`.
- [x] Both palette presets still apply (D167).
