# japanese-dictionary-services: Plan

Ordered phases of R-ids from [REQUIREMENTS.md](REQUIREMENTS.md). No task text here; tasks live in `phases/NN-slug/tasks/`.

_Last updated: 2026-12-14_

## Phases

| # | Phase | R-ids | N-ids checked here | Blocked by | Status |
|---|---|---|---|---|---|
| 00 | Done before this plan | R1.1–R1.3, R2, R3.1, R11, R12.1–R12.5, R13.1, R14.5 | N1.3, N1.4, N2.5 | none | `✅` |
| 01 | Name search and integration tests | R3.2, R14.1, R14.8 | N1.5 | none | `✅` |
| 02 | Normalization and parsing | R5.1–R5.4, R6.1–R6.4 | none | none | `✅` |
| 03 | Search and ranking | R7.1–R7.7, R1.5, R2.5, R14.6 | none | 02 | `✅` |
| 04 | Sentences | R4.1–R4.5 | none | 02 | `⬜` |
| 05 | Lists and word of the day | R8.1–R8.3, R14.3, R10.1 | none | 02 | `⬜` |
| 06 | Containerized stack | R15.1 | N1.8, N1.1, N1.2 | 01, 05, 07, 08, 09, 11, 12 | `⬜` |
| 07 | Japanese analyzers | R14.2, R1.4 | none | 01 | `⬜` |
| 08 | Furigana | R14.7, R9.1–R9.2 | none | 04 | `⬜` |
| 09 | JLPT lists | R14.4, R8.4 | none | 05 | `⬜` |
| 10 | Front-end: search and pages | R20.1–R20.7, R21.1–R21.3, R22.1, R25.1, R26.1–R26.4 | N4.1, N4.2, N4.3, N4.5, N5.3, N5.4, N5.5 | 03, 04 | `⬜` |
| 11 | Front-end: lists, import, export | R17.1–R17.6, R18.1–R18.2, R19.1–R19.3, R23.2–R23.3 | N4.4 | 10 | `⬜` |
| 12 | Front-end: learning extras | R24.1–R24.2 | none | 05, 08, 10 | `⬜` |
| 13 | Deployment | R15.2–R15.6, R13.2, R12.6 | N1.6, N1.7, N2.2, N2.3, N2.4, N2.6, N5.2 | 06 | `⬜` |
| 14 | Production tuning | R12.7, R13.3 | N2.1, N5.1, N5.6 | 13 | `⬜` |

**Parallel:** 01 and 07 are Docker-only and run beside 02–05 on a Docker machine. After 02, phases 03, 04 and 05 run side by side; only 04's task that adds sentences to search waits for 03 to be merged (D101). Once 03 and 04 are done, 10 can start; once 04 is done, 08; once 05 is done, 09. 11 and 12 follow 10 and can run side by side. 06 waits for every build phase, then 13 and 14 run in order.

## 03: Search and ranking

- **Closes:** R7.1–R7.7 (`search`: unified endpoint, flow, ranking, no retired, tag filter, input report, `lang`), R1.5 (words using this kanji), R2.5 (kanji text search), R14.6 (X10: POS and misc as JMdict codes, updater `jmdict`), R14.9 (X13: those codes on the ES `vocab` document).
- **Why here:** Runs beside 04 and 05 after 02 (D101); needs 02's APIs. R7.5 needs X10, so X10 is built here first in the updater (D96).
- **Done when:** `GET /api/v1/search?q=tabenakatta` ranks 食べる first, checked by `SearchModuleIT` on seed data.
- **Phase doc:** [phases/03-search-and-ranking/phase.md](phases/03-search-and-ranking/phase.md)

## 04: Sentences

- **Closes:** R4.1–R4.5 (`sentences`: detail, word search, text search, `SentencesApi`, segments), added to search.
- **Why here:** Runs beside 03 and 05 after 02 (D101). R4.5 needs `ParsingApi` (02). Its last task adds sentences to unified search, so that task waits for 03 to be merged. R4.2 needs X12, which the updater has verified.
- **Done when:** `SentencesModuleIT` is green, with seed sentence 170682 returned for `word=食べる` in D97's order.
- **Phase doc:** not written yet

## 05: Lists and word of the day

- **Closes:** R8.1–R8.3 (`lists`: catalogue, lists from current data, subject and dialect lists), R14.3 (X3: `<field>` and `<dial>` tags, updater `jmdict`), R10.1 (word of the day).
- **Why here:** Runs beside 03 and 04 after 02 (D101). R8.3 needs X3, built here first in the updater (D96).
- **Done when:** `ListsModuleIT` is green for the catalogue, a subject list, a dialect list and word of the day.
- **Phase doc:** not written yet

## 06: Containerized stack

