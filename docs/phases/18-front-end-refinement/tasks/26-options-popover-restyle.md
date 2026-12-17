# 26: Options popover restyle

**What to build:** Restyle the options popover to match the results filter chips (R38.8, D214) and replace the browser's focus box on text inputs (R41.7). In `SearchFilters.tsx` (keep its props and behaviour; tasks 06 and 23's tests must still pass) the types become `.btn` toggle buttons with `aria-pressed`, using one chip-style class shared with the results chips so they don't drift. The input language becomes a three-way segmented control (Auto | Japanese | English) with proper ARIA, either a radiogroup of buttons with `aria-checked` or visually hidden radios with styled labels. The groups get quiet labels and no fieldset box. In `inputs.css`, a focused text input shows an accent bottom rule of `--rule-strong` width and no browser outline box, with the focus indicator still visible (N4.1).

**Blocked by:** None (can start immediately)

**Covers:** R38.8, R41.7

**Status:** `🟡` in progress (branch `phase/18-front-end-refinement-t26`)

- [x] A headless browser check on home and on a results page finds no visible native checkbox, radio or fieldset border in the options popover.
- [x] The type buttons carry the shared chip class and look like the filter chips (same border, radius and padding; active ones accent-marked); picking English marks it and, on a results page, reruns the search (R38.4).
- [x] Keyboard only: Tab reaches each type button and the language control, and Space or Enter toggles or picks; tasks 06 and 23's tests still pass.
- [x] axe reports no violations with the popover open, on home and on a results page.
- [x] A headless browser check finds a focused New list name input on /lists with no outline box and a 2 px accent bottom rule, and the lint passes (tokens only).
