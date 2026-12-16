# 03: Token lint and drawing pad cleanup

**What to build:** The token lint also fails on inline `style` values in components and on lines inside `@media` blocks. The drawing pad's inline border moves to CSS, leaving only `touchAction` inline. The drawing pad test proves no search ran, without a fixed sleep.

**Blocked by:** None (can start immediately)

**Covers:** R42.1, R42.3, N4.6

**Status:** `🟡` in progress (branch `phase/18-front-end-refinement-t03`)

- [ ] A lint test case with an inline colour, border or size in a component fails `npm run lint`.
- [ ] A lint test case with a hard-coded value inside `@media` fails `npm run lint`, and `npm run lint` passes on the real code.
- [ ] R42.1's criterion holds: the drawing pad has no inline style except `touchAction`.
- [ ] R42.3's criterion holds: the drawing pad test asserts through the mocked API that no search request went out, with no sleep.
- [ ] The drawing pad test passes 50 runs in a row.
