# japanese-dictionary-webapp

A temporary web app (React + TypeScript + Vite + React Router) that uses the services API to try
all the dictionary's features. It runs locally only (D108, D161). The API is
`../japanese-dictionary-services`; its data is written by `../japanese-dictionary-updater-component`.

## The docs

| File | Holds |
|---|---|
| [`../docs/JUMPPOINT.md`](../docs/JUMPPOINT.md) | **Start here.** Read rules, doc index, the next phase |
| [`../docs/REQUIREMENTS.md`](../docs/REQUIREMENTS.md) | Requirements, decisions (`D<n>`), open questions. Grep the id |
| [`../docs/PLAN.md`](../docs/PLAN.md) | Ordered phases; specs and tasks in `../docs/phases/NN-slug/` |
| [`../docs/GLOSSARY.md`](../docs/GLOSSARY.md) | The project's terms |
| [`../docs/HISTORY.md`](../docs/HISTORY.md) | Append-only archive. Grep by id |
| [`CLAUDE.md`](CLAUDE.md) | Rules, including "Keeping the docs current" |

## Coming back after a while

1. Read [`../docs/JUMPPOINT.md`](../docs/JUMPPOINT.md).
2. `git status` and `git pull` in `japanese-dictionary`, then `npm install` here.

## Run it

Needs Node 22 or newer.

1. `npm install`
2. Start the services (see `../japanese-dictionary-services/README.md`); they listen on `:8080`.
3. `npm run dev` and open http://localhost:5173.

The API base is `VITE_API_BASE`, default `http://localhost:8080`. To change it, copy
`.env.example` to `.env.local` and edit it. The services' CORS default already allows `:5173`.

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Dev server on :5173 |
| `npm run build` | Type-check and build to `dist/` |
| `npm run lint` | ESLint; fails on a UI string literal outside `src/strings.ts` (N4.5) |
| `npm run preview` | Serve the built `dist/` on :4173 |
| `npm test` | Vitest component tests (React Testing Library, MSW mock API, axe) |
| `npm run test:e2e` | Playwright quality checks in `e2e/` (N4.2, N4.3): builds, previews, mocks the API. First run: `npx playwright install chromium` |

## Smoke test

`npm run test:smoke` runs the phase acceptance test (D162) in `smoke/` against the **real** services, with
no mocks: word of the day on the home page, search `taberu`, open 食べる, example sentences, furigana toggle.
Prerequisite: the services on :8080 (`../japanese-dictionary-services`, `./mvnw spring-boot:run`) over a stack
with a full load, or seeded data that contains 食べる and its sentences. It starts the dev server on :5173
itself (the services' CORS allows it) and asserts only that a word of the day is shown, not which.

## Layout

- `src/strings.ts`: every UI string.
- `src/config.ts`: `API_BASE`.
- `src/api.ts`: calls to the services.
- `src/pages/`: one file per page; `src/App.tsx` holds the routes.
- `src/test/`: test setup and the MSW mock API.
- Routes: `/word/:id` (word page; each kanji links to `/kanji/:char`).
