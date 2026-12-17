# Phase 18: Front-end refinement

_Written 2026-12-16 · closes R38–R45 · checks N4.1, N4.2, N4.6 · decisions D84, D115, D162, D167, D170, D180, D181, D182, D183, D184, D185, D186, D187, D188, D189, D190, D191, D192, D193, D194, D195, D196, D197, D198, D199, D200, D201, D202, D203, D204, D205, D206, D207, D208, D209, D210, D211, D212, D213, D214 · R44.4, R39.5, R38.4, R41.6, R38.8, R41.7 · blocked by: 10 · status `🟡`_


## Problem Statement

Buttons render in the browser's default look. The options, the radical picker and the drawing pad open inside a `<details>` in the search form or inline below the header, in normal flow, so they push into and overlap page text. The radical picker shows only the first 20 matches because the client sends no size, and it can't narrow by stroke count or grey out radicals that can't combine. Colours have drifted from the picked focus prototype: paper changed to a neutral grey, `--tag` is unused, popovers are unstyled and kanji are not all crimson. Phase 10 also left open issues: gaps in the token lint and an inline border in DrawingPad, bare type strings in the list entries code, duplicated VocabRow and NameRow markup, and a fixed sleep in the drawing pad test. The top bar is a plain row with text links and text Dark and Palette buttons: the search sits left, not centred, and nothing collapses on a phone, so the bar crowds at 360 px. The results page has no type filter above the results (the type selector is only inside the options popover), and the kanji sit in a column that falls below the vocabulary rows on a phone. Candidate and match buttons in the drawing pad and the radical picker touch each other, and the drawing pad's candidates run in one list rather than a grid.

## Solution

Three tool icons at the right of the search input, on home and in the top bar, open tool popovers anchored under the input that overlay the page without moving it. The radical picker gets paging, stroke-count groups and grey-out of unavailable radicals, backed by a new `selected` parameter on `GET /api/v1/radicals`. Buttons, colours, tags and popover surfaces follow the focus prototype recorded in VISUAL-IDENTITY. Phase 10's leftovers are fixed.

On inner pages at 960 px and wider the top bar becomes seal | centred search with its tool icons | links and icon toggles; Dark and Palette are Phosphor icon toggle buttons. Below 960 px the links and toggles collapse behind a menu icon whose panel behaves like a tool popover, so at 360 px the bar is one row. Filter chips above the results share state with the options popover's type selector, and below 760 px the kanji show as a strip above the vocabulary rows. Candidate and match buttons get a gap from the spacing tokens, and the drawing pad's candidates wrap into a grid. This re-checks R37.3, which waits on the new layout.

