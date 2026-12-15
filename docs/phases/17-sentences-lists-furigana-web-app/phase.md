# Phase 17: Sentences, lists, furigana, JLPT and basic web app

_Written 2026-12-15 · closes R4.1–R4.5, R8.1–R8.4, R9.1–R9.2, R10.1, R1.4, R14.2–R14.4, R14.7, R14.9, R20.1–R20.7, R21.1–R21.3, R24.1–R24.2, R26.1–R26.4, R27.1–R27.8, R28.1–R28.4, R29.1–R29.3 · checks N4.1, N4.2, N4.3, N4.5, N5.3, N5.4, N5.5 · decisions D3, D9, D10, D11, D14, D23, D25, D28, D59, D76, D77, D93, D94, D96, D97, D98, D99, D100, D106, D108, D111, D112, D114, D115, D116, D117, D118, D124, D125, D126, D131, D133, D138, D155, D156, D157, D158, D159, D160, D161, D162, D163 · blocked by: none · status `🟡`_

## Problem Statement

A learner cannot yet look up example sentences, browse premade lists (common words, kanji by grade, JLPT levels), read furigana, or see a word of the day: the dictionary service has no sentences or lists module and no furigana or JLPT data. English search has no exact tier and Japanese search has no token matching, because the Elasticsearch analyzers are missing. There is also no front-end at all, so nothing can be tried by a person. Finally, the updater's retirement and run-schedule behaviour (R27, R28) is built but unverified.

## Solution

One large phase delivers the missing service modules (`sentences`, `lists`), the furigana and JLPT data (two new updater spokes), the field and dial tags, the kuromoji + ICU analyzers, and a temporary React + TypeScript web app in its own folder next to the two existing apps. The web app runs locally only. It lets a learner search, open word, kanji, name and sentence pages, see example sentences, toggle furigana and see the word of the day. The phase also adds integration tests for the untested R27/R28 rows and verifies the rest of R27/R28 in one Docker sitting.

## User Stories

Sentences
1. As a learner, I want to open one sentence by its id and see the Japanese and English text, so that I can read an example (R4.1).
2. As a learner, I want a retired sentence to still open by id, so that a saved link doesn't break (R4.1, D98).
3. As a learner, I want an unknown sentence id to give a clear not-found answer, not a blank page (R4.1).
4. As a learner, I want the raw index words left out of the sentence, so that I only see readable text (R4.1).
5. As a learner, I want the sentences that contain a given headword, paged, so that I can see the word in use (R4.2).
6. As a learner, I want sentences marked as a good example of the word first, then shorter ones, then by id, so that the clearest example comes first (R4.2, D97).
7. As a learner, I want a headword with no sentences to give an empty page, not an error (R4.2).
8. As a learner, I want to search sentences by Japanese or English text, paged, so that I can find a sentence by meaning (R4.3).
9. As a learner, I want retired sentences kept out of text search (R4.3, D131).
10. As a learner, I want a text query that matches nothing to give an empty page (R4.3).
11. As a learner, I want text search to be a little better once the analyzers land, so that English and Japanese matches improve (R4.3, D98, D158).
12. As the search module, I want to use sentences only through `SentencesApi`, so that module boundaries hold (R4.4, D9, D10).
13. As a learner, I want sentences in unified search only when I pick sentences or use `#sentences`, so that the default stays vocabulary and kanji (R4.4, D159).
14. As a learner, I want a sentence's detail to split into words, each linked to its dictionary entry when one matches, so that I can look up any word (R4.5).
15. As a learner, I want words with no dictionary match to show with no link, so that punctuation and particles don't break the page (R4.5).

