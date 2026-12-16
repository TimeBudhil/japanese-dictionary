# 04: Per-type entries table and shared row

**What to build:** The list entries code holds each entry type's route, fetch and key in one per-type table, with no other switch on type strings. Vocabulary rows and name rows share one row component. Behaviour does not change.

**Blocked by:** None (can start immediately)

**Covers:** R42.2

**Status:** `🟡` in progress (branch `phase/18-front-end-refinement-t04`)

- [ ] R42.2's criterion holds: one per-type table, no other switch on type strings.
- [ ] A test shows the table has an entry for every entry type.
- [ ] One row component renders both vocabulary and name rows.
- [ ] The existing list and results tests stay green.
