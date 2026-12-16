# 05: Radical availability endpoint

**What to build:** `GET /api/v1/radicals` accepts an optional repeated `selected` and marks each radical `available` (D191). In the `kanji` module, a radical is available when an active, non-bare kanji contains all the selected radicals plus that radical (D84); bare rows and retired kanji never count. An unknown selected radical returns a 400 ProblemDetail. With no `selected`, `available` equals `kanjiCount > 0`.

**Blocked by:** None (can start immediately)

**Covers:** R40.1, R40.2

**Status:** `🟡` in progress (branch `phase/18-front-end-refinement-t05`)

- [x] A `@WebMvcTest` on RadicalController shows the `available` flag in the response and a 400 ProblemDetail for an unknown `selected`.
- [x] A `KanjiModuleIT` on seed data shows R40.1's criterion: with 化 selected, 木 is available and a radical sharing no kanji with 化 is not.
- [x] With no `selected`, every radical's `available` equals `kanjiCount > 0`.
- [x] Bare rows and retired kanji do not make a radical available.
- [x] R40.2's criterion holds: `selected=x` returns a 400 ProblemDetail.
- [x] `ApplicationModules.verify()` still passes.
