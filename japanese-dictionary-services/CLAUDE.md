# CLAUDE.md — japanese-dictionary-services

Read `../japanese-dictionary/docs/JUMPPOINT.md` first: it says which docs to read and what to do next.

The read-only dictionary API. Its data is written by the updater in
`../japanese-dictionary-updater-component`, which has its own `CLAUDE.md` with the same rules.

## Reading

Read as little as the task needs.
- **Start of a session:** `../japanese-dictionary/docs/JUMPPOINT.md`, then only the phase doc and ids it links.
- **What to build:** the phase doc `../japanese-dictionary/docs/phases/NN-slug/phase.md` and its tasks; in
  `../japanese-dictionary/docs/REQUIREMENTS.md` **only the R-ids** for the task (grep the id). Never read the whole file.
- **Terms:** `../japanese-dictionary/docs/GLOSSARY.md`, whole.
- **Running, loading data, regenerating seed files:** `README.md`.
- **Why something is so, or the user asks about the past:** `../japanese-dictionary/docs/HISTORY.md`, by grep only. It
  is the archive (the old CONTEXT notes on data caveats are there too); leave it closed otherwise.

## The docs

The standard docs set, shared with the updater, at `../japanese-dictionary/docs/` (D103). Each doc's shape is its template in the budhilthijm-skills pack.

| File | Holds | Budget |
|---|---|---|
| `CLAUDE.md` | These rules and pointers | 80 lines |
| `README.md` | Index of the docs, return steps, how to run | 100 lines |
| `../japanese-dictionary/docs/JUMPPOINT.md` | Read-first file: read rules, doc index, next phase. Written only by update-jumppoint | its template |
| `../japanese-dictionary/docs/REQUIREMENTS.md` | App-wide requirements with status tags, decisions (`D<n>`), open questions (`O<n>`) | none |
| `../japanese-dictionary/docs/PLAN.md` | Ordered phases of R-ids | 150 lines |
| `../japanese-dictionary/docs/phases/NN-slug/` | `phase.md` (the phase's spec) and `tasks/` | none |
| `../japanese-dictionary/docs/GLOSSARY.md` | One row per project term | ~60 rows |
| `../japanese-dictionary/docs/HISTORY.md` | Append-only: decisions' why, retired text, archived phases | none |

## Keeping the docs current

Update the docs in the same change as the code. After any change, apply every row that fits:

| When this happens | Update |
|---|---|
| A requirement gets built | Its status tag (and its task's): `🔵` built without Docker, `✅` checked on seed or full data |
| A requirement is added, changed or moved between buckets | REQUIREMENTS.md, next free id (grep HISTORY too); ids never change, moves retire the old id |
| A decision is made | One line in REQUIREMENTS.md § Decisions, next free `D<n>`; its why and alternatives go to HISTORY.md |
| A decision is superseded | Retire its line in place; old text and reason go to HISTORY.md |
| A question needs the user | `O<n>` in REQUIREMENTS.md with your advice; when answered it becomes a `D<n>` |
| You learn a data caveat or a project term | GLOSSARY.md for terms; the phase doc for caveats the phase needs |
| Run steps, ports, scripts or seed files change | README.md "Run it" |
| A new doc or folder | A row in README.md "The docs", and a return step if a returning reader needs it |
| This repo needs updater work | A requirement row for the updater (its spoke or `hub`) in REQUIREMENTS.md, and "blocked by" that id on the requirement here. Build it in the same session when the row needs it (D96) |
| A step needs Docker and this machine has none | Add it to the phase doc's Further Notes; the row stays 🔵 (D100) |
| A session ends | Offer to refresh `../japanese-dictionary/docs/JUMPPOINT.md` (update-jumppoint) |

Bump `_Last updated_` in each doc you change.

## Writing

- **README stays a lightweight index.** Section order is fixed: "The docs", "Coming back after
  a while", "Run it".
- **The app-wide docs** (requirements, plan, glossary, history) for all four applications live
  in `../japanese-dictionary/docs/`, which must sit next to this repo; diagrams stay in
  `written_reports/` here (D92).
- **Requirements name the owning module** of each dictionary-service feature, and the spoke or
  `hub` for updater features.
- **Point to the code** for anything it already says (schema, config, versions, class layout).
- **Write sentences that read on their own.** Ids go at the end as a reference, like "(D12)".
- **Cross-repo decisions** live in the repo whose code or data they change; the other links to it.
- **Code comments** explain only what the code can't: a non-obvious reason or a gotcha.
- **Work is named by phase and R-ids** (`../japanese-dictionary/docs/PLAN.md`).

## Working

- **Open decisions:** give your advice, then let the user choose with a question.
- **Claude may commit, but only on feature branches.** Commit attribution is off, so commits show
  the user as author. Never commit to `main`; the user merges into `main` after review.
- **End every task** with:
  - `Requirements:` the R-IDs whose status changed, or "none".
  - `Docs:` the files updated, or why none needed it.
  - `Choices I made:` the small implementation choices, in the chat only. They go into the docs
    only when the user says "log that".
- **When the user corrects how docs are written,** add the correction to this file.
