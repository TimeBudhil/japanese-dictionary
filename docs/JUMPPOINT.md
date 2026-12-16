# japanese-dictionary: Jumppoint

Read this first, every session. It points to the rest; read only what the task needs.

_Last updated: 2026-12-16_

## Next

- **Phase 06: Containerized stack:** `⬜`, blocked by nothing (01, 10 and 17 are done). Closes R15.1. See [PLAN.md § 06](PLAN.md#06-containerized-stack).
- **Next action:** Write the phase doc for phase 06 (Containerized stack): `/budhilthijm-skills:to-phase-doc 06`. It has no phase folder yet.
- **After that:** 13 (deployment) waits for 06, then 14 (production tuning). No phase runs in parallel with 06.

## Open issues from phase 10

To be addressed in a later phase. Details in [HISTORY.md](HISTORY.md#2026-12-16-phase-10-front-end-history-about-lists-import-export-archived-r221-r251-r171r176-r181r182-r191r193-r232r233-r351r352-r361r363-r371r378).

- KanjiPage.css stroke animation moves stroke-dashoffset (R37.8).
- N4.6 px/rem lint is too narrow; DrawingPad.tsx has an inline 1px border.
- entries.ts switches on bare type strings; VocabRow and NameRow repeat markup.
- DrawingPad.test.tsx fixed 150 ms sleep could still flake.
- zstd-jni 1.5.7-6 release date not checked against the two-week rule.
- Homograph-linking rule still needs recording as a D-id (via amend).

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
| `phases/NN-slug/` | One folder per phase: `phase.md` + `tasks/NN-slug.md`. None now (phase 10 archived; phase 06 next) |
