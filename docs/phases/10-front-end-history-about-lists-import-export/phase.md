# Phase 10: Front-end: history, about, lists, import, export

_Written 2026-12-16 · closes R22.1, R25.1, R17.1–R17.6, R18.1–R18.2, R19.1–R19.3, R23.2–R23.3, R35.1–R35.2, R36.1–R36.3, R37.1–R37.8 · checks N4.4, N4.6 · decisions D11, D28, D76, D94, D112, D116, D118, D156, D160, D161, D162, D164, D165, D166, D167, D168, D170, D171, D172, D173, D174, D175, D176, D177, D178, D179 · blocked by: 17 · status `✅`_

**Stale:** R37.1 changed, see HISTORY entry "2026-12-16: Amended R37.1 (R37.1)". Reconcile this doc with it, then delete this line.

## Problem Statement

Today the web app is a bare set of pages. A learner can search and open a word, kanji, name or sentence page, but there is no visual identity: almost no styling, no dark mode, no palette, and no top bar to move around. The search query lives only in the page, so a reload or a shared link loses it. Pasting a whole sentence gives a flat result list with no way to see its words. There is no search history, no about page crediting the data sources, and no way to keep a list of words to study, copy a premade list, export to Anki or a spreadsheet, or bring a list in from a file. A learner who builds a list has nowhere safe to keep it and no backup.

## Solution

This phase turns the web app into the whole working front-end. It adds the "Focus" visual identity (the seal, one glide search input, the top bar, two-column results, calm reading pages, dark mode and two palette presets), kept in one token file. It adds the sentence breakdown row for Japanese input, search history on the device, and an about page. It adds device lists in IndexedDB with backup and restore, "Add to list" on every detail page, premade list pages with "Copy to my lists", and export and import through stateless `lists` endpoints. The services gain the endpoints this needs: `POST /api/v1/parse`, the `lists` export and import endpoints, and batch id reads in vocabulary, kanji, names and sentences.

## User Stories

