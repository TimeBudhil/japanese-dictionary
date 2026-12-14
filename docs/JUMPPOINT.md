# japanese-dictionary-services: Jumppoint

Read this first, every session. It points to the rest; read only what the task needs.

_Last updated: 2026-12-14_

## Next

- **Phase 04: Sentences:** `⬜`, blocked by nothing (02 is `✅`). R4.1–R4.5. See [PLAN.md § 04](PLAN.md#04-sentences). It has no phase doc yet. Phase 03 (Search and ranking) is `✅`, built, reviewed, archived and merged to main together with the updater branch `x13-vocab-tag-codes`.
- **Next action:** (1) Prototype the front-ends (with the `prototype` or `wireframe` skill). (2) Identify which modules have yet to be completed and reorganize [PLAN.md](PLAN.md) (with `to-plan`).
- **After that:** phase 05 is unblocked too and can run beside 04 (each needs `to-phase-doc` first). Phase 07 (Docker-only) can run on a Docker machine. Phase 10 (front-end) is unblocked once 04 is done (03 is done); once 04 is done, 08; once 05 is done, 09.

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
| `phases/NN-slug/` | One folder per phase: `phase.md` + `tasks/NN-slug.md`. No live phase folders: 00–03 are archived; 04 and 05 have no phase doc yet |