Lists, JLPT and word of the day
16. As a learner, I want a catalogue of premade lists, so that I can pick one to study (R8.1, D160).
17. As a learner, I want to open one list, paged, by its slug (R8.1, D160, D28).
18. As a learner, I want an unknown list slug to give not-found (R8.1).
19. As a learner, I want lists to be read-only, so that writes get a method-not-allowed answer (R8.1, D11).
20. As a learner, I want lists of common words, of words by part of speech, of expressions and of slang (R8.2).
21. As a learner, I want kanji lists by grade, jōyō, old JLPT and frequency, so that I can study by school level (R8.2).
22. As a learner, I want a word list to carry the same fields as a word search hit, and a kanji list the same as a kanji summary (R8.2, D160).
23. As a learner, I want every entry of a grade list to have that grade, with no wrong entries (R8.2).
24. As a learner, I want subject and dialect lists, so that I can study medicine or Kansai words (R8.3).
25. As the updater, I want to store `<field>` and `<dial>` tags with order columns and keep JMdict order after a re-import (R8.3, R14.3, R29.2, D3, D133).
26. As a learner, I want words by JLPT level from OpenJLPT, so that I can study N5 to N1 (R8.4, D111, D157).
27. As a learner, I want the N5 list to be non-empty with every entry at level 5 (R8.4).
28. As the updater, I want a `jlpt` spoke pinned to an OpenJLPT release and joined on its word id, so that vocab rows carry a level (R14.4, D157, D111).
29. As the updater, I want an OpenJLPT id with no vocab row to be logged and skipped, not to stop the run (R14.4).
30. As a learner, I want one word of the day, common and not retired, the same for everyone on a UTC date (R10.1).
31. As a learner, I want the next UTC day to give a different word, so that the word changes daily (R10.1, D155).
32. As the operator, I want the pick to need no stored state, so that it fits the read-only login (R10.1, D155, D23).

Analyzers
33. As a learner, I want Japanese search to match tokens and kana variants, so that conjugated or variant text still finds the entry (R1.4, R14.2, R29.1, D14, D117).
34. As a learner, I want an English exact gloss to rank first, so that searching `cat` shows entries whose gloss is exactly "cat" first (R1.4).
35. As the updater, I want a keyword subfield on glosses and multi-fields on `vocab` and `example-sentence` (keyword exact, tokenized, edge-ngram prefix) (R14.2, R29.1).
36. As a developer, I want one custom Elasticsearch image with the kuromoji and ICU plugins used by both the compose stack and the integration tests (D158).
37. As the updater, I want the vocab document to carry each sense's POS and misc codes, so that `tags=` can filter (R14.9, R29.3, D124); this is already built, so only its check is re-run.

Furigana
38. As the updater, I want a `furigana` spoke importing JmdictFurigana, pinned to a release, matched to vocab by writing + reading (R14.7, D106, D156).
39. As a learner, I want every common vocab writing with kanji that JmdictFurigana lists to have segments (R14.7).
40. As the updater, I want a JmdictFurigana entry with no vocab match to be logged and skipped (R14.7).
41. As a learner, I want word detail to return furigana segments aligning each kanji run with its kana, so that 食べる shows 食:た and べる (R9.1).
42. As a learner, I want 今日 to be one segment read きょう, not split per kanji (R9.1).
43. As a learner, I want a kana-only word to return segments with no reading, not an error (R9.1, D156).
44. As a learner, I want sentence detail to carry furigana for each kanji word, so that I can read the whole sentence (R9.2).
45. As a learner, I want a word with no stored furigana to show without a reading, not break the sentence (R9.2).

