# japanese-dictionary: Jumppoint

Read this first, every session. It points to the rest; read only what the task needs.

_Last updated: 2026-12-15_

## Next

- **Phase 17: Sentences, lists, furigana, JLPT and basic web app:** `🟡`, blocked by nothing; 27 of 36 tasks `✅`, built on the unmerged integration branch `phase/17-sentences-lists-furigana-web-app`. Closes R4.1–R4.5, R8.1–R8.4, R9.1–R9.2, R10.1, R1.4, R14.2–R14.4, R14.7, R14.9, R20.1–R20.7, R21.1–R21.3, R24.1–R24.2, R26.1–R26.4, R27.1–R27.8, R28.1–R28.4, R29.1–R29.3. See [PLAN.md § 17](PLAN.md#17-sentences-lists-furigana-jlpt-and-basic-web-app).
- **Next action:** Run `/budhilthijm-skills:implement-phase 17` to build the frontier tasks 13, 14, 16, 17 and 18, then 19, 33 and 36; when all 36 are `✅`, it runs review-phase, fixes the findings, archives and hands over. Tasks: [phases/17-sentences-lists-furigana-web-app/tasks/](phases/17-sentences-lists-furigana-web-app/tasks/). Context: [phases/17-sentences-lists-furigana-web-app/phase.md](phases/17-sentences-lists-furigana-web-app/phase.md).
- **After that:** Phases 10 and 11 wait for 17, then run in parallel. Phase 06 waits for 01, 11 and 17; 13 and 14 follow in order.

## Open questions

None blocking.

Follow-ups for review-phase (not decisions):

- `POST /admin/updates` runs feeds alphabetically, so furigana and jlpt run before jmdict on an empty DB.
- The Japanese analyzer has no kana-variant filter yet (task 16; R1.4 needs it).
- JLPT level is not in the ES vocab doc.
- The furigana spoke doesn't retire pairs dropped upstream.
- The kanji page's word list isn't linked to word pages.
- Webapp `tsconfig.tsbuildinfo` is tracked in git.
- Fixed `dictionary-*` container names let parallel sessions tear down each other's stacks.

Decisions given this run that still need D-ids: OpenJLPT pinned to commit 0d1d341 (a note on D157; no release has jmdict_id). The drawing pad is pointer-only by design; the radical picker is the keyboard alternative (N4.1).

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
| `phases/NN-slug/` | One folder per phase: `phase.md` + `tasks/NN-slug.md`. Phase 17 has a folder: `phase.md` and 36 tasks, 27 `✅` |
