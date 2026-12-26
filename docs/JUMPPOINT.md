# japanese-dictionary: Jumppoint

Read this first, every session. It points to the rest; read only what the task needs.

_Last updated: 2026-12-25_

## Next

- **The next phase (D217), not yet in PLAN:** no number, phase doc or tasks yet; it comes before phase 06 and is blocked by O22, O23 and O24.
- **Phase 06: Containerized stack:** `⬜`, waits for the new phase (D217). Closes R15.1. See [PLAN.md § 06](PLAN.md#06-containerized-stack).
- **Next action:** prototyping: build three prototypes before the next phase (D222), in this order (the order is an AI-generated suggestion):
  1. Sentence word picker (O23; R35.2, R35.3), works like jisho, styled like the current app: `/budhilthijm-skills:prototype sentence word picker (O23; R35.2, R35.3): works like jisho, styled like the current app`
  2. Dropdown menu (O22): `/budhilthijm-skills:prototype dropdown menu (O22): Search as default and home page, History, Lists, About`
  3. Reader, EPUB only (O24; R46): `/budhilthijm-skills:prototype reader, EPUB only (O24; R46), including adding and removing books`
- **Alternatives (AI-generated suggestions):**
  - Settle an open question without a prototype: `/budhilthijm-skills:amend O23 <answer>`
  - Sketch the three in greyscale first: `/budhilthijm-skills:wireframe sentence word picker, dropdown menu, EPUB reader`
  - Start phase 06 ahead of the new phase (changes D217): `/budhilthijm-skills:amend D217 phase 06 goes first`
- **After that:** record each pick with `/budhilthijm-skills:amend`, then add the new phase with `/budhilthijm-skills:to-plan` (D217). Then 06, 13 and 14 run in order; nothing runs in parallel.

## Open questions

- [O22](REQUIREMENTS.md#open-questions): does a dropdown menu replace today's navigation, and where?
- [O23](REQUIREMENTS.md#open-questions): how the sentence word picker looks and behaves.
- [O24](REQUIREMENTS.md#open-questions): the reader's look, functions, limits and module name.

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
| `phases/NN-slug/` | One folder per phase: `phase.md` + `tasks/NN-slug.md`. None exists now (phase 18 is archived; the new phase and 06 have no phase doc yet) |
