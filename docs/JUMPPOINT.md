# japanese-dictionary-services: Jumppoint

Read this first, every session. It points to the rest; read only what the task needs.

_Last updated: 2026-12-14_

## Next

- **Phase 03: Search and ranking:** `⬜`, blocked by nothing (02 is `✅`). Closes R7.1–R7.7, R1.5, R2.5, R14.6. See [PLAN.md § 03](PLAN.md#03-search-and-ranking).
- **Next action:** run `/budhilthijm-skills:implement-phase 03`. Eight tasks are `⬜`; the frontier is 01 [tag codes](phases/03-search-and-ranking/tasks/01-tag-codes.md) (updater X10 first, D96), 02 [kanji text search](phases/03-search-and-ranking/tasks/02-kanji-text-search.md), 03 [words using kanji](phases/03-search-and-ranking/tasks/03-words-using-kanji.md) and 04 [ranking comparator](phases/03-search-and-ranking/tasks/04-ranking-comparator.md). Context: [phases/03-search-and-ranking/phase.md](phases/03-search-and-ranking/phase.md).
- **After that:** phases 04 and 05 are also unblocked and can run beside 03 in other windows, each needing `to-phase-doc` first; only 04's task that adds sentences to search waits for 03 to be merged (D101). Phase 07 (Docker-only) can run beside them on a Docker machine. Once 03 and 04 are done, 10 can start; once 04 is done, 08; once 05 is done, 09.

## Open questions

None blocking.

## Read rules

- **Start of a session:** this file, then the phase it names under Next.
- **What to build:** [REQUIREMENTS.md](REQUIREMENTS.md), only the R/N/D ids the phase lists (grep the id). Never the whole file.
- **Order and dependencies:** [PLAN.md](PLAN.md), only the current phase's section.
- **Terms:** [GLOSSARY.md](GLOSSARY.md) when writing phase docs or tasks.
- **The why behind a decision, or anything from the past:** [HISTORY.md](HISTORY.md), by grep only. Never opened by default.

## Update rules

| When this happens | Update |
|---|---|
| A requirement or decision is added or changed | REQUIREMENTS.md (next free id; ids never change), why + old text appended to HISTORY.md |
| A new term appears | GLOSSARY.md |
| Phases or their order change | PLAN.md |
| A task is claimed or finished, or a row is built | Status tags in the task file, REQUIREMENTS.md and PLAN.md |
| A phase is done | Archive it: summary to HISTORY.md, confirmed, then delete its `phases/NN-slug/` folder |
| A session ends | This file's "Next" |

Bump `_Last updated_` in each doc you change.

## The docs

| File | Holds |
|---|---|
| [JUMPPOINT.md](JUMPPOINT.md) | This file: next step, open questions, read/update rules, doc index (≤ 100 lines) |
| [REQUIREMENTS.md](REQUIREMENTS.md) | Summary, In-Scope R, Stretch S, Out-of-Scope X, Non-functional N, Decisions D, Open Questions O |
| [PLAN.md](PLAN.md) | Ordered phases of R-ids with dependencies and status (≤ 150 lines) |
| [GLOSSARY.md](GLOSSARY.md) | Domain terms |
| [HISTORY.md](HISTORY.md) | Append-only: decision reasons, superseded text, finished phases |
| `phases/NN-slug/` | One folder per phase: `phase.md` + `tasks/NN-slug.md`. Only 03 has a folder: phase doc and 8 tasks, all `⬜`. 00–02 are archived; 04 and 05 have no phase doc yet |