1. As a learner, I want the home page to show only the seal, one large centred search and the word of the day, so that it is calm and I can start at once (R37.1).
2. As a learner, I want the search input I typed in to glide into the top bar when I search, and keep my text, so that nothing is lost or re-typed (R37.2).
3. As a learner, I want a reload, a back step or a shared link of a results page to show the same search, so that results are not tied to one tab's memory (R37.2, R37.4).
4. As a learner, I want every page but home to have a top bar with the seal, a compact search and History, Lists, About, Dark and Palette links, so that I can reach everything from anywhere (R37.3).
5. As a learner, I want the seal to take me home, so that I can start over (R37.3).
6. As a learner, I want results as two-column rows, with the furigana headword and then numbered senses under part-of-speech labels, plus a kanji side column, so that I can scan many entries (R37.4).
7. As a learner on a narrow screen, I want the columns to stack into one below 760 px, so that results stay readable on a phone (R37.4).
8. As a learner, I want word, kanji, name and sentence pages to follow one calm layout, with a reading column and a breadcrumb back to the results, so that I can read in comfort (R37.5).
9. As a learner, I want the kanji page to put the character beside its label and value table, so that I can find a reading or stroke count fast (R37.5).
10. As a learner whose system is set to dark, I want the app to open dark, and my own pick of light or dark to survive a reload, so that it suits my eyes (R37.6).
11. As a learner, I want to choose between the Crimson and Burgundy palette presets and have that choice kept, so that I can make the app mine (R37.7).
12. As a learner who prefers reduced motion, I want no animation at all, so that the app does not make me uncomfortable (R37.8).
13. As a learner typing with a Japanese IME, I want the Enter that confirms my composition to not run a search, so that I do not search half-typed text (R37.8, N4.1).
14. As a learner, I want to search a Japanese sentence such as 私は学生です and see a breakdown row of its words with furigana right under the search input, so that I can see how it splits (R35.2).
15. As a learner, I want to click a word in the breakdown row to open its word page, so that I can look it up in one step (R35.2).
16. As a learner searching one word such as 食べる, I want no breakdown row, so that the page is not cluttered (R35.2).
17. As a learner, I want the results to appear even when the parse is slow or fails, with the breakdown row simply missing, so that a parse problem never blocks a search (R35.2).
18. As a learner, I want to paste a long text and still get its breakdown, so that no length limit stops me (R35.1).
19. As a learner, I want my newest searches kept on this device, so that I can repeat them (R22.1).
20. As a learner, I want a repeated search to move to the top of my history rather than appear twice, so that the list stays tidy (R22.1).
21. As a learner, I want to clear my history, so that I can remove what I searched (R22.1).
22. As a learner, I want to turn history off, so that nothing is kept and the History page says so (R22.1).
23. As a learner, I want no network request to carry my history, so that my searches stay private (R22.1).
24. As a learner, I want an about page that credits EDRDG (JMdict, JMnedict, KanjiDic2, RADKFILE), KanjiVG, Tatoeba, JmdictFurigana, OpenJLPT and KanjiCanvas with licence links and contact information, so that the sources get their due (R25.1).
25. As a learner, I want to create a device list, so that I can collect words to study (R17.1).
26. As a learner, I want to rename a list and keep its entries after a reload, so that I can organise my study (R17.1).
27. As a learner, I want to delete a list, with a confirmation, so that I do not lose one by accident (R17.1).
28. As a learner with no lists yet, I want the Lists page to explain how to make one, so that I know where to start (R17.1, R23.3).
29. As a learner, I want to add a vocabulary entry, a kanji, a name or a sentence to a list, so that one list can mix types (R17.2).
30. As a learner, I want a list to show each entry once, in the order I added it, so that adding the same entry twice changes nothing (R17.2).
31. As a learner, I want to remove an entry from a list, so that I can fix mistakes (R17.2).
32. As a learner, I want my lists kept only on this device, with the services seeing a list's ids only when I export or import, so that my study data is private (R17.3).
33. As a learner, I want an entry that later retired to still open its detail page from my list, so that old lists keep working (R17.4).
34. As a learner, I want an entry the services no longer know (a 404) to show as unavailable without breaking the page, so that one bad entry does not hide the rest (R17.4).
35. As a learner, I want a clear message, and no change to the list, when I add the 50,001st entry to it, so that I know the limit (R17.5).
36. As a learner, I want a clear message when I try to make a 101st list, so that I know the limit (R17.5).
37. As a learner, I want a long list shown 50 entries a page, so that it loads fast (R17.2, R17.5).
38. As a learner, I want the app to ask the browser for persistent storage, so that my lists are less likely to be evicted (R17.6).
39. As a learner, I want one click to back up all my lists to a JSON file, so that I can keep them safe (R17.6).
40. As a learner, I want to restore from a backup, see how many lists the device and the file each hold, and choose Replace all or Merge, so that I stay in control (R17.6).
41. As a learner who merges a backup, I want a list whose name clashes to be kept as a copy marked " (restored)", so that nothing is overwritten (R17.6).
42. As a learner who clears site data and restores a backup, I want my lists to be identical to before, so that a backup is worth making (R17.6).
43. As a learner who has not backed up for 30 days, I want a reminder, so that I do not forget (R17.6).
44. As a learner, I want a backup file in the wrong format or from a newer version to be refused with a reason, and my lists left unchanged, so that a bad file cannot hurt me (R17.6).
45. As a learner, I want "Add to list" on a word, kanji, name or sentence page to save that entry to a list I pick or make there, so that I can build a list as I read (R23.2).
46. As a learner who looked up 私は学生です, I want to click 学生 and add it to a list from its page, so that the step from lookup to study is short (R23.2, R17.2).
47. As a learner, I want a catalogue page listing every premade list, grouped by kind, so that I can find JLPT N5 or jōyō grade 1 (R36.1).
48. As a learner, I want a premade list page that shows its entries a page at a time, each linking to its detail page, so that I can browse it (R36.2).
49. As a learner, I want "Copy to my lists" on a premade list to make a device list with the same entries in the same order, so that I can study it and change it (R36.3).
50. As a learner copying a large premade list, I want progress shown while it is copied, so that I know it is working (R36.3, R17.5).
51. As a learner, I want to export a list as an Anki deck, so that I can study it in Anki (R18.1).
52. As a learner, I want to pick which fields go on the front and back for each entry type, so that my cards carry what I need (R18.1).
53. As a learner, I want my field choices remembered on this device, so that I do not pick them again each time (R18.1).
54. As a learner, I want an export with no fields picked to be explained and the export button disabled, so that I never get an empty file (R18.1, R18.2).
55. As a learner, I want to export a list as CSV or TSV that opens in a spreadsheet with Japanese text intact and one column per chosen field, so that I can use it anywhere (R18.2).
56. As a learner, I want a 1,000-entry list to export in under 10 seconds, so that exporting feels quick (N4.4).
57. As a learner, I want an export of an empty list to say there is nothing to export, so that I do not download an empty file (R18.1, R18.2).
58. As a learner, I want to import a CSV, TSV or Anki deck into a new list, so that I can bring my words in (R19.1).
59. As a learner, I want to import a file of 100 known words and get a list of 100 entries, so that import is dependable (R19.1).
60. As a learner, I want import to show progress and let me cancel, with no list made when I cancel, so that a long import is not a trap (R19.1).
61. As a learner, I want the rows that match no entry, or more than one, reported with their line numbers and not silently dropped, so that I can fix them (R19.2, R23.3).
62. As a learner, I want a file over 50 MB or 50,000 rows, or of the wrong format, rejected with a reason before any lookup is made, so that a bad file costs nothing (R19.3).
63. As a learner, I want import and export reachable from a list page, so that I do not hunt for them (R23.3).
64. As a learner whose files came from this app's own export, I want them to come back exactly, so that export and import round-trip (R19.1, R18.2).
65. As a learner, I want the colours, fonts, spacing and motion values to live in one place, so that they can be tuned later without touching components (N4.6).
66. As a learner, I want a retired entry shown in a list and on a detail page, but not in search or premade list pages, so that lists keep their history while search stays clean (R17.4).

