# Phase 18: Front-end refinement

_Written 2026-12-16 · closes R38–R42 · checks N4.1, N4.2, N4.6 · decisions D84, D115, D162, D167, D170, D180, D181, D182, D183, D184, D185, D186, D187, D188, D189, D190, D191, D192, D193 · blocked by: 10 · status `🟡`_

**Stale:** R41.3 changed, see HISTORY entry "2026-12-16: Amended R41.3 (R41.3)". Reconcile this doc with it, then delete this line.

**Stale:** D182, R41.2 changed, see HISTORY entry "2026-12-16: Amended D182, R41.2 (D182, R41.2)". Reconcile this doc with it, then delete this line.

## Problem Statement

Buttons render in the browser's default look. The options, the radical picker and the drawing pad open inside a `<details>` in the search form or inline below the header, in normal flow, so they push into and overlap page text. The radical picker shows only the first 20 matches because the client sends no size, and it can't narrow by stroke count or grey out radicals that can't combine. Colours have drifted from the picked focus prototype: paper changed to a neutral grey, `--tag` is unused, popovers are unstyled and kanji are not all crimson. Phase 10 also left open issues: gaps in the token lint and an inline border in DrawingPad, bare type strings in the list entries code, duplicated VocabRow and NameRow markup, and a fixed sleep in the drawing pad test.

## Solution

Three tool icons at the right of the search input, on home and in the top bar, open tool popovers anchored under the input that overlay the page without moving it. The radical picker gets paging, stroke-count groups and grey-out of unavailable radicals, backed by a new `selected` parameter on `GET /api/v1/radicals`. Buttons, colours, tags and popover surfaces follow the focus prototype recorded in VISUAL-IDENTITY. Phase 10's leftovers are fixed.

## User Stories

1. As a learner, I want to open the drawing pad, the radical picker and the options popover from tool icons in the top bar, so that the tools are one click away on every page (R38.1).
2. As a learner, I want the same three tool icons on home beside the large search, so that I can reach the tools without leaving home (R38.1, R37.1, D184).
3. As a learner, I want the page beneath a popover to stay where it is, so that nothing jumps or overlaps when I open a tool (R38.1).
4. As a learner on a phone, I want the popover to span the width under the input below 760 px, so that it is fully on screen (R38.1).
5. As a learner, I want opening one tool popover to close the other, so that only one is open at a time (R38.2).
6. As a learner, I want a click outside the popover to close it, so that I can dismiss it without hunting for a button (R38.2).
7. As a learner, I want a click in the search input to keep the popover open, so that I can type while a tool is open (D190).
8. As a learner, I want Esc to close the popover and return focus to its tool icon, so that I keep my place (R38.2).
9. As a learner, I want clicking the tool icon again to close its popover (R38.2).
10. As a learner, I want to pick 休 and then 体 and find 休体 in the input with the popover still open and no search run until I press Enter, so that I can build a word from several kanji (R38.3).
11. As a learner, I want the drawing pad to clear after I pick a candidate, so that I can draw the next kanji (R38.3).
12. As a learner using an IME, I want the Enter that confirms a composition to never search, so that I don't lose my input (R37.8).
13. As a learner, I want the options popover to hold the type selector and the Auto | Japanese | English toggle, so that the search form has no `<details>` and `#tags` still work (R38.4, D181).
14. As a keyboard user, I want to Tab to the tool icons, find `aria-expanded` on each, and have focus move into the popover I open, so that every tool works without a mouse (R38.5, N4.1).
15. As a keyboard user, I want the radical picker fully operable by keyboard, so that it stays the keyboard path to kanji (R38.5, D115).
16. As a user of assistive tech, I want axe to report no violations with each popover open (N4.1).
17. As a learner, I want the tool icons to be inline Phosphor SVGs with no network fetch, and the About page to credit Phosphor with its MIT licence (R38.6).
18. As a learner, I want an error state inside the radical picker when the radicals list fails to load, so that I see a message rather than a blank popover (R39.3).
19. As a learner, I want matches loaded 100 at a time with a More button, so that I can see every kanji for my radicals (R39.1).
20. As a learner, I want More gone on the last page and the first page shown again when my selection changes, so that paging never goes stale (R39.1).
21. As a learner, I want no matches area when nothing is selected and a "no matches" message when the selection matches nothing, so that the picker explains itself (R39.1).
22. As a learner, I want matches grouped under stroke-count headings, so that I can scan by complexity (R39.2).
23. As a learner, I want a click on a heading to show only that stroke count through `strokes=` and a second click to clear it, so that I can narrow a long list (R39.2).
24. As a learner, I want changing the selection to clear the stroke filter, so that I never see an empty filtered list by accident (R39.2).
25. As a learner, I want radicals that can't combine with my selection greyed and disabled after each selection change, so that I can't pick a dead end (R39.3, D191).
26. As a learner, I want selected radicals to stay enabled so that I can deselect them, and clearing the selection to enable every radical (R39.3).
27. As a learner, I want the picker to keep working with nothing greyed when the grey-out request fails, so that a failed request never blocks me (R39.3).
28. As a client of the API, I want `selected` to mark each radical's `available` flag, so that the front-end can grey out radicals (R40.1, D191).
29. As a client of the API, I want `available` to equal `kanjiCount > 0` when there is no `selected`, so that the default view is unchanged (R40.1, D191).
30. As a client of the API, I want an unknown `selected` radical to return a 400 ProblemDetail (R40.2).
31. As a client of the API, I want bare rows and retired kanji to never count towards availability (R40.1, D84).
32. As a learner, I want every button styled, with action buttons bordered and accented on hover, text buttons link-like, and tool icons quiet with an accent on hover or when open (R41.1, D193).
33. As a learner, I want paper `#fffafa` and every colour token equal to VISUAL-IDENTITY in both themes, and both palette presets to still apply (R41.2, D182, D167).
34. As a learner, I want tags and part-of-speech labels in `--tag` (R41.3).
35. As a learner, I want popovers with the popover surface, a rule border, a 4 px radius, a shadow and 200 ms motion, and none under reduced motion (R41.4).
36. As a learner, I want kanji in crimson in the results side column, on the kanji page, and in the kanji lists on word and name pages, in both presets (R41.5).
37. As a learner, I want the kanji stroke-order drawing to still animate, and to stop under reduced motion (R37.8, D186).
38. As a developer, I want `npm run lint` to fail on an inline style value or a value inside `@media`, and DrawingPad to have no inline border, so that tokens stay in the token file (R42.1, N4.6).
39. As a developer, I want adding an entry type to need one table entry, so that no switch on type strings is left (R42.2).
40. As a developer, I want one row component shared by vocabulary and name rows (R42.2).
41. As a developer, I want the drawing pad test to prove no search ran without a fixed sleep, so that it is not flaky (R42.3).

