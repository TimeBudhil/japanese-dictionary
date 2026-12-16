# 06: Tool popover, tool icons and options popover

**What to build:** A shared ToolPopover (D190) is owned by the layout, which holds which popover is open (none, drawing, radicals or options). Three Phosphor Light tool icons (D192), as `.btn-icon` buttons, sit at the right end of the search input on home and in the top bar (D184). The options popover holds the type selector and the Auto | Japanese | English toggle, and the `<details>` is gone (D181). The popover overlays the page under the input with the popover surface, spans the width under the input below 760 px, and closes on an outside pointerdown (except inside the search form) or Esc, with focus returning to its icon. The About page credits Phosphor with its MIT licence. VISUAL-IDENTITY's "no shadows" principle gets the popover exception and the shadow is added as a token.

**Blocked by:** 01

**Covers:** R38.1 [the three tool icons and the options popover], R38.2, R38.4, R38.6, R41.4, N4.2

**Status:** `🔵` built, not verified (branch `phase/18-front-end-refinement`)

- [x] Home shows the three tool icons, and so does the top bar on every other page (so R37.1 can flip to `✅` when the phase closes).
- [x] R38.2's criterion holds: opening one popover closes another, a click on page text closes it, the icon again closes it, a click in the search input keeps it open, and Esc returns focus to the icon.
- [x] R38.4's criterion holds: Names in the options popover then Enter sends `types=names`, and the search form has no `<details>`.
- [x] R38.6's criterion holds: the About page links Phosphor's MIT licence and no icon request goes out.
- [x] R41.4's criterion holds, including no animation under reduced motion, and VISUAL-IDENTITY lists the popover shadow token and the exception to "no shadows".
- [ ] N4.2: the user checks at 360 px that there is no horizontal scroll and the popover spans the width under the input (manual, D189).

_Unverified:_ N4.2 (360 px, popover spans the width under the input) is the user's manual check (D189); jsdom has no layout. The existing e2e 360 px no-horizontal-scroll spec passes with the icons in place, but that does not cover the popover.
