# japanese-dictionary: Jumppoint

Read this first, every session. It points to the rest; read only what the task needs.

_Last updated: 2026-12-16_

## Next

- **Phase 18: Front-end refinement:** `✅` built, not yet reviewed or archived. All 26 tasks are `✅`. It reaches main through a PR from `phase/18-front-end-refinement` opened before the review; the review runs on main after that PR merges. Closes R37.3, R38–R45 and checks N4.1, N4.2 and N4.6; decisions up to D214. See [PLAN.md § 18](PLAN.md#18-front-end-refinement) and [phase.md](phases/18-front-end-refinement/phase.md).
- **Next action:** Run the phase review next: `/budhilthijm-skills:review-phase 18` (spec and standards; the phase folder is still live). Known items for the review: the DrawingPad and ImportMatch tests failed intermittently under load (R42.3 promised a stable DrawingPad test); stale Burgundy mentions may remain in docs; task 26 darkened light-mode `--quiet` from `#8a7c7c` to `#7a6d6d` for N4.1 contrast without a D-id. After the review: one fix pass, a re-review, archive phase 18, and update this file.
- **After that:** 06 (containerized stack), then 13 (deployment) and 14 (production tuning), as before. Nothing runs in parallel.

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
| `phases/NN-slug/` | One folder per phase: `phase.md` + `tasks/NN-slug.md`. Only `18-front-end-refinement/` exists: phase doc and 25 tasks, 23 done, 24 and 25 in progress |
