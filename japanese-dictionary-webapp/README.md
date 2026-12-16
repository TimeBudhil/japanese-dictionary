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

Needs Node 22 or newer, and for the services JDK 25+ and Docker.

1. Start the data stack and the services, from `../japanese-dictionary-services`:
   `docker compose up -d` (Postgres :5433, Elasticsearch :9201, seed data), then
   `./mvnw spring-boot:run` (API on :8080). Their README covers a full load and snapshots.
2. Here: `npm install`, then `npm run dev` and open http://localhost:5173.
   Port 5173 is strict: if another dev server holds it, stop that one first.

The API base is `VITE_API_BASE`, default `http://localhost:8080`. To change it, copy
`.env.example` to `.env.local` and edit it. The services' CORS default already allows `:5173`.

Device lists, search history, theme and palette live in this browser only (IndexedDB and
local storage); clearing site data removes them, so back up lists from the Lists page.

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Dev server on :5173 |
| `npm run build` | Type-check and build to `dist/` |
| `npm run lint` | ESLint; fails on a UI string literal outside `src/strings.ts` (N4.5), or a hex colour, font family, duration or px/rem size outside `src/tokens.css` (N4.6) |
| `npm run preview` | Serve the built `dist/` on :4173 |
| `npm test` | Vitest component tests (React Testing Library, MSW mock API, axe) |
| `npm run test:e2e` | Playwright quality checks in `e2e/` (N4.2, N4.3): builds, previews, mocks the API. First run: `npx playwright install chromium` |

## Smoke test

`npm run test:smoke` runs the acceptance tests (D162, D170) in `smoke/` against the **real** services, with
no mocks. Two paths: word of the day on home, search `taberu`, open 食べる, example sentences, furigana toggle;
and search 私は学生です, open 学生 from the breakdown row, add it to a new list, export CSV and check it holds 学生.
Prerequisites:
- The services on :8080 built from the **same branch** as this app (older services lack `/parse` and
  the lists export), over a stack with a full load. It was last run on a full load (2026-12-16).
- Port 5173 free: it starts its own dev server there (`reuseExistingServer: false`).
- First run: `npx playwright install chromium`.

## Layout

- `src/strings.ts`: every UI string.
- `src/tokens.css`: every colour, type, spacing and motion value, both themes and palettes (N4.6).
- `src/config.ts`: `API_BASE`.
- `src/api.ts`: calls to the services.
- `src/lists/`: device lists in IndexedDB, backup, export fields, import matching.
- `src/pages/`: one file per page; `src/App.tsx` holds the routes under one `Layout` (search and top bar).
- `src/test/`: test setup and the MSW mock API.
- Routes: `/` home, `/search?q=…`, `/word/:id`, `/kanji/:char`, `/name/:id`, `/sentence/:id`,
  `/history`, `/lists`, `/lists/:id`, `/premade`, `/premade/:slug`, `/about`.