## Implementation Decisions

- **Look and tokens:** Every screen takes its tokens and layout from VISUAL-IDENTITY, picked by prototyping and recorded as D164. The visual identity prototype is a gitignored React and CSS variant; its layout, CSS and IME-guard ideas are kept, and its own view state, inline strings and old presets (Vermilion, Plum, Ink) are replaced by the router, the strings file and the two presets of D167.
- **Token file, themes and presets:** One token file holds colour, type, spacing and motion values as custom properties for both themes and both palette presets, Crimson and Burgundy only; values are tuned after implementation to pass N4.1 (D167, D179). Dark mode follows the system until the learner picks; dark mode and palette live in the browser's local storage on the device (D167, R37.6, R37.7). A small script in the page's HTML shell applies the saved theme and palette before first paint, so there is no flash (D179).
- **Token lint rule (N4.6):** A lint rule bans hex colours, font families and durations outside the token file. It joins the existing rule set that bans literal strings in JSX (N4.5), so one lint run enforces both (D179, N4.6).
- **Layout route and search URL:** One layout route holds the single search input and the top bar for every page, so the input is never remounted (D173, R37.2). Results live at `/search` with the query, types, input language and page in the URL, so reload, back and shared links work; the types are the search types and `#tag` choices of D112 and the input language is the Auto, Japanese or English choice of D116 (D173).
- **Single glide input:** On search, the input moves between the home centre and the top bar by the search glide in the identity's motion values (FLIP, transform and opacity only), in the same DOM node (R37.2, D164). Search runs on Enter, not while typing (F1.1).
- **Top bar and home:** The top bar carries the seal (which goes home), the compact search, and History, Lists, About, Dark and Palette links; home shows only the seal, one large centred search and the word of the day (R37.1, R37.3, D164).
- **Results and reading pages:** Results are two-column rows with a kanji side column, stacking below 760 px; word, kanji, name and sentence pages follow the reading layouts of VISUAL-IDENTITY (R37.4, R37.5, F1.4). Furigana stays on by default with the toggle of D156.
- **Motion and IME guard:** Only transform and opacity move, and nothing animates under reduced motion; an Enter that confirms an IME composition never searches (R37.8, F1.1).
- **Breakdown row and `/parse`:** After the search response reports Japanese input, the app calls `POST /api/v1/parse` with the text in the body, no length limit (D165, F1.2). The breakdown row sits directly below the search input, above the results, and shows for 2 or more words; a failed or slow parse hides the row without blocking results (D174, F1.3). Words are merged as D118 describes. Each word links to its word page (F1.4).
- **Search history:** The newest 50 searches live in local storage, a repeat moves to the top, and it is on by default; the History page lists them with Clear and an off switch (D175, R22.1). No request carries the history; server-side history is X107, not built here.
- **About page:** It credits every source of the phase's row (EDRDG: JMdict, JMnedict, KanjiDic2, RADKFILE; KanjiVG; Tatoeba; JmdictFurigana; OpenJLPT; KanjiCanvas) with licence links and contact information, and is linked from the top bar and the home page (R25.1).
- **Device lists store:** Lists live in IndexedDB through the `idb` wrapper, kept only on the device (D179, D94, R17.1, R17.3). Entries are stored by dictionary id, with every id kept as text so a kanji character fits beside an `ent_seq` or a sentence id (R17.2). Caps are 100 lists of 50,000 entries each, with a message and no change at the limit (D168, R17.5). Retired entries still resolve because detail endpoints return them (D76, R17.4).
- **Persistence and backup:** The app requests persistent storage; backup writes all lists to a JSON file carrying a version number; restore shows how many lists the device and the file each hold, then offers Replace all or Merge, a name clash becoming " (restored)" (D178, R17.6, F2.5). A reminder shows when 30 days pass with no backup (R17.6).
- **Add to list:** The four detail pages offer "Add to list", with a picker that can also make a list (R23.2, F1.5, F2.1, F2.2).
- **Batch id reads:** List pages show 50 entries a page and fetch their headwords and glosses through batch id reads of up to 100 ids, which return retired entries; import and copy reuse the same reads (D177, D76, D28).
- **Premade list pages and copy:** A catalogue page groups premade lists by kind in the client from the slug families (D166, D160, R36.1); a list page pages the entries with the size limit of D28 and links each to its detail page (R36.2, F2.2). "Copy to my lists" pages through the whole list a hundred at a time and writes a device list in the same order (R36.3, D160, D168, F2.2).
- **Export:** The field picker offers the fields of R18 for each entry type, remembers the choice on the device, and disables export with a hint when no field is picked (R18.1, F2.3). Export posts a list's ids and field choices to a stateless `lists` endpoint and saves the returned `.apkg`, CSV or TSV (D171, D11, D94, R18.2, F2.4). The services store nothing.
- **Import matching:** The `lists` import endpoint returns a file's rows and stores nothing (D171). Rows with type and id columns match exactly; otherwise the first column is looked up, a single kanji as a kanji, else an exact vocabulary writing or reading match; 0 or 2+ matches go to the report; 4 requests run at a time, with progress and cancel (D176, R19.1).
- **Import pre-checks and report:** Size, row count and format are checked before any lookup, so a rejected file makes no API calls; the upload limit of the services allows 50 MB (D168, R19.3). The report lists each unmatched or ambiguous row with its line number and shows on the list page (R19.2, R23.3).
- **Services: `parsing`:** `POST /api/v1/parse` lives in `parsing`, which now depends on `vocabulary`; the word-to-`ent_seq` and furigana linking moves there from `sentences`, and `sentences` reuses it; each distinct dictionary form is looked up once in one batch exact-match call on `VocabularyApi` (D172, D118, R35.1). Failures return a problem detail like the other endpoints.
- **Services: `lists`:** New POST endpoints export and import, with validation errors returned as 400 (D171, D11). Each module's security chain allows POST and Content-Type for these routes, in the existing per-module pattern.
- **Services: batch reads:** Vocabulary, kanji, names and sentences each gain a batch read by ids, up to 100, returning retired entries (D177, D76, D28). The module boundaries stay valid, so the modularity verification still passes.
- **Front-end plumbing:** The app stays on Vite and React Router, with the API base from configuration (D161). The new `idb` and its fake counterpart for tests follow the app's exact-pinning and two-week-old rule.

