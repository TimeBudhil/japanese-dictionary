# 06: Seed regeneration

**What to build:** The seed data is regenerated from a full load so it carries the new furigana, JLPT, field and dial data and the new search mapping (D59, D77). It is an enabler for the integration tests that need the new data.

**Blocked by:** 02, 03, 04, 05

**Covers:** None (enabler; D59)

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t06`)

- [ ] The seed holds furigana, JLPT levels and field and dial tags
- [ ] The seed holds sentence 170682
- [ ] The seed carries the new analyzer mapping
- [ ] Existing services integration tests pass on the new seed