Web app
46. As a learner, I want the search to run only when I press Enter or the button, so that typing sends nothing (R20.1).
47. As a learner, I want results grouped by type and paged (R20.1).
48. As a learner, I want word, kanji, name and sentence pages, each with a URL I can share and that loads directly (R20.2, D161).
49. As a learner, I want a word page to list example sentences, so that I see the word in use (R20.3).
50. As a learner, I want a clear message on an error, and a loading indicator when a response takes over a second (R20.4).
51. As a learner, I want `#words`, `#kanji`, `#names` and `#sentences` in the box to set the type and any other `#tag` to filter (R20.5, D112).
52. As a learner, I want an empty result to explain how my input was read and suggest other types or spellings (R20.6).
53. As a learner, I want a type selector, an Auto | Japanese | English toggle, and a one-click "search as English" after a converted romaji search (R20.7, D112, D116).
54. As a learner, I want buttons for the drawing pad and radical picker beside the box (R20.7, D115).
55. As a learner, I want a radical picker grouped by stroke count, where clicking a result inserts it into the box without searching (R21.1, D115).
56. As a learner, I want a kanji page to draw its stroke order in order (R21.2, D161).
57. As a learner, I want to draw a kanji and see candidates, with no network request while drawing, and click one to insert it (R21.3, D114, D115).
58. As a learner, I want a furigana toggle on word and sentence pages that shows and hides the readings (R24.1).
59. As a learner, I want the word of the day on the home page (R24.2).
60. As a learner, I want each kanji of a word page linked to its kanji page (R26.1).
61. As a learner, I want a kanji page to list common words that use it (R26.2).
62. As a learner, I want a name page to link each of its kanji (R26.3).
63. As a learner, I want a sentence page to link each word to its word page (R26.4).
64. As a keyboard or screen-reader user, I want search, results and lists to work without a mouse, with sufficient contrast and Japanese text marked as Japanese (N4.1).
65. As a learner on a phone, I want no horizontal scroll from 360 px wide, in the latest two versions of Chrome, Firefox, Safari and Edge (N4.2).
66. As a learner, I want the search page interactive within 3 s on a throttled 4G profile (N4.3).
67. As a maintainer, I want every UI string in one place, so that a string outside it fails lint (N4.5).
68. As a learner, I want the web app to run locally against the services, since hosting is deferred (D108, D161, X109).
69. As a maintainer, I want the web app to have its own CLAUDE.md and README (N5.4, D108).
70. As a learner, I want every data source I see listed with its licence once the about page exists, which phase 10 builds; this phase keeps attribution data available (N5.3).
71. As a maintainer, I want features built without Docker marked as unverified until checked (N5.5, D100).

Updater R27 and R28
72. As the operator, I want an entry whose key disappears from a changed file to be retired: its search document deleted and its row marked, kept with its children (R27.1, D131).
73. As the operator, I want a returning key to be un-retired and re-indexed (R27.2).
74. As the operator, I want retirement only at the end of a fully successful changed-file run, never after a failure or a hash-skip (R27.3).
75. As the operator, I want a run that would leave fewer than the guard share (default 0.98) active to retire nothing and log a warning, while its upserts still apply (R27.4).
76. As the operator, I want every changed-file run to log the would-retire count (R27.5).
77. As the operator, I want search deletes to go before the Postgres update, so that a failed update is redone next run (R27.6).
78. As the operator, I want a kanji sub-source that drops a character to delete only its own data, and the row retired once no sub-source has it (R27.7).
79. As the operator, I want a spoke to retire only its own source's rows (R27.8).
80. As the operator, I want a run to start from the cron, the admin API or, in the docker profile, at startup (R28.1).
81. As the operator, I want admin and startup runs to share one background thread so that they queue, with the cron on the scheduler's thread (R28.2).
82. As the operator, I want each feed downloaded, hashed and skipped when its hash is unchanged, otherwise parsed, upserted under stable keys and indexed (R28.3).
83. As the operator, I want the same file run twice to give the same rows (R28.4).

## Implementation Decisions

