# 23: Web app scaffold

**What to build:** A new japanese-dictionary-webapp folder in the monorepo with Vite, React, TypeScript and a router, an API base setting, a single strings file and test tooling, running locally only (D108, D161).

**Blocked by:** None (can start immediately)

**Covers:** N5.4, N4.5

**Status:** `🔵` built, not verified (branch `phase/17-sentences-lists-furigana-web-app`)

- [x] The folder has its own CLAUDE.md and README, and its docs are within budget (N5.4's criterion holds)
- [ ] The dev server runs against the services through the API base setting
- [x] A string literal outside the strings file fails lint (N4.5's criterion holds)
- [x] Component tests with the mock API and the axe checker run one sample test

_Unverified:_ "The dev server runs against the services": `npm run dev` serves the app on :5173 and the sample test shows a search calls `http://localhost:8080/api/v1/search` through the API base setting, but the services stack (Postgres, Elasticsearch, seed data) was not started and no browser was driven, so a real search against the services did not run.
