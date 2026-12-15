# japanese-dictionary: Plan

Ordered phases of R-ids from [REQUIREMENTS.md](REQUIREMENTS.md). No task text here; tasks live in `phases/NN-slug/tasks/`.

_Last updated: 2026-12-15_

## Phases

| # | Phase | R-ids | N-ids checked here | Blocked by | Status |
|---|---|---|---|---|---|
| 00 | Done before this plan | R1.1–R1.3, R2, R3.1, R11, R12.1–R12.5, R13.1, R14.5 | N1.3, N1.4, N2.5 | none | `✅` |
| 01 | Name search and integration tests | R3.2, R14.1, R14.8 | N1.5 | none | `✅` |
| 02 | Normalization and parsing | R5.1–R5.4, R6.1–R6.4 | none | none | `✅` |
| 03 | Search and ranking | R7.1–R7.7, R1.5, R2.5, R14.6 | none | 02 | `✅` |
| 06 | Containerized stack | R15.1 | N1.8, N1.1, N1.2 | 01, 11, 17 | `⬜` |
| 10 | Front-end: history and about | R22.1, R25.1 | none | 17 | `⬜` |
| 11 | Front-end: lists, import, export | R17.1–R17.6, R18.1–R18.2, R19.1–R19.3, R23.2–R23.3 | N4.4 | 17 | `⬜` |
| 13 | Deployment | R15.2–R15.6, R13.2, R12.6 | N1.6, N1.7, N2.2, N2.3, N2.4, N2.6, N5.2 | 06 | `⬜` |
| 14 | Production tuning | R12.7, R13.3 | N2.1, N5.1, N5.6 | 13 | `⬜` |
| 17 | Sentences, lists, furigana, JLPT and basic web app | R4.1–R4.5, R8.1–R8.4, R9.1–R9.2, R10.1, R1.4, R14.2–R14.4, R14.7, R14.9, R20.1–R20.7, R21.1–R21.3, R24.1–R24.2, R26.1–R26.4, R27.1–R27.8, R28.1–R28.4, R29.1–R29.3 | N4.1, N4.2, N4.3, N4.5, N5.3, N5.4, N5.5 | none | `✅` |

**Parallel:** 00–03 are done, so 17 starts now. Once 17 is done, 10 and 11 can run in parallel. 06 waits for 11 and 17, then 13 and 14 run in order.

## 06: Containerized stack

- **Closes:** R15.1 (container images, CI runs `./mvnw verify` first); checks N1.8 (containerized e2e) and N1.1–N1.2 (timing on the full load).
- **Why here:** The last build step (D101), widened to the whole app: it runs once every build phase is done, so the e2e run covers the dictionary service, the updater and the front-end. No R row asks for a front-end image yet (R15.1 says "each backend"). Deployment (13) waits for it.
- **Done when:** the dictionary service, updater and front-end each run from their image, and the e2e suite passes against the composed stack on seed data.
- **Phase doc:** not written yet

## 10: Front-end: history and about

- **Closes:** R22.1 (search history on the device), R25.1 (about page).
- **Why here:** Adds to 17's web app pages; its other R-ids moved to 17.
- **Done when:** a learner's past searches show on the device and the about page is reachable from the home page.
- **Phase doc:** not written yet

## 11: Front-end: lists, import, export

- **Closes:** R17.1–R17.6 (device lists in IndexedDB), R18.1–R18.2 (Anki, CSV, TSV export), R19.1–R19.3 (import), R23.2–R23.3 (lists UI).
- **Why here:** Adds to 17's detail pages; needs only the dictionary API that 17's web app already uses (D94).
- **Done when:** a list is built from detail pages, exported as `.apkg` and CSV, and imported back with unmatched rows reported.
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

## 17: Sentences, lists, furigana, JLPT and basic web app

- **Closes:** R4.1–R4.5 (sentences), R8.1–R8.4 (lists, JLPT), R9.1–R9.2 (furigana), R10.1 (word of the day), R1.4 and R14.2 (analyzers), R14.3 (field and dial tags), R14.4 (JLPT spoke), R14.7 (furigana spoke), R14.9 (done, duplicate of R29.3), R20.1–R20.7, R21.1–R21.3, R26.1–R26.4 (search, detail, kanji tools, cross-links), R24.1–R24.2 (furigana toggle, word of the day), R27.1–R27.8 and R28.1–R28.4 (built, to verify), R29.1–R29.3 (data needs).
- **Why here:** The user chose one phase. Old phases 04, 05, 07, 08, 09, 12 and the unstarted 15 (no folder or tasks) are folded in, which merges the R29.1/R14.2 and R29.2/R14.3 duplicates. The front-end is a temporary React + TypeScript app in a new japanese-dictionary-webapp folder in this monorepo (D108). R27 and R28 lost their phase in the merge. In-phase order: R4.5 before R9.2, R14.7 before R9.1, R14.2 before R1.4, R14.4 before R8.4, R14.3 before R8.3, R4.4 before R20.3, R10.1 before R24.2.
- **Done when:** `SentencesModuleIT`, `ListsModuleIT` and the furigana IT pass on seed data, R27 and R28 pass their acceptance checks, and in japanese-dictionary-webapp a learner can search `taberu` and open 食べる with example sentences, the furigana toggle and word of the day.
- **Phase doc:** [phases/17-sentences-lists-furigana-web-app/phase.md](phases/17-sentences-lists-furigana-web-app/phase.md)

## Not planned

Stretch S1–S28 wait in [REQUIREMENTS.md](REQUIREMENTS.md#stretch). Each one gets a phase only through `amend` moving it to In-Scope:
- S2 and S23 would join `search`'s phases.
- S8–S12, S25 and S28 are updater work, after 13.
- S22 (accounts and sync) brings S16 and the user service.
- S17–S18 are the mobile app.
- The rest wait on a data source (S5, S7, S21) or on S3, S4 and S6 for their UIs (S20).

S29 (word-level JLPT source) waits on the dictionary service choosing a list (its O3); it gets a phase then.