- **Module shape:** the new `sentences` and `lists` modules copy the vocabulary module's layout: one public API interface plus records, their own security chain and CORS, and no reads of another module's tables; `search` calls them only through their APIs (D9, D10, D25). Paging is page ≥ 0 and size 1–100, errors are ProblemDetail (D28, D93).
- **Read-only:** every new read works under the read-only login, so nothing is written at request time (D23, D155).
- **Sentences:** the by-word search matches the headword through the keyword arrays, ordering good examples first, then shorter, then id (D97). Detail and by-id return retired sentences unchanged and hide raw index words (D98, D76). Text search stays on default analyzers until R14.2 lands, then D98's clause ends (D158). Sentence detail words come from sentence splitting and are linked to vocab by dictionary form (D118).
- **Sentences in unified search:** only when the sentences type is picked or `#sentences` is used; default stays vocabulary + kanji; ranking within the type is by match tier (D159, D112, D125). A sentences type with tags is rejected like any non-vocabulary type (D126).
- **Lists:** slug ids; word lists return the existing vocab candidate shape and kanji lists the kanji summary shape, both paged (D160, D11). Word-of-the-day is the hash of the UTC date mod the count of common, non-retired words over a stable order (D155).
- **JLPT and field/dial:** `jlpt` spoke fills a `jlpt` column through one new migration, with the OpenJLPT release pinned; field and dial tags are stored with order columns (R14.3) by another migration; migrations are added, never edited (D157, D111, D133, D3). Updater changes land in the updater first (D96, D138).
- **Furigana:** a table keyed by (writing, reading) with ordered segment rows, served as text with a nullable reading; sentence furigana is computed by lookup from the sentence's word segments and is not stored; JmdictFurigana is pinned to a release (D156, D106).
- **Analyzers:** a custom Elasticsearch image adds kuromoji and ICU to the same server version, used by the compose stack and the tests; the mapping adds the multi-fields and the gloss keyword subfield and needs a re-import (D158, D14, D117).
- **Web app:** its own folder in this monorepo, running locally only, with Vite, React Router, an API base setting and client routes; stroke order is drawn as SVG and KanjiCanvas is vendored (D108, D161, D114, D115). Strings live in one file (N4.5). Search runs only on Enter or button (R20.1).
- **Verification of R27/R28:** gap tests for R27.3, R27.5, R27.6 and R28.1–R28.3; the other rows are checked in one Docker run (D163, D100).
- **Seed data:** new seed content (sentences, furigana, JLPT, field and dial) means regenerating the seed from a full load (D59, D77).

## Testing Decisions

