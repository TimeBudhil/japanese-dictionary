# 04: Ranking comparator

**What to build:** The `search` module gets one deterministic comparator for candidates: match tier (exact, deinflected, prefix, partial), then common or frequency, then type, with the type order adjusted by the input type. It is tested with plain JUnit tests on hand-built candidate lists and needs no Spring context (D17, D121).

**Blocked by:** None (can start immediately)

**Covers:** R7.3

**Status:** `🟡` in progress (branch `phase/03-search-and-ranking-t04`)

- [ ] R7.3's criterion holds: plain unit tests of the comparator pass with no Spring context
- [ ] Exact outranks deinflected, deinflected outranks prefix, and prefix outranks partial
- [ ] Within one tier, a common or higher-frequency candidate comes first
- [ ] Within equal tier and frequency, the type order decides, and it differs for English input and Japanese input
- [ ] Sorting the same candidates in any starting order gives the same result every time
