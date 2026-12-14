# 02: Kanji text search

**What to build:** `GET /api/v1/kanji?q=` finds kanji by English meaning, by on or kun reading (kana, or romaji converted through `normalization`), and by the kanji characters in `q`. Results rank exact before prefix, then by frequency, are paged, and leave out bare rows and retired kanji (D113). The kanji module's public API also gets a candidates method that `search` can call later.

**Blocked by:** None (can start immediately)

**Covers:** R2.5

**Status:** `✅` verified (branch `phase/03-search-and-ranking`)

- [x] R2.5's criterion holds: `q=cat` and `q=ねこ` each return 猫 first
- [x] `q=neko` (romaji) returns 猫 first
- [x] `q=日本語` returns 日, 本 and 語
- [x] An exact match ranks before a prefix match, and equal tiers are ordered by frequency
- [x] Results are paged, and bare rows and retired kanji never appear
- [x] The public kanji API returns candidates for a query, and `KanjiModuleIT` covers these cases

_Verified 2026-12-14:_ `KanjiModuleIT` passes (17/17) on the regenerated seed. Its first Docker run found the empty-list placeholder `\u0000` rejected by Postgres; it is now U+FFFF.
