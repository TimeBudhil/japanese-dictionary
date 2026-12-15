# CLAUDE.md — japanese-dictionary-webapp

Read `../docs/JUMPPOINT.md` first: it says which docs to read and what to do next.

A temporary React + TypeScript web app that uses the services API to try every feature (D108).
It runs locally only; hosting is deferred (X109). The services are in `../japanese-dictionary-services`
and the updater in `../japanese-dictionary-updater-component`, which have their own `CLAUDE.md`
with the same docs rules.

## Reading

Read as little as the task needs.
- **Start of a session:** `../docs/JUMPPOINT.md`, then only the phase doc and ids it links.
- **What to build:** the phase doc `../docs/phases/NN-slug/phase.md` and its tasks; in
  `../docs/REQUIREMENTS.md` **only the ids** for the task (grep the id). Never read the whole file.
- **Terms:** `../docs/GLOSSARY.md`, whole.
- **Running, testing, linting:** `README.md`.
- **Why something is so:** `../docs/HISTORY.md`, by grep only.

## The docs

The standard docs set is shared by all three apps at `../docs/` (D103). Each doc's shape is its
template in the budhilthijm-skills pack.

| File | Holds | Budget |
|---|---|---|
| `CLAUDE.md` | These rules and pointers | 80 lines |
| `README.md` | Index of the docs, how to run and test | 100 lines |
| `../docs/` | JUMPPOINT, REQUIREMENTS, PLAN, GLOSSARY, HISTORY, `phases/` | see the services' CLAUDE.md |

## Code rules

- **Strings (N4.5):** every UI string lives in `src/strings.ts`. A literal in JSX outside it fails
  `npm run lint`. Add the string there and use it.
- **API base (D161):** read `API_BASE` from `src/config.ts` (`VITE_API_BASE`, default
  `http://localhost:8080`). Never hard-code a URL elsewhere.
- **Tests (D162):** Vitest + React Testing Library + MSW (`src/test/server.ts`) + axe
  (`vitest-axe`). Test through what the user sees, not component internals. Mock the API with
  MSW handlers, never by mocking `fetch` or modules.
- **Dependencies:** pinned to exact versions, each at least two weeks old when added.

## Keeping the docs current

Update the docs in the same change as the code.

| When this happens | Update |
|---|---|
| A requirement gets built | Its status tag (and its task's): `🔵` built but a check couldn't run, `✅` every check ran |
| A new script, env var or route | `README.md` |
| A decision with no D-id is needed | Stop and ask; record it in `../docs/REQUIREMENTS.md` |
| The doc set changes shape | `CLAUDE.md` and `README.md` here, and the other apps' |

Keep `CLAUDE.md` within 80 lines and `README.md` within 100.
