# japanese-dictionary: Jumppoint

Read this first, every session. It points to the rest; read only what the task needs.

_Last updated: 2026-12-16_

## Next

- **Phase 10: Front-end: history, about, lists, import, export:** `⬜`, blocked by nothing (phase 17 is `✅` and archived). Closes R22.1, R25.1, R17.1–R17.6, R18.1–R18.2, R19.1–R19.3, R23.2–R23.3. The whole working front-end and the visual identity have no R-ids yet and join once grill-requirements adds them. Phase 10 must apply D164 (the "Focus" look with Ink's seal and serif font), described in [VISUAL-IDENTITY.md](VISUAL-IDENTITY.md). See [PLAN.md § 10](PLAN.md#10-front-end-history-about-lists-import-export).
- **Next action:** `/budhilthijm-skills:to-phase-doc 10` to write phase 10's phase doc. The visual-identity prototype is done (D164). No phase doc yet (`docs/phases/` does not exist).
- **After that:** Phase 06 (containerized stack) waits for 10; then 13 (deployment) and 14 (production tuning) run in order. No phases run in parallel.

## Open questions

None blocking.

## Read rules

- **Start of a session:** this file, then the phase it names under Next.
- **What to build:** [REQUIREMENTS.md](REQUIREMENTS.md), only the R/N/D ids the phase lists (grep the id). Never the whole file.
- **Flows:** [flows/INDEX.md](flows/INDEX.md) lists them. Read a flow file only by grepping `docs/flows/` for the phase's R-ids (to-phase-doc does); never whole.
- **Order and dependencies:** [PLAN.md](PLAN.md), only the current phase's section.
- **Visual identity:** [VISUAL-IDENTITY.md](VISUAL-IDENTITY.md), read by to-phase-doc, whole, for phases that touch UI.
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
| [VISUAL-IDENTITY.md](VISUAL-IDENTITY.md) | Principles, tokens, layout of the picked look (D164) (≤ 60 lines) |
| `phases/NN-slug/` | One folder per phase: `phase.md` + `tasks/NN-slug.md`. No phase folders exist now (phase 17 is archived) |