## Testing Decisions

- **Seam:** As D170 sets it, extending D162. Web app tests are page and App-level component tests (Vitest, React Testing Library, MSW) with fake-indexeddb and axe on every new page; what a good test checks is what the learner sees and what leaves the app, not component internals. Services tests are `@WebMvcTest` controller tests plus module ITs on seed data. The Playwright smoke test gains one path: search 私は学生です, see the breakdown, add 学生 to a list, export CSV. The `.apkg` is checked by a manual import into Anki desktop.
- **Fixtures:** MSW handlers and fixtures for parse, lists, batch reads, export and import (unhandled requests error, so each new endpoint needs one); fake-indexeddb; services seed data (sentence 170682, 私は学生です); a 100-known-word CSV, a 60 MB file, a file with unmatched and ambiguous rows, and a mixed list holding all four entry types.
- **Checks:**
  - A renamed list keeps its entries after a page reload (R17.1).
  - A list shows each added entry once, in the order added, and one list can mix the four types (R17.2).
  - Only export and import requests carry list contents, and the services keep no copy (R17.3).
  - A retired entry in a list still opens its detail (R17.4).
  - Adding the 50,001st entry shows a message and leaves the list unchanged; the 101st list is refused (R17.5, D168).
  - Back up, clear site data, restore: the lists are identical; the reminder appears after 30 days; Replace all and Merge behave as D178 says (R17.6).
  - An Anki deck of a mixed list imports into Anki desktop with one note per entry carrying exactly the chosen fields (R18.1).
  - A CSV or TSV opens in a spreadsheet with Japanese text intact and one column per chosen field (R18.2).
  - A file of 100 known words gives a list of 100 entries (R19.1).
  - The import report lists each unmatched or ambiguous row with its line number (R19.2).
  - A 60 MB file shows a reason and makes no API calls (R19.3).
  - Past searches are kept; no network request contains the history; Clear empties it; turning it off keeps nothing (R22.1).
  - "Add to list" on a word, kanji, name or sentence page saves it (R23.2).
  - The import report on a list page lists unmatched rows (R23.3).
  - The about page lists EDRDG (JMdict, JMnedict, KanjiDic2, RADKFILE), KanjiVG, Tatoeba, JmdictFurigana, OpenJLPT and KanjiCanvas with licence links (R25.1).
  - `POST /api/v1/parse` on 私は学生です returns 私 / は / 学生 / です, with an `ent_seq` on 学生; a 2,000-character text returns 200 (R35.1).
  - Searching 私は学生です shows the breakdown row, and clicking 学生 opens its word page; searching 食べる shows no row (R35.2).
  - The catalogue shows JLPT N5 and jōyō grade 1, each linking to its list page (R36.1).
  - Page 2 of `jlpt-n5` shows the next entries, and clicking one opens its word page (R36.2).
  - Copying `jlpt-n5` gives a device list with the same entries in the same order (R36.3).
  - At 1280 px the home page shows only the seal, the search and the word of the day (R37.1).
  - Text typed on home is still in the top-bar input after searching, in the same DOM node (R37.2).
  - Each top-bar link opens its page or toggle, and the seal opens home (R37.3).
  - 食べる's row shows furigana and numbered senses; at 700 px there is one column (R37.4).
  - A word page has a 680 px reading column with a breadcrumb; a kanji page puts the character beside its table (R37.5).
  - A system set to dark opens dark; picking light survives a reload (R37.6).
  - Picking Burgundy recolours the seal, links and tags, and survives a reload (R37.7).
  - With reduced motion on, no animation runs; Enter during IME composition makes no request (R37.8).
  - A 1,000-entry list exports in under 10 seconds, from click to downloaded file (N4.4).
  - No colour hex, font family or duration outside the token file, by lint rule (N4.6).
