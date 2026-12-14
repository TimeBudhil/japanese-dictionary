# 02: Kanji text search

**What to build:** `GET /api/v1/kanji?q=` finds kanji by English meaning, by on or kun reading (kana, or romaji converted through `normalization`), and by the kanji characters in `q`. Results rank exact before prefix, then by frequency, are paged, and leave out bare rows and retired kanji (D113). The kanji module's public API also gets a candidates method that `search` can call later.

**Blocked by:** None (can start immediately)

**Covers:** R2.5

**Status:** `🔵` built, not verified (branch `phase/03-search-and-ranking`)

- [ ] R2.5's criterion holds: `q=cat` and `q=ねこ` each return 猫 first
- [ ] `q=neko` (romaji) returns 猫 first
- [ ] `q=日本語` returns 日, 本 and 語
- [ ] An exact match ranks before a prefix match, and equal tiers are ordered by frequency
- [ ] Results are paged, and bare rows and retired kanji never appear
- [ ] The public kanji API returns candidates for a query, and `KanjiModuleIT` covers these cases

_Unverified:_ every item. Their checks are `KanjiModuleIT` cases (written, compile) that need Testcontainers, and this machine has no Docker (D100). Run `./mvnw -o verify -Dit.test=KanjiModuleIT` where Docker is available. The controller and query-term unit tests (`KanjiControllerTests$SearchByText`, `KanjiQueryTermsTests`) and `ModularityTests` pass without Docker, but the native SQL in `KanjiRepository.searchText` has not run against Postgres.