## Implementation Decisions

- **Tool popovers (D180, D190):** One shared `ToolPopover` component. The layout owns which popover is open (none, drawing, radicals or options). An outside `pointerdown` listener closes it and ignores clicks inside the search form. Esc closes it and returns focus to its tool icon. It is positioned under the search form and overlays the page. Below 760 px it spans the width under the input; the breakpoint mirrors the token.
- **Tool icons (D184, D187, D192):** Three `.btn-icon` buttons at the right end of the input, on home and in the top bar. Accessible names and labels come from the strings file (N4.5). Icons are Phosphor Light inline SVG coloured by `currentColor`. The About page adds Phosphor with its MIT licence (R38.6, R25.1). Home now shows the tool icons, so R37.1 is met and flips to `✅` with this phase (R37.1 sits in archived phase 10).
- **Picking (D185):** A pick appends to the input and the popover stays open. The drawing pad erases after a pick. Search runs only on Enter (R20.1, R37.8).
- **Options popover (D181):** The existing type selector and language toggle move in with unchanged behaviour. The `<details>` is removed, and so is the home-page hiding of the options.
- **Radical picker matches (D183, D84):** Requests send `size=100`. More loads the next page and appends. Matches are grouped by the summary's stroke count (results are already ordered by strokes, D84). Headings are `.btn-text` buttons that set `strokes=` (R2.3) and reset paging. A selection change clears the stroke filter and paging.
- **Grey-out (D183, D191):** After each selection change the picker fetches the radicals with `selected=` and disables radicals marked unavailable. On failure nothing is greyed.
- **Backend R40 (D191, D84, D37):** In the `kanji` module, `KanjiApi` gains a selected-aware radical groups method. `RadicalController` takes an optional repeated `selected`. A radical is available when an active, non-bare kanji contains all the selected radicals plus that radical. An unknown radical raises a module exception rendered as a 400 ProblemDetail (D29). The response record gains `available`.
- **Buttons (D193):** One base reset rule and the three classes `.btn`, `.btn-text` and `.btn-icon` live with the shared styles. Every existing button gets one class. There is no Button component.
- **Colours and surfaces (D182, D167):** VISUAL-IDENTITY is the source of tokens and layout. Paper goes back to `#fffafa`. `--tag` is used on tags and part-of-speech labels. The popover surface uses `--popover`, a rule border, a 4 px radius, the prototype's shadow and `--dur-popover` motion. The shadow is the one exception to "no shadows"; this phase also updates VISUAL-IDENTITY's principle line and adds the shadow token. Every value stays in the token file (N4.6).
- **Stroke order (D186):** KanjiPage's dashoffset drawing stays as is. R37.8's wording now allows it.
- **Leftovers (D188):** The lint covers inline `style` values in `.tsx` and lines inside `@media`. DrawingPad's border moves to CSS, and only `touchAction` stays inline. One per-type table in the list entries code holds route, fetch and key. One row component is shared by vocabulary and name rows. The drawing pad test asserts no search request through the mocked API, with no sleep.