- **Seam:** five seams, as confirmed. (1) Services `*ModuleIT` through the web layer on seed data (D99, D93). (2) Updater `*ModuleIT` for the `furigana` and `jlpt` spokes and the field/dial tags. (3) Updater gap ITs for R27/R28 (D163). (4) Web app component tests (Vitest, React Testing Library, MSW, axe) plus one Playwright smoke test against the compose stack (D162). (5) The module-structure check (`verify()`) (D9).
- **Fixtures:** the seed data regenerated from a full load (D59), including seed sentence 170682; small copies of real JmdictFurigana and OpenJLPT entries (D77); mocked API responses for the web app; the compose stack for the smoke test.
- **Checks:**
  - R4.1: seed sentence 170682 returns 200; an unknown id returns 404.
  - R4.2: `word=食べる` returns only sentences listing 食べる, the seed good-example sentence first.
  - R4.3: `q=eat` returns sentences whose English contains "eat".
  - R4.4: the module-structure check passes and `search` uses only `SentencesApi`.
  - R4.5: every dictionary-word segment of sentence 170682 carries an entry id.
  - R8.1: an unknown list slug returns 404.
  - R8.2: every entry in "jōyō grade 1" has grade 1.
  - R8.3 with R14.3/R29.2 (one check): `field=medicine` lists only words tagged with it, and rows exist after a re-import in JMdict order.
  - R8.4: the N5 list is non-empty and every entry has level 5.
  - R14.4: vocab rows carry a JLPT level and an id with no vocab row is logged and skipped.
  - R9.1: 食べる gives 食:た and べる; 今日 gives one segment きょう.
  - R9.2: every kanji run in the sentence has a reading segment.
  - R14.7: every common vocab writing with kanji that JmdictFurigana lists has segments.
  - R10.1: two calls on one day return the same entry; the next day returns another.
  - R1.4 and R14.2/R29.1 (one check): the mapping has the fields and an exact gloss query matches; `q=cat` ranks an exact "cat" gloss first.
  - R14.9/R29.3 (one check): after re-import a vocab document carries POS and misc codes (already `✅`; re-run only).
  - R20.1: typing makes no request; Enter on `taberu` shows 食べる first.
  - R20.2: each detail type has a shareable URL that loads directly.
  - R20.3: the 食べる page lists sentences containing it.
  - R20.4: a forced 500 shows an error message; a response delayed over 1 s shows a loading indicator.
  - R20.5: `食べる #sentences` sends `types=sentences`; `#slang やば` sends `tags=slang`.
  - R20.6: `tabenakatta` with no results shows how it was read.
  - R20.7: picking Names sends `types=names`; picking English sends `lang=en`; a converted romaji search offers "search as English".
  - R21.1: picking 化 and 木 shows 休 and 体, and clicking 休 puts it in the box without searching.
  - R21.2: the strokes draw in order.
  - R21.3: drawing 猫 lists 猫 among the first 10 candidates and makes no network request.
  - R24.1: toggling hides and shows readings.
  - R24.2: the home page shows the day's word.
  - R26.1 to R26.4: 日本語 links 日, 本, 語; 猫's page lists 猫; 田中 links 田 and 中; clicking 食べ in sentence 170682 opens 食べる.
  - N4.1: axe reports no violations at AA and the pages work by keyboard. N4.2 and N4.3: manual checks at 360 px and throttled 4G (D162). N4.5: the strings lint rule fails on a literal outside the strings file. N5.3: attribution data lists each source with its licence. N5.4: the new folder has CLAUDE.md, README and docs within budget. N5.5: unverified rows stay `🔵`.
  - R27.4 (stated): a file leaving under 98% active retires nothing and logs a WARN. R28.4 (stated): the same file run twice gives the same rows.
  - R27.1, R27.2, R27.7, R27.8: existing retirement ITs count as their verification, re-run.
  - R27.3, R27.5, R27.6, R28.1, R28.2, R28.3: no criterion is stated, so each check is derived from the row's text: a failed run and a hash-skip retire nothing; the would-retire count is logged; the search delete precedes the Postgres update; the three run starts work; admin and startup runs queue; an unchanged hash skips a feed.
- **Acceptance for the phase:** `SentencesModuleIT`, `ListsModuleIT` and the furigana IT pass on seed data, R27 and R28 pass their acceptance checks, and in the web app a learner can search `taberu` and open 食べる with example sentences, the furigana toggle and the word of the day (the Playwright smoke test).
- **Prior art:** the services `VocabularyModuleIT`, `KanjiModuleIT`, `NamesModuleIT` and `SearchModuleIT` on the shared integration base; the updater's per-spoke `*ModuleIT`s, the retirement guard test and the Tatoeba retirement tests.

## Out of Scope

- Hosting the web app: deferred; phase 13 holds deployment (X109).
- History and about page, including the full licence list: phase 10 (R22.1, R25.1).
- User lists, import and export in the front-end: phase 11.
- The containerized stack beyond the ES image: phase 06.
- Accounts and syncing lists across devices: Stretch (D94).

## Further Notes

- **Size:** this phase is very large. Natural slices are sentences, lists/JLPT/word of the day, analyzers, furigana, the web app, and R27/R28 verification.
- **In-phase order:** R4.5 before R9.2, R14.7 before R9.1, R14.2 before R1.4, R14.4 before R8.4, R14.3 before R8.3, R4.4 before R20.3, R10.1 before R24.2.
- **Seed regeneration** (D59) blocks the integration tests that need the new data; Docker-less work stays `🔵` until a Docker sitting (D100).
- **Duplicates:** R14.2/R29.1, R14.3/R29.2 and R14.9/R29.3 are one piece of work each, with one check each.
- **Stale notes to clear on build:** R4.5's and R26.2's "needs" notes and the PLAN's mention of a separate repo for the web app.