- **Closes:** R15.1 (container images, CI runs `./mvnw verify` first); checks N1.8 (containerized e2e) and N1.1–N1.2 (timing on the full load).
- **Why here:** The last build step (D101), widened to the whole app: it runs once every build phase is done, so the e2e run covers the dictionary service, the updater and the front-end. No R row asks for a front-end image yet (R15.1 says "each backend"). Deployment (13) waits for it.
- **Done when:** the dictionary service, updater and front-end each run from their image, and the e2e suite passes against the composed stack on seed data.
- **Phase doc:** not written yet

## 07: Japanese analyzers

- **Closes:** R14.2 (X2: kuromoji + ICU multi-fields and a `glosses` keyword subfield, updater `jmdict`, `tatoeba`), R1.4 (Japanese token and kana-variant matching, exact English tier).
- **Why here:** Docker-only work, like 01: it needs an ES image with the plugins and a re-index. It lifts R1.4's block and R4.3's match quality, but nothing waits on it.
- **Done when:** `VocabularyModuleIT` on the re-indexed seed data finds a kana-variant spelling and ranks an exact English gloss first.
- **Phase doc:** not written yet

## 08: Furigana

- **Closes:** R14.7 (new updater spoke `furigana`: JmdictFurigana), R9.1–R9.2 (furigana segments on vocabulary and sentence detail).
- **Why here:** The source is JmdictFurigana (D106). R9.2 needs sentence detail (04).
- **Done when:** vocabulary detail for 1358280 (食べる) returns aligned furigana segments in an IT on seed data.
- **Phase doc:** not written yet

## 09: JLPT lists

- **Closes:** R14.4 (X6: new updater spoke for word-level JLPT), R8.4 (words by JLPT level).
- **Why here:** The source is OpenJLPT (D111). It extends 05's lists module.
- **Done when:** `GET /api/v1/lists/{id}` for a JLPT level returns its words in an IT on seed data.
- **Phase doc:** not written yet

## 10: Front-end: search and pages

- **Closes:** R20.1–R20.7 (search box, detail pages, example sentences, error states, `#tag`, empty result, type selector and language toggle), R21.1–R21.3 (radical picker, stroke order, drawing pad), R22.1 (search history), R25.1 (about page), R26.1–R26.4 (cross-links).
- **Why here:** Next.js on S3 + CloudFront (D108); waits on the new front-end repo. Needs unified search (03) and sentences (04). Lists (11) and extras (12) build on its pages.
- **Done when:** a learner can search `taberu`, open 食べる, follow a kanji link and see example sentences, against the local service.
- **Phase doc:** not written yet

## 11: Front-end: lists, import, export

- **Closes:** R17.1–R17.6 (device lists in IndexedDB), R18.1–R18.2 (Anki, CSV, TSV export), R19.1–R19.3 (import), R23.2–R23.3 (lists UI).
- **Why here:** Adds to 10's detail pages; needs only the dictionary API that 10 already uses (D94).
- **Done when:** a list is built from detail pages, exported as `.apkg` and CSV, and imported back with unmatched rows reported.
- **Phase doc:** not written yet

## 12: Front-end: learning extras

- **Closes:** R24.1 (furigana toggle), R24.2 (word of the day on the home page).
- **Why here:** Needs furigana (08), word of the day (05) and 10's pages.
- **Done when:** word and sentence pages show furigana that toggles off, and the home page shows the day's word.
- **Phase doc:** not written yet

## 13: Deployment

- **Closes:** R15.2–R15.6 (one updater instance, secrets, read-only DB and ES keys, memory sizing, network rules), R13.2 (Cognito admin tokens), R12.6 (a feed never runs twice at once).
- **Why here:** After the whole-app containerized e2e (06), as O4 asks. Waits on O4 (hosting), O16 (observability, for N2.4 and N2.6) and O19 (rate limits, for N5.2).
- **Done when:** the deployed front-end answers a search through the deployed service, and the deployed updater finishes a full load.
- **Phase doc:** not written yet

## 14: Production tuning

- **Closes:** R12.7 (retire guards tuned from real releases), R13.3 (dev token and stub decoder removed).
- **Why here:** Needs real upstream releases and a month of production (13) for its checks.
- **Done when:** a month in production meets N2.1, N5.1 and N5.6, with retire guards set from logged counts.
- **Phase doc:** not written yet

## Not planned

Stretch S1–S28 wait in [REQUIREMENTS.md](REQUIREMENTS.md#stretch). Each one gets a phase only through `amend` moving it to In-Scope:
- S2 and S23 would join `search`'s phases.
- S8–S12, S25 and S28 are updater work, after 13.
- S22 (accounts and sync) brings S16 and the user service.
- S17–S18 are the mobile app.
- The rest wait on a data source (S5, S7, S21) or on S3, S4 and S6 for their UIs (S20).