- **Acceptance for the phase:** Past searches show on the device, the about page opens from the home page, and a list built from detail pages exports as `.apkg` and CSV and imports back with unmatched rows reported; and the smoke path in D170 passes.
- **Prior art:** The existing page tests beside each page, the lint test for the strings rule, the `@WebMvcTest` tests of the lists controller, the sentences module IT, and the Playwright smoke spec.

## Out of Scope

- Accounts and sync of lists across devices (S22), and synced settings (S16).
- A converter page and normalization endpoints (S37).
- OCR and mastery-map screens (S20).
- A Japanese-language interface (S24).
- Offline use and the mobile apps (S17, S18).
- Server-side search history (X107).
- Hosting the web app (X109, phase 13).
- The front-end container image (phase 06).
- Did-you-mean suggestions (S23).

## Further Notes

- The new POST endpoints follow the existing per-module security chain pattern: CORS allowing POST and Content-Type, and CSRF off, as the services hold no session.
- The cost of parsing very long text is bounded by the one batch lookup of D172.
- Token values are placeholders until tuned after implementation to pass N4.1 (D167).
- The dependency pinning rule applies to `idb` and to the fake IndexedDB package used in tests.
- Detail endpoints return retired entries (D76); search and premade list endpoints do not, so a retired entry shows in a device list but never in results.
