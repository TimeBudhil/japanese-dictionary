# 11: Menu icon below 960 px

**What to build:** Below 960 px, History, Lists, About and the two icon toggles collapse into a menu icon (D196, D197). The menu panel holds the same icon toggles as the wide bar, and behaves like a tool popover (D198): the layout's one-open state gains the menu, so opening it closes any tool popover and the reverse; it has `aria-expanded`, focus moves inside, and Esc, an outside click or choosing a link closes it with focus back on the icon. At 360 px the bar is one row: the seal, a full-width search with its tool icons, and the menu icon. The implementer picks the menu glyph.

**Blocked by:** 10

**Covers:** R43.3, R43.4, N4.2 [top bar at 360 px]

**Status:** `🟡` in progress (branch `phase/18-front-end-refinement-t11`)

- [x] R43.3's criterion holds: at 800 px the links are hidden and the menu opens with all five.
- [x] Esc returns focus to the menu icon, and so do an outside click and choosing a link.
- [x] Opening the menu while the radical picker is open closes the picker, and the reverse.
- [x] The menu icon has `aria-expanded`, and axe reports no violations with the menu open (N4.1).
- [x] R43.4's criterion holds: at 360 px the bar is one row and the page has no horizontal scroll (manual, D189).
