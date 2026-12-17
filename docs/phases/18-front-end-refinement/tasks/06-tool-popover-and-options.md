# 06: Tool popover, tool icons and options popover

**What to build:** A shared ToolPopover (D190) is owned by the layout, which holds which popover is open (none, drawing, radicals or options). Three Phosphor Light tool icons (D192), as `.btn-icon` buttons, sit at the right end of the search input on home and in the top bar (D184). The options popover holds the type selector and the Auto | Japanese | English toggle, and the `<details>` is gone (D181). The popover overlays the page under the input with the popover surface, spans the width under the input below 760 px, and closes on an outside pointerdown (except inside the search form) or Esc, with focus returning to its icon. The About page credits Phosphor with its MIT licence. VISUAL-IDENTITY's "no shadows" principle gets the popover exception and the shadow is added as a token.

**Blocked by:** 01

**Covers:** R38.1 [the three tool icons and the options popover], R38.2, R38.4, R38.6, R41.4, N4.2

**Status:** `✅` verified (branch `phase/18-front-end-refinement`)

- [x] Home shows the three tool icons, and so does the top bar on every other page (so R37.1 can flip to `✅` when the phase closes).
- [x] R38.2's criterion holds: opening one popover closes another, a click on page text closes it, the icon again closes it, a click in the search input keeps it open, and Esc returns focus to the icon.
- [x] R38.4's criterion holds: Names in the options popover then Enter sends `types=names`, and the search form has no `<details>`.
- [x] R38.6's criterion holds: the About page links Phosphor's MIT licence and no icon request goes out.
- [x] R41.4's criterion holds, including no animation under reduced motion, and VISUAL-IDENTITY lists the popover shadow token and the exception to "no shadows".
- [x] N4.2: the user checks at 360 px that there is no horizontal scroll and the popover spans the width under the input (manual, D189).

_Verified by the user on screen at 360 px, 2026-12-16 (D189)._ The e2e 360 px spec (`e2e/quality.spec.ts`) now opens each of the three popovers on home and on the search-results top bar at 360x740 and asserts no horizontal page scroll, the popover's edges inside the viewport, below the input, at least 340 px wide, and nothing clipped inside it. Before the fix the popover took the form's width (about 270-310 px) and clipped the 300 px drawing canvas; at 360 px it now anchors to the header (Layout.css, ToolPopover.css). Screenshot: `/private/tmp/claude-501/-Users-budhilscomputer-repos-japanese-dictionary/d109716e-35f7-4546-823d-b80ffda9ae65/scratchpad/after/search-Draw.png`.

_Note (2026-12-16): R38.4 was amended (D212): on a results page the options popover now applies at once. Task 23 builds that; this task stays as built._