## Testing Decisions

- **Seam:** (D189) App-level component tests with Vitest + RTL + MSW (D162, D170) and axe; `@WebMvcTest` on `RadicalController` plus `KanjiModuleIT` on seed data; the lint test. No Playwright. A good test drives the app as a learner would and asserts what shows and which requests go out. jsdom can't measure layout, so R38.1's "page doesn't move" at 1280 and 360 px and N4.2 are the user's manual check.
- **Fixtures:** Existing MSW handlers and fixtures extended with radicals carrying `available`, a radical page of 100+ matches and a second page; seed data's 化, 木, 休 and 体; fake-indexeddb as before.
- **Checks:**
  - R38.1: component test that icons show in the bar and on home and the popover renders in its overlay container; manual check of layout at 1280 and 360 px.
  - R38.2: opening one closes another, outside click, icon again, Esc with focus return, and a click in the input keeps it open (D190).
  - R38.3: picking 休 then 体 leaves 休体, popover open, no `/api/v1/search` request, drawing pad cleared.
  - R38.4: Names in the options popover then Enter sends `types=names`; no `<details>` in the form.
  - R38.5 and N4.1: keyboard path through the radical picker; axe with each popover open.
  - R38.6: the About page credits Phosphor with an MIT link; no icon request goes out.
  - R39.1: 100 matches and More, the next 100 appended, More gone on the last page, paging reset on selection change.
  - R39.2: 化 + 木 shows 休 under 6 and 体 under 7; clicking 7 sends `strokes=7`, a second click clears it; a selection change clears it.
  - R39.3: greyed and disabled radicals after 化; selected radicals enabled; clearing enables all; a failed grey-out request greys nothing.
  - R40.1: `@WebMvcTest` plus `KanjiModuleIT`: with 化 selected, 木 is available; with no selection, `available` equals `kanjiCount > 0`; bare rows and retired kanji don't count.
  - R40.2: `selected=x` returns a 400 ProblemDetail.
  - R41.1: a test over every page finds every button with `.btn`, `.btn-text` or `.btn-icon`.
  - R41.2: a tokens test like the existing theme test, for both themes.
  - R41.3, R41.4 and R41.5: class and variable checks in component tests, with both palette presets for R41.5.
  - R42.1 and N4.6: lint test cases for an inline style and a value inside `@media`; DrawingPad has no inline border.
  - R42.2: the existing list and results tests stay green; a test that the type table covers every entry type.
  - R42.3: no sleep in the test; 50 runs in a row green.
  - N4.2: manual check at 360 px shows no horizontal scroll.
  - R37.1: home shows the tool icons.
- **Acceptance for the phase:** On home and in the top bar, at 1280 px and 360 px, each tool popover overlays the page without moving it; picking 化 + 木 shows 休 under 6 and 体 under 7 with non-combining radicals greyed; no page shows a browser-default button; and the token lint fails on an inline style. The layout part is checked by hand (D189).
- **Prior art:** `RadicalPicker.test`, `DrawingPad.test`, `SearchFilters.test`, `topBar.test`, `theme.test` and `lint.test`; `KanjiModuleIT` and the kanji controller tests; axe usage from phase 10's page tests.

## Out of Scope

- Draggable or resizable popovers (X124).
- A mobile bottom sheet (X125).
- Keyboard shortcuts (S38).
- Containerizing the front-end (phase 06).
- A Playwright layout spec (D189).
- Any change to radical search order or filters beyond using `strokes=` (R2.2 and R2.3 stay).

## Further Notes

- R37.1 belongs to archived phase 10 but this phase builds it: set it `✅` when R38.1 is verified.
- VISUAL-IDENTITY needs the popover shadow exception and token.
- Manual UI review by the user may bring behaviour changes mid-phase; record them with amend.