Round 2 (D209, the user's review of the preview and a sample page): nav links become quiet `.btn-text` links with accent on hover and for the current page; the palette becomes a menu of six Wada combinations opened from the Palette icon; the radical picker popover widens to about 670 px with matches above and one radical row per stroke count; the active filter chip is marked; the History and Lists pages show rows like the search rows; and "Browse premade lists" and "Choose file" use `.btn`.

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
33. As a learner, I want paper `#fffcfb` and every colour token equal to VISUAL-IDENTITY in both themes, and both palette presets to still apply (R41.2, D182, D167).
34. As a learner, I want tags and part-of-speech labels in `--tag` (R41.3).
35. As a learner, I want popovers with the popover surface, a rule border, a 4 px radius, a shadow and 200 ms motion, and none under reduced motion (R41.4).
36. As a learner, I want kanji in crimson in the results side column, on the kanji page, and in the kanji lists on word and name pages, in both presets (R41.5).
37. As a learner, I want the kanji stroke-order drawing to still animate, and to stop under reduced motion (R37.8, D186).
38. As a developer, I want `npm run lint` to fail on an inline style value or a value inside `@media`, and DrawingPad to have no inline border, so that tokens stay in the token file (R42.1, N4.6).
39. As a developer, I want adding an entry type to need one table entry, so that no switch on type strings is left (R42.2).
40. As a developer, I want one row component shared by vocabulary and name rows (R42.2).
41. As a developer, I want the drawing pad test to prove no search ran without a fixed sleep, so that it is not flaky (R42.3).
42. As a learner at 960 px and wider, I want the seal on the left, the search with its tool icons centred at a capped width and History, Lists, About and the two toggles on the right, all on one row, so that the bar reads as one balanced line (R43.1, D194).
43. As a learner, I want Dark and Palette as icon buttons that show `aria-pressed`, so that I can see and flip each state without text labels (R43.2, D195).
44. As a learner, I want the Dark choice to flip the theme and the Palette choice to switch Crimson and Burgundy, and both to survive a reload, so that the toggles keep working as they do now (R43.2, R37.6, R37.7).
45. As a user of assistive tech, I want each icon toggle to have an accessible name from the strings file, so that an icon alone is never its only label (R43.2, N4.5).
46. As a learner below 960 px, I want History, Lists, About and the toggles behind a menu icon, so that the bar still fits (R43.3, D196).
47. As a learner, I want opening the menu to close any open tool popover and opening a tool popover to close the menu, so that only one panel is open (R43.3, D198).
48. As a keyboard user, I want the menu icon to have `aria-expanded`, focus to move into the panel on open, and Esc, an outside click or choosing a link to close it with focus back on the icon (R43.3, D198).
49. As a learner on a phone, I want the top bar on one row, with the seal, a full-width search with its tool icons and the menu icon, and no horizontal scroll at 360 px (R43.4, D197, N4.2).
50. As a learner, I want the top bar's links and toggles to still open their pages and switch their state on every page but home, so that R37.3 holds with the new layout (R37.3).
51. As a learner, I want Vocabulary, Kanji, Names and Sentences chips above the results, so that I can narrow a search without opening the options popover (R44.1, D199).
52. As a learner, I want a chip to set `types=` and rerun the search, and the options popover's type selector to show the same choice, so that the two never disagree (R44.1, D199, R38.4).
53. As a learner, I want a reload or a shared results URL to show the same chips as the type selector, so that the view is in the URL (R44.1).
54. As a learner, I want no chip picked to mean vocabulary + kanji, so that the default search is unchanged (R44.1, R20.7).
55. As a learner on a phone, I want the kanji as a compact strip above the first vocabulary row, so that I see them without scrolling past every row (R44.2).
56. As a learner, I want the kanji column at the side on wider screens to stay as it is (R44.2, R37.4).
57. As a learner, I want a gap between the candidate buttons in the drawing pad and the match buttons in the radical picker, so that I never hit the wrong kanji (R38.7, D200).
58. As a learner at 360 px, I want the drawing pad's candidates to wrap into rows and columns that fill the popover width, so that ten candidates show in at least two rows (R38.7).
59. As a learner, I want History, Lists and About in ink with no underline, turning accent when I hover and staying accent on the current page, so that the bar is quiet but shows where I am (R43.5, D204).
60. As a learner, I want the Palette icon to open a menu of six colour combinations shown as swatches, with the current one marked, so that I can pick a look in one click (R43.2, R37.7, D205).
61. As a learner, I want my palette choice to recolour the seal, links, kanji and tags and survive a reload, in both themes, with tags readable in dark mode (R37.7, D208, N4.1).
62. As a learner, I want the palette menu to close with Esc or an outside click and to close when another popover opens, like the tool popovers (R43.2, R38.2).
63. As a learner on a phone, I want the menu panel's five items stacked vertically and fully on screen at 800 px and 360 px (R43.3).
64. As a learner, I want an active filter chip to look different from an inactive one in both themes, so that I can see which types are on (R44.3).
65. As a learner on a desktop, I want the radical picker wider, with matches on top scrolling inside their own area, so that I don't hunt for matches (R39.4, D206).
66. As a learner, I want the radicals below the matches as one row per stroke count with the number at the row's start and fixed-size cells, so that I can scan them (R39.4).
67. As a learner below 960 px, I want the radicals area to scroll inside itself while the matches stay above, so that matches never scroll away (R39.4).
68. As a learner, I want history and list entries as clean rows with rules, quiet times and counts, accent on hover and actions on the right, so that the pages match the results page (R45.1, D207).
69. As a learner, I want "Browse premade lists" and "Choose file" styled as buttons, with the file picker still reachable by keyboard, so that no page shows a browser-default control (R45.2).
70. As a learner, I want the About page to credit the Wada colour data and Sanzo Wada's book next to Phosphor (R25.1, R37.7).
71. As a learner searching a kanji-heavy query like `af`, I want its vocabulary and its first 20 kanji on page 1, and one pager that moves both columns, with a 'no more' line where a column has run out (R44.4, D210).
72. As a learner looking for 亻 in the radical picker, I want to see the real radical forms, not radkfile's stand-in kanji such as 化, so that I can find the radical I mean (R39.5, D211).

## Implementation Decisions

- **Tool popovers (D180, D190):** One shared `ToolPopover` component. The layout owns which popover is open (none, drawing, radicals or options). An outside `pointerdown` listener closes it and ignores clicks inside the search form. Esc closes it and returns focus to its tool icon. It is positioned under the search form and overlays the page. Below 760 px it spans the width under the input; the breakpoint mirrors the token.
- **Tool icons (D184, D187, D192):** Three `.btn-icon` buttons at the right end of the input, on home and in the top bar. Accessible names and labels come from the strings file (N4.5). Icons are Phosphor Light inline SVG coloured by `currentColor`. The About page adds Phosphor with its MIT licence (R38.6, R25.1). Home now shows the tool icons, so R37.1 is met and flips to `✅` with this phase (R37.1 sits in archived phase 10).
- **Picking (D185):** A pick appends to the input and the popover stays open. The drawing pad erases after a pick. Search runs only on Enter (R20.1, R37.8).
- **Options popover (D181):** The existing type selector and language toggle move in with unchanged behaviour. The `<details>` is removed, and so is the home-page hiding of the options.
- **Radical picker matches (D183, D84):** Requests send `size=100`. More loads the next page and appends. Matches are grouped by the summary's stroke count (results are already ordered by strokes, D84). Headings are `.btn-text` buttons that set `strokes=` (R2.3) and reset paging. A selection change clears the stroke filter and paging.
- **Grey-out (D183, D191):** After each selection change the picker fetches the radicals with `selected=` and disables radicals marked unavailable. On failure nothing is greyed.
- **Backend R40 (D191, D84, D37):** In the `kanji` module, `KanjiApi` gains a selected-aware radical groups method. `RadicalController` takes an optional repeated `selected`. A radical is available when an active, non-bare kanji contains all the selected radicals plus that radical. An unknown radical raises a module exception rendered as a 400 ProblemDetail (D29). The response record gains `available`.
- **Buttons (D193):** One base reset rule and the three classes `.btn`, `.btn-text` and `.btn-icon` live with the shared styles. Every existing button gets one class. There is no Button component.
- **Colours and surfaces (D182, D167):** VISUAL-IDENTITY is the source of tokens and layout. Paper becomes `#fffcfb`. `--tag` is used on tags and part-of-speech labels. The popover surface uses `--popover`, a rule border, a 4 px radius, the prototype's shadow and `--dur-popover` motion. The shadow is the one exception to "no shadows"; this phase also updates VISUAL-IDENTITY's principle line and adds the shadow token. Every value stays in the token file (N4.6).
- **Stroke order (D186):** KanjiPage's dashoffset drawing stays as is. R37.8's wording now allows it.
- **Leftovers (D188):** The lint covers inline `style` values in `.tsx` and lines inside `@media`. DrawingPad's border moves to CSS, and only `touchAction` stays inline. One per-type table in the list entries code holds route, fetch and key. One row component is shared by vocabulary and name rows. The drawing pad test asserts no search request through the mocked API, with no sleep.
- **Top bar layout (D194, D196, R43.1):** The top bar is a three-part row: the seal, the search form with its tool icons, and a nav group. At 960 px and wider the search is centred in the bar at a capped width (about 560 px, a token) and the nav group sits right of it; the seal and nav group balance the search's centring. The bar's own search width token (`--bar-search-width`) is replaced by the capped centre width. Home is unchanged. A new 960 px breakpoint token mirrors the CSS `@media` value, as `--breakpoint-narrow` does for 760 px (D196); page layout keeps switching at 760 px. VISUAL-IDENTITY's top bar line (compact search, text links) is updated.
- **Icon toggles (D195, R43.2):** ThemeToggle's two text buttons become `.btn-icon` buttons with Phosphor icons added to the same inline icon file, each with `aria-pressed` and a name from the strings file. The theme and palette storage and the `<html>` attributes stay as they are (D167, D179). The menu panel shows the same two toggles.
- **Menu icon (D196, D197, D198, R43.3, R43.4):** Below 960 px the nav group is replaced by a menu icon button inside the layout. The layout's one-open state gains a menu value beside none, drawing, radicals and options, so opening it closes any tool popover and the reverse. The panel reuses ToolPopover's overlay, focus-in and Esc handling; the outside-click rule is the same except that the menu icon and its panel count as inside. Choosing a link closes it with focus back on the icon. The bar stays one row at 360 px: the seal, the search shrinks to fill, the menu icon; the tool popover keeps spanning the header width below 760 px.
- **Results filter chips (D199, R44.1):** A chips row sits above the results and below the top bar, in the results page. A chip rebuilds the search URL from the current one with `types=` changed and navigates, so the layout's existing URL sync (keyed on the URL) updates the options popover's type selector with no second state. The row is built from the same list of types the selector uses. No chip picked sends no `types=`, which is vocabulary + kanji (R20.7). Chips are multi-select toggles like the selector's checkboxes: clicking an active chip turns it off, and none on means the default (D201). Chips are `.btn` buttons with `aria-pressed` (D193). They show on a search with no results, above the empty-state message (D202); the empty state no longer returns before them.
- **Mobile kanji strip (R44.2, R37.4):** Below the 760 px breakpoint the results page orders the kanji list ahead of the vocabulary rows and lays it out as a compact horizontal strip. The side column at 760 px and wider is unchanged. It is one row of kanji characters, each a link to its kanji page, with no meanings, scrolling sideways inside the strip and never the page (D203). Same markup as the side column minus the meanings; the change is CSS and order.
- **Button spacing (D200, R38.7):** Candidate buttons in the drawing pad and match buttons in the radical picker are spaced with a gap from the spacing tokens (no values outside the token file, N4.6). The drawing pad's candidates become a wrapping grid that fills the popover width. These land in the existing tasks for the drawing pad and the radical picker, not a new one.
- **Top bar re-check (R37.3):** R37.3 stays `🟡` until the R43 layout is built; it flips to `✅` once R43.1–R43.4 are verified.
- **Flows:** the only flow step touching these requirements is F-step about opening Lists from the top bar (`user-build-and-export-a-list`, R37.3), which keeps holding with the links behind the menu icon below 960 px.
- **Nav links (D204, R43.5):** In `Layout.tsx` the `NavLink`s take `.btn-text`; `Layout.css` drops the accent colour, hover underline and current-page border-bottom of `.bar nav a` and `.menu-panel a`: rest in `--ink`, `transition: color var(--dur-popover)`, accent on hover and on `[aria-current='page']` (sample option A). `.btn-text` in `buttons.css` already holds the hover rule; no new value outside the token file.
- **Palette menu (D205, D208, R37.7, R43.2):** `ThemeToggle` keeps the Dark icon toggle; the Palette button becomes an icon button with `aria-expanded` that opens a `ToolPopover` (a fifth value `palette` in the layout's one-open state beside menu, drawing, radicals and options; Esc, outside click and focus return as for the menu). The popover lists six swatch buttons (two dots and the name), the current one `aria-pressed`, from one list of combinations shared with the token file. `tokens.css` replaces `[data-palette="burgundy"]` with one `[data-palette="<id>"]` block per combination (accent and tag) with the same accent and tag in both themes (D208), except Carmine Red's dark-mode accent `#b8343f` (3.07:1 on `#1b1617`; light stays `#a62c37`). In dark mode only (under `[data-theme="dark"]` and the system-dark media rule), `.tag` and part-of-speech labels render their text in `--ink` with `--tag` as the border. N4.1 records a dark-mode exception: accent links need 3:1, not 4.5:1. The saved `palette` id and the inline script in `index.html` accept the six ids and fall back to crimson (an old `burgundy` value falls back too). `ToolIcons.tsx` keeps `PaletteIcon`. `strings.ts` gains the combination names and the menu label.
- **Menu panel defect (R43.3):** `.menu-panel` in `Layout.css` must stack its five items in a column and keep its edges inside the viewport at 800 px and 360 px (it is `right: 0` of `.menu` with `min-width: var(--menu-panel-width)`; the nav group inside it must not lay out in a row or overflow left). Built with the palette change since both edit this panel and `Layout.tsx`.
- **Wide picker (D206, R39.4):** `RadicalPicker.tsx` splits into a matches area (top, `overflow-y: auto`, a max-height token) and a radicals area (below), both inside the popover. Radicals render as one row per stroke count: the stroke number at the row's start and a grid of fixed-size cells (a cell-size token). At 960 px and wider `ToolPopover` takes a width token of about 670 px for the radicals popover only (a modifier class in `ToolPopover.css` or `RadicalPicker.css`; the drawing pad and options keep `--popover-width`). Below 960 px the popover spans the width and the radicals area scrolls inside itself (max-height token) while the matches stay above. The stroke heading buttons from R39.2 stay in the matches area. Grey-out (task 09, R39.3) disables cells in this grid, so the layout lands first and 09 builds on it.
- **Active chip (R44.3):** `.type-chips .btn[aria-pressed='true']` in `Results.css` gets an accent border and text (or accent fill); the pressed rule must differ from the hover rule and hold in both themes.
- **History and Lists rows (D207, R45.1):** `HistoryPage.tsx` and `ListsPage.tsx` render `ul` rows without markers: a shared row style (class in a shared CSS file, spacing tokens, bottom `--rule`), main text as the link (ink, accent on row hover), time or entry count in `--quiet`, and Rename and Delete as `.btn-text` in an actions group at the right (`margin-left: auto`). The "Clear history" button stays `.btn-text`. The rename form row keeps working inside a row.
- **Premade and restore controls (R45.2):** the "Browse premade lists" link in `ListsPage.tsx` gets `.btn`; in `BackupPanel.tsx` the restore input is visually hidden (`hidden` is not keyboard reachable in every browser, so use a visually-hidden class) behind a `.btn` label, with `:focus-within` on the label showing the focus ring. The input keeps its id, `accept` and `onChange`.
- **About credit (R25.1):** `AboutPage.tsx` and `strings.ts` add the Wada colour data (mattdesl/dictionary-of-colour-combinations, MIT) and Sanzo Wada's book beside Phosphor's credit.
- **Separate kanji request (R44.4, D210):** `SearchPage.tsx` and its data fetching make two requests: the main column's, paged, with the selected types other than kanji, and the kanji column's own `types=kanji` request for the first 20 kanji, made when kanji is selected or no chip is picked. The kanji column or strip ignores `page` and ends with a 'more kanji' link to `/search?q=&types=kanji`. With only Kanji selected the main column shows the kanji, paged. The URL stays `/search?q=&types=&lang=&page=`; `page` pages the main column. The results pager's previous and next buttons get `.btn` (R41.1). The API keeps D125's mixed ranking.
- **One pager for both columns (R44.4, D210, task 22):** `SearchPage.tsx` keeps one `page` that drives both requests: the main column's (selected types other than kanji) and the kanji column's own `types=kanji` request (20 kanji a page). The pager's total is the larger of the two totals, and a column with no entries on that page shows a 'no more' line (strings in `strings.ts`). The 'More kanji' link and its string are removed. The URL stays `/search?q=&types=&lang=&page=`; the pager buttons keep `.btn` (R41.1).
- **Options apply at once (R38.4, D212, task 23):** In `Layout.tsx`, on `/search` the options popover's `onTypes` and `onLang` navigate with the new params and page 0 (the chips do the same, D199) and the popover stays open; elsewhere they set Layout state for the next search as now. Chips and popover stay in sync through the URL.
- **Visible grey-out and options on home (R39.3, R38.4, D213, task 24):** The home page's large-search CSS no longer collapses the options popover's checkboxes and radios, so its "Search in" and "Input language" fieldsets show as on results pages. Disabled radical cells get 25% opacity, no border and `cursor: not-allowed`.
- **Inputs, About link and spacing (R41.6, D213, task 25):** Text inputs outside the search box (New list name and the like) take the search's underline style with a token gap from their label. The home About link becomes a `.btn-text` (R43.5). The pager's buttons and its "Page X of Y" text, and the "Search as English" and "Furigana" links, are spaced with tokens.
- **Options popover restyle (R38.8, R41.7, D214, task 26):** In `SearchFilters.tsx` the types become `.btn` toggle buttons with `aria-pressed`, sharing one chip-style class with the results filter chips (R44.3, D201); the input language is a segmented control (a radiogroup of buttons with `aria-checked`); groups get quiet labels and no fieldset box. Text inputs show focus as a `--rule-strong` accent bottom rule in `inputs.css` instead of the browser's focus box.
- **Real radical forms (R39.5, D211):** One module in the front end holds the display map (stand-in to real form and meaning). `RadicalPicker` shows the real form in each radical cell and in the selected-radical display, with an accessible name like '亻 (person)'. The value sent to the API and kept in the URL stays the stand-in; characters not in the map show as they are.
- **Docs:** VISUAL-IDENTITY's colour line (accent presets Crimson and Burgundy) is rewritten for six combinations, and the top bar line for ink nav links.
- **Superseded wording:** earlier bullets and stories naming Burgundy or a Palette toggle (stories 43 and 44, the Icon toggles bullet, the R43.2 check) are replaced by R37.7 and R43.2 as amended (D205).

## Testing Decisions

- **Seam:** (D189) App-level component tests with Vitest + RTL + MSW (D162, D170) and axe; `@WebMvcTest` on `RadicalController` plus `KanjiModuleIT` on seed data; the lint test. No Playwright. A good test drives the app as a learner would and asserts what shows and which requests go out. jsdom can't measure layout, so R38.1's "page doesn't move" at 1280 and 360 px and N4.2 are the user's manual check.
- **Fixtures:** Existing MSW handlers and fixtures extended with radicals carrying `available`, a radical page of 100+ matches and a second page; seed data's 化, 木, 休 and 体; fake-indexeddb as before; a search response with vocabulary and kanji hits (for 食べる) for the chips and the kanji strip; a stubbed `matchMedia` and viewport width for the 960 px and 760 px states.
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
  - R37.3: each top bar link opens its page, each toggle switches, and the seal goes home, at a wide and a narrow viewport.
  - R38.7: no two kanji buttons touch (a gap class from the token file is present); at 360 px, 10 drawing pad candidates show in at least 2 rows (manual, jsdom can't measure layout, D189).
  - R43.1: at 1280 px the search's centre is within 8 px of the viewport's centre, links and toggles right of it on one row (manual; jsdom can't measure); a component test checks the DOM order and the nav group.
  - R43.2: pressing Dark flips `aria-pressed` and the theme attribute and survives a reload; pressing Palette recolours to Burgundy; names come from the strings file.
  - R43.3: at 800 px the links are hidden and the menu opens with all five; Esc returns focus to the menu icon; opening it with the radical picker open closes the picker; axe clean with the menu open.
  - R43.4: at 360 px the bar is one row and the page doesn't scroll sideways (manual, plus the 360 px e2e spec that exists).
  - R44.1: clicking Kanji sends `types=kanji`, the options popover shows Kanji selected, and loading the URL again shows the same view; no chip sends no `types=`.
  - R44.2: at 360 px searching 食べる puts the kanji strip above the first vocabulary row (order checked in the DOM; layout by hand).
  - R43.5: no nav link has a text-decoration or border-bottom; hovering History changes its computed colour to the accent (a rule check on the stylesheet, since jsdom has no hover); on /lists the Lists link has `aria-current="page"` and the accent colour.
  - R37.7: picking Antwarp Blue / Red Violet sets `data-palette` and survives a reload; a contrast test over the six combinations: accent and tag at least 4.5:1 on the light paper, and in dark mode the tag text is `--ink` (at least 4.5:1) with the tag colour as its border and the accent at least 3:1 on `#1b1617` (D208); an old `burgundy` value falls back to Crimson; the About page credits the Wada data (R25.1).
  - R43.2: Dark flips `aria-pressed` and the theme; Palette has `aria-expanded`, opens six swatches with the current `aria-pressed`, closes on Esc and outside click, and opening another popover closes it; axe clean with it open.
  - R43.3 (defect): at 800 px and 360 px the menu panel's five items are stacked and its edges are inside the viewport (manual, D189; DOM order and a column rule checked in a test).
  - R44.3: with Kanji on, its chip's border colour is `--accent` and differs from the inactive chips, in light and dark.
  - R39.4: at 1280 px the popover is about 670 px wide (manual); 化 + 木 shows the matches above the radicals; each stroke count starts a new row (DOM: one row element per stroke count); the matches and radicals areas are separate scroll containers (rule check; scrolling by hand).
  - R45.1: no `li` on either page has a list marker; each row has a bottom rule; Rename and Delete are `.btn-text` in the row's actions group.
  - R45.2: the premade link and the restore label have `.btn`; the file input is visually hidden but focusable; choosing a file through the label still imports (existing Backup tests).
- **Fixtures (round 2):** a table of the six combinations with their accent and tag values for the contrast test (computed against `#fffcfb` and `#1b1617`); radical groups with several stroke counts and 化 + 木 matches (existing); history items and lists with entries (existing); a stubbed viewport at 800 px and 360 px for the menu panel, with `getBoundingClientRect` stubbed where jsdom has no layout; a small JSON backup file for the restore control.
- **Acceptance for the phase:** On home and in the top bar, at 1280 px and 360 px, each tool popover overlays the page without moving it; picking 化 + 木 shows 休 under 6 and 体 under 7 with non-combining radicals greyed; no page shows a browser-default button; and the token lint fails on an inline style; at 960 px and wider the search is centred in the top bar; below 960 px the links sit behind the menu icon; and the filter chips and the type selector stay in sync. The layout part is checked by hand (D189).
- **Prior art:** `RadicalPicker.test`, `DrawingPad.test`, `SearchFilters.test`, `topBar.test`, `theme.test` and `lint.test`; `KanjiModuleIT` and the kanji controller tests; axe usage from phase 10's page tests.

## Out of Scope

- Draggable or resizable popovers (X124).
- A mobile bottom sheet (X125).
- Keyboard shortcuts (S38).
- Containerizing the front-end (phase 06).
- A Playwright layout spec (D189).
- Any change to radical search order or filters beyond using `strokes=` (R2.2 and R2.3 stay).
- A native mobile front end: the menu icon is for the mobile web only (D197).
- Any palette beyond the six combinations, or a palette that tints the paper (D205).
- Changing search results ordering or the chips' counts: the chips only set `types=`.

## Further Notes

- R37.1 belongs to archived phase 10 but this phase builds it: set it `✅` when R38.1 is verified.
- VISUAL-IDENTITY needs the popover shadow exception and token.
- VISUAL-IDENTITY's top bar line (compact search at 288 px, text links) needs updating for the R43 layout; the new 960 px breakpoint and the capped search width are new tokens.
- R43.1's "about 560 px" cap and the 960 px breakpoint go in the token file; do not hard-code them.
- Manual UI review by the user may bring behaviour changes mid-phase; record them with amend.
