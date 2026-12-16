# 24: Smoke path for phase 10

**What to build:** The Playwright smoke test (D170) gains the path: search 私は学生です, see the breakdown row, open 学生, add it to a new list, export CSV.

**Blocked by:** 08, 13, 18

**Covers:** [R35.2: breakdown in the smoke path], [R23.2: add from a detail page in the smoke path], [R18.2: CSV export in the smoke path]

**Status:** `🟡` in progress (branch `phase/10-front-end-history-about-lists-import-export-t24`)

- [ ] The path passes against the services on seed or full data via npm run test:smoke.
- [ ] The existing word-of-the-day smoke check still passes.
- [ ] The exported CSV contains 学生.

_Unverified:_ All three items: `npm run test:smoke` could not run here. Port 5173 is held by a vite dev server of the main checkout (pid 91462, not started by this build) and the smoke config sets `reuseExistingServer: false`, so Playwright refuses to start; reusing it would test main without the phase 10 features, and I did not stop a process I did not start. The services on :8080 and the docker stack were already up, so nothing was started or stopped. The spec type-checks only.
