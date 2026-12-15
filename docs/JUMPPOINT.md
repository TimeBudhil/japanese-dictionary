# japanese-dictionary: Jumppoint

Read this first, every session. It points to the rest; read only what the task needs.

_Last updated: 2026-12-15_

## Next

- **Phase 10: Front-end: history and about:** `⬜`, blocked by nothing (17 is `✅`); closes R22.1, R25.1. No phase folder yet. See [PLAN.md § 10](PLAN.md#10-front-end-history-and-about).
- **Next action:** Run `/budhilthijm-skills:amend` to record the six phase 17 decisions as D-ids (kana_fold analyzer filter; normalized glosses.exact exact tier; furigana shown by default with aria-hidden rt/rp; Playwright smoke test on a full-load stack; OpenJLPT pinned to commit 0d1d341; drawing pad pointer-only with the radical picker as the keyboard path), then `/budhilthijm-skills:to-phase-doc 10`.
- **After that:** Phases 10 and 11 are unblocked and can run in parallel. Phase 06 waits for 11; 13 and 14 follow in order.

## Open questions

None blocking.

Follow-ups left open after phase 17 review (judgement, not blocking):

- The gloss_exact normalizer's "to " strip is case-sensitive and strips only one trailing parenthetical.
- That normalizer is duplicated in the updater analysis.json and services vocab.json, with no drift check.
- An existing ES index needs recreating plus a jmdict reindex to get glosses.exact (the hash skip may block it); nothing documents this.
- jmdict's run order rests on `@Order(HIGHEST_PRECEDENCE)`, not a declared dependency.
- FuriganaStore encodes its (writing, reading) key as "writing|reading".
- Webapp test setup forces `ruby{display:inline}` in jsdom, so real-browser accessible names are unproven.
- SentencesService still carries a nullable entSeq into SentenceSegment.
- ListsService uses `Page<?>` (typed result skipped).
- JLPT level, field and dial codes are not in the ES vocab doc, so `tags=` can't filter them.
- Fixed `dictionary-*` container names collide across parallel sessions.
- The about/licences page is phase 10's (N5.3/R25.1).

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
| `phases/NN-slug/` | One folder per phase: `phase.md` + `tasks/NN-slug.md`. None now; phase 17 is archived, phase 10 is next |
