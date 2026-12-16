# japanese-dictionary: Jumppoint

Read this first, every session. It points to the rest; read only what the task needs.

_Last updated: 2026-12-16_

## Next

- **Phase 18: Front-end refinement:** `⬜`, blocked by nothing (10 is done). Closes R38–R42 and checks N4.1, N4.2 and N4.6. See [PLAN.md § 18](PLAN.md#18-front-end-refinement).
- **Next action:** Implement phase 18: `/budhilthijm-skills:implement-phase 18`. Frontier tasks, all ready to start in parallel: [01](phases/18-front-end-refinement/tasks/01-button-styles.md), [02](phases/18-front-end-refinement/tasks/02-tags-and-crimson-kanji.md), [03](phases/18-front-end-refinement/tasks/03-lint-and-drawing-pad-cleanup.md), [04](phases/18-front-end-refinement/tasks/04-entries-table-and-shared-row.md) and [05](phases/18-front-end-refinement/tasks/05-radical-availability-endpoint.md). Then 06 → 07 → 08 → 09. Context: [phases/18-front-end-refinement/phase.md](phases/18-front-end-refinement/phase.md).
- **After that:** 06 (containerized stack) waits for 18, then 13 (deployment) and 14 (production tuning) in order. Nothing runs in parallel.

## Open questions

None blocking.

## Read rules

- **Start of a session:** this file, then the phase it names under Next.
- **What to build:** [REQUIREMENTS.md](REQUIREMENTS.md), only the R/N/D ids the phase lists (grep the id). Never the whole file.
- **Flows:** [flows/INDEX.md](flows/INDEX.md) lists them. Read a flow file only by grepping `docs/flows/` for the phase's R-ids (to-phase-doc does); never whole.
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
| [flows/INDEX.md](flows/INDEX.md) | One line per flow (F-id, kind, file, purpose), or `_None._`; flows in `flows/<kind>-<slug>.md` |
| [VISUAL-IDENTITY.md](VISUAL-IDENTITY.md) | Principles, tokens, layout, how it was picked (≤ 60 lines). Only when it exists |
| `phases/NN-slug/` | One folder per phase: `phase.md` + `tasks/NN-slug.md`. Only `18-front-end-refinement/` exists: phase doc and 9 ready tasks |
