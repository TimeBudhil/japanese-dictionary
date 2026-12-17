# japanese-dictionary: Plan

Ordered phases of R-ids from [REQUIREMENTS.md](REQUIREMENTS.md). No task text here; tasks live in `phases/NN-slug/tasks/`.

_Last updated: 2026-12-16_

## Phases

| # | Phase | R-ids | N-ids checked here | Blocked by | Status |
|---|---|---|---|---|---|
| 00 | Done before this plan | R1.1–R1.3, R2, R3.1, R11, R12.1–R12.5, R13.1, R14.5 | N1.3, N1.4, N2.5 | none | `✅` |
| 01 | Name search and integration tests | R3.2, R14.1, R14.8 | N1.5 | none | `✅` |
| 02 | Normalization and parsing | R5.1–R5.4, R6.1–R6.4 | none | none | `✅` |
| 03 | Search and ranking | R7.1–R7.7, R1.5, R2.5, R14.6 | none | 02 | `✅` |
| 06 | Containerized stack | R15.1 | N1.8, N1.1, N1.2 | 01, 10, 17, 18 | `⬜` |
| 10 | Front-end: history, about, lists, import, export | R22.1, R25.1, R17.1–R17.6, R18.1–R18.2, R19.1–R19.3, R23.2–R23.3, R35.1–R35.2, R36.1–R36.3, R37.1–R37.8 | N4.4, N4.6 | 17 | `✅` |
| 13 | Deployment | R15.2–R15.6, R13.2, R12.6 | N1.6, N1.7, N2.2, N2.3, N2.4, N2.6, N5.2 | 06 | `⬜` |
| 14 | Production tuning | R12.7, R13.3 | N2.1, N5.1, N5.6 | 13 | `⬜` |
| 17 | Sentences, lists, furigana, JLPT and basic web app | R4.1–R4.5, R8.1–R8.4, R9.1–R9.2, R10.1, R1.4, R14.2–R14.4, R14.7, R14.9, R20.1–R20.7, R21.1–R21.3, R24.1–R24.2, R26.1–R26.4, R27.1–R27.8, R28.1–R28.4, R29.1–R29.3 | N4.1, N4.2, N4.3, N4.5, N5.3, N5.4, N5.5 | none | `✅` |
| 18 | Front-end refinement | R38–R45 | N4.1, N4.2, N4.6 | 10 | `🟡` |

**Parallel:** 00–03, 10 and 17 are done, so 18 starts now. 06 waits for 18, then 13 and 14 run in order. Nothing runs in parallel.

## 18: Front-end refinement

- **Closes:** R38 (search tool popovers: drawing pad, radical picker and options under the search input), R39 (radical picker matches: More, stroke groups, grey-out), R40 (`kanji` radical combination endpoint, was S1), R41 (prototype styling: buttons, paper, tags, popovers, crimson kanji), R42 (phase-10 leftovers: token lint, per-type table, DrawingPad test sleep), R43 (top bar and navigation: centred search, icon toggles, menu icon below 960 px), R44 (results type filter chips and the mobile kanji strip, active-chip marking R44.3), R45 (history and lists pages as rows, R45.1–R45.2); R39.4 (wide picker popover, matches above, row per stroke count) under R39; R43.5 (nav links as ink `.btn-text`) under R43; the palette menu of six Wada combinations (R37.7, R43.2) and the Wada credit (R25.1); R38.7 (spaced, wrapping candidate and match buttons) under R38; re-checks N4.1 and N4.2 on the popovers and N4.6's lint.
- **Why here:** The front-end should be finished before it is containerized and deployed, so 06 waits for it. R40 is its only backend work and R39.3 needs it. R37.1 (reworded, `🟡`) sits in frozen phase 10; R38.1 builds it, and it flips to `✅` with 18.
- **Done when:** on home and in the top bar, at 1280 px and 360 px, each tool popover overlays the page without moving it; picking 化 + 木 shows 休 under 6 and 体 under 7 with non-combining radicals greyed; no page shows a browser-default button; the token lint fails on an inline style; at 960 px and wider the search is centred in the top bar; below 960 px the links sit behind the menu icon; the filter chips and the type selector stay in sync.
- **Phase doc:** [phases/18-front-end-refinement/phase.md](phases/18-front-end-refinement/phase.md) · [25 tasks](phases/18-front-end-refinement/tasks/)

## 06: Containerized stack

- **Closes:** R15.1 (container images, CI runs `./mvnw verify` first); checks N1.8 (containerized e2e) and N1.1–N1.2 (timing on the full load).
- **Why here:** The last build step (D101), widened to the whole app: it runs once every build phase is done, so the e2e run covers the dictionary service, the updater and the front-end. No R row asks for a front-end image yet (R15.1 says "each backend"). Deployment (13) waits for it.
- **Done when:** the dictionary service, updater and front-end each run from their image, and the e2e suite passes against the composed stack on seed data.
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

Stretch S2–S28, S37 and S38 wait in [REQUIREMENTS.md](REQUIREMENTS.md#stretch). Each one gets a phase only through `amend` moving it to In-Scope:
- S37 and S23 would join `search`'s phases.
- S8–S12, S25 and S28 are updater work, after 13.
- S22 (accounts and sync) brings S16 and the user service.
- S17–S18 are the mobile app.
- S38 (keyboard shortcuts for the search tools) would join a later front-end phase.
- The rest wait on a data source (S5, S7, S21) or on S3, S4 and S6 for their UIs (S20).

S29 (word-level JLPT source) waits on the dictionary service choosing a list (its O3); it gets a phase then.
