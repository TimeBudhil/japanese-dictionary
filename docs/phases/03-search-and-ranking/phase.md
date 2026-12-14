# Phase 03: Search and ranking

_Written 2026-12-14 · closes R7.1–R7.7, R1.5, R2.5, R14.6 · checks none · decisions D7, D10, D17, D20, D28, D34, D36, D37, D76, D79, D96, D99, D100, D101, D112, D113, D116, D119, D120, D121, D124, D125, D126 · blocked by: 02 (done) · status `🟡`_

Can run beside phases 04 and 05 (D101).

## Problem Statement

The dictionary service can look words, kanji and names up one module at a time, but a learner cannot type one thing into one box. Nothing detects whether `tabenakatta` is romaji, turns it into kana, walks it back to 食べる and ranks the result. Vocabulary cannot be filtered by part of speech or a misc tag such as slang, because the updater stores those as expanded text and not as JMdict codes. A learner cannot list the words that use a kanji, and kanji cannot be found by meaning or reading, only by character or radical. The `search` module is an empty package.

## Solution

This phase builds the `search` module's `GET /api/v1/search`. It detects the input type, honours `lang`, converts romaji to kana, deinflects, calls each module only through its public API, ranks all candidates together with one deterministic comparator, drops retired entries and pages the result. The response reports how the input was read. Around it, the phase adds the pieces search needs: updater work X10 (POS and misc stored as JMdict codes, built in the updater first), a `tags=` filter on vocabulary, the words-using-a-kanji lookup (`containsKanji`), and kanji text search on `GET /api/v1/kanji?q=`.

## User Stories

1. As a learner, I want to send one `GET /api/v1/search?q=&types=&page=&size=` request, so that I get ranked results across dictionary types (R7.1).
2. As a learner, I want a search with no `types` to cover vocabulary and kanji, so that the plain box gives me the useful default (R7.1, D112).
3. As a learner, I want `types=kanji` to return only kanji, so that I can pick a type (R7.1).
4. As a learner, I want an unknown type such as `types=foo` to return 400, so that a typo is not silently ignored (R7.1).
5. As a learner, I want a search with `types=vocabulary,kanji` to mix both in one ranked list, so that a word and its kanji can appear together (R7.1, D125).
6. As a learner, I want `q=tabenakatta` to be read as romaji, converted to たべなかった, deinflected and to find 食べる ranked first, so that typing an inflected form still finds the dictionary word (R7.2, R7.6).
7. As a maintainer, I want `search` to call other modules only through their public APIs, so that no module reads another module's tables and `verify()` passes (R7.2, D10, D37).
8. As a learner, I want exact matches to outrank deinflected matches, deinflected to outrank prefix, and prefix to outrank partial, so that the closest word is first (R7.3, D17).
9. As a learner, I want ties within a match tier broken by common-word status and frequency, then by type, so that common words and the expected type come first (R7.3).
10. As a learner, I want the type order adjusted by input type, so that English input favours vocabulary senses and Japanese input favours written forms (R7.3).
11. As a maintainer, I want the same query to always give the same order, so that results and tests are repeatable (R7.3, D34).
12. As a learner, I want retired entries never to appear in search, so that I do not study words that are gone upstream (R7.4, D76).
13. As a learner, I want searching a retired entry's headword to return nothing for it, so that the rule holds for exact matches too (R7.4).
14. As a learner, I want `tags=slang` to return only words tagged slang, so that I can filter by usage (R7.5, D124).
15. As a learner, I want to combine several tags, such as `tags=n,common`-style POS and misc codes, so that all of them must match (AND) (R7.5).
16. As a learner, I want `tags=` to work with no `q`, so that I can browse every word with a tag, paged (R7.5).
17. As a learner, I want an unknown tag to return 400, so that a misspelt code is not read as "no results" (R7.5).
18. As a learner, I want `tags=` to search vocabulary only, even when `types` is empty, so that a tag filter never returns kanji or names it cannot apply to (R7.5, D126).
19. As a learner, I want an explicit non-vocabulary `types` together with `tags=` to return 400, so that the request is not quietly changed (R7.5, D126).
20. As a front-end author, I want the vocabulary API to return POS and misc as JMdict codes (`n`, `v1`, `sl`), so that I can show my own labels (R14.6, D124).
21. As a maintainer, I want the updater's `jmdict` spoke to store codes, not expanded text, and the data to be re-imported, so that `tags=` can match codes (R14.6, D96, D124).
22. As a learner, I want the response to say how my input was read (input type, normalized form, deinflected forms tried), so that I can see why a result appeared (R7.6).
23. As a learner, I want `q=tabenakatta` to report romaji, then たべなかった, then 食べる with the chain negative + past, so that the reading is spelled out (R7.6, D119).
24. As a learner, I want that report even when nothing is found, so that I can tell a typo from a missing word (R7.6).
25. As a learner, I want only the deinflection candidates that exist in vocabulary with a matching assumed word class to produce results, so that a wrong guess does not add noise (R7.2, D119).
26. As a learner, I want `lang=auto` to be the default and use the input detection, so that I do not need to choose (R7.7, D116).
27. As a learner, I want `q=sake` to search さけ and offer the English search as an alternative, so that I can switch (R7.7, D116).
28. As a learner, I want `q="sake"` in double quotes, and `q=sake&lang=en`, to search English without converting to kana, so that I can force English (R7.7, D116).
29. As a learner, I want `lang=ja` to always convert romaji to kana, so that I can force Japanese (R7.7).
30. As a learner, I want `lang=fr` to return 400, so that an unsupported language is an error (R7.7).
31. As a learner, I want romaji with two kana spellings (such as zu) to try the main spelling first and the kana alternative only when the main spelling finds nothing, so that results stay focused (R7.7, D120).
32. As a learner, I want a query longer than 100 characters to return 400, so that the limit is the same everywhere (R7.1, D79).
33. As a learner, I want `page` below 0 or `size` outside 1–100 to return 400, with defaults 0 and 20, so that paging is predictable (R7.1, D28).
34. As a learner, I want page N of a mixed search to be the right slice of the ranked list across all types, and a request past 10,000 hits to return 400, so that paging stays consistent and cheap (R7.1, D125).
35. As a learner, I want a search with no results to return an empty page with the input report, not an error, so that "nothing found" is a normal answer (R7.1, R7.6).
36. As a learner, I want `containsKanji=猫` on the vocabulary list to return the active words whose writing contains 猫, so that I can see words using this kanji (R1.5).
37. As a learner, I want those words common first and paged, so that 猫 comes before 猫タワー (R1.5).
38. As a learner, I want retired words left out of the words-using-this-kanji list, so that it matches search (R1.5, R7.4).
39. As a learner, I want `GET /api/v1/kanji?q=cat` to return 猫 first, so that I can find a kanji by English meaning (R2.5, D113).
40. As a learner, I want `q=ねこ`, or romaji `neko` converted through `normalization`, to return 猫 first, so that I can find a kanji by its on or kun reading (R2.5, D113).
41. As a learner, I want `q=日本語` to return 日, 本 and 語, so that pasting text lists its kanji (R2.5, D113).
42. As a learner, I want kanji text search tiers exact, then prefix, then by frequency, so that the best kanji is first (R2.5).
43. As a learner, I want kanji text search to be paged and to leave out bare rows and retired kanji, so that only real kanji appear (R2.5, D113).

## Implementation Decisions

- **Orchestration:** `search` detects the input type, converts romaji, deinflects and then calls vocabulary, kanji and names only through their public APIs; no module reads another's tables (D10, D37).
- **Ranking:** `search` ranks the candidates itself with one deterministic comparator, because ES scores are not comparable across indexes; the order is match tier, then common or frequency, then type, adjusted by input type (D17). Upstream order is data the modules keep; `search` only ranks (D34). The vocabulary module keeps its single ES query with named exact, prefix and partial clauses (D36).
- **Input handling:** `lang` is `auto`, `ja` or `en`, default `auto`, and quoted input is always English (D116). When `auto` converts, the response offers the English search as an alternative. Kana alternatives are tried only when the main spelling finds nothing (D120).
- **Deinflection:** `search` keeps the deinflection candidates that exist in vocabulary with a matching assumed word class, shortest chain first, and reports every candidate it tried (D119).
- **Types and tags:** no `types` means vocabulary and kanji; the type tags pick a type and any other tag filters by code (D112). With `tags=`, search covers vocabulary only, and an explicit non-vocabulary type returns 400 (D126).
- **Tag codes:** POS and misc are JMdict codes in Postgres and ES, the vocabulary API returns the codes and `tags=` matches them; labels belong to the front-end (D124).
- **Updater first:** X10 is built and committed in the updater first and the data re-imported before the service work that depends on it (D96, D124).
- **Paging:** `page` and `size` follow D28. A mixed search fetches the first (page+1)×size candidates from each type, ranks them together and returns the page slice; past 10,000 hits it returns 400 (D125). Queries are limited to 100 characters (D79).
- **Retired entries:** retired entries are excluded from search and from the words-using-a-kanji list (D76).
- **Kanji text search:** it matches meaning, on and kun readings (romaji converted through `normalization`) and the characters in the query; tiers are exact then prefix, then frequency (D113).
- **Package layout:** the `search` module uses the controller, dto, integration, models, repository and services sub-packages and exposes its API under REST `/api/v1` (D7, D20).

## Testing Decisions

- **Seam:** `SearchModuleIT` at `GET /api/v1/search` on seed data in Testcontainers (D99), checking status, order, and the input report in the response; plus plain JUnit tests of the ranking comparator with no Spring context; plus cases in `VocabularyModuleIT` and `KanjiModuleIT` for R1.5, R2.5 and the tag data (D99, D121).
- **Fixtures:** the seed data: 食べる (ent_seq 1358280), 猫 and 猫タワー (kanji 猫); a retired entry inserted for the retired checks; hand-built candidate lists for the comparator tests.
- **Checks:** one bullet per acceptance criterion.
  - R7.1: `types=kanji` returns only kanji; no `types` returns only vocabulary and kanji; an unknown type returns 400.
  - R7.2: `tabenakatta` finds 食べる, and `verify()` (`ModularityTests`) passes.
  - R7.3: plain unit tests of the comparator; the same query always gives the same order.
  - R7.4: searching a retired entry's headword does not return it.
  - R7.5: `tags=slang` returns only words tagged slang; an unknown tag returns 400 (D126 cases: explicit non-vocabulary type with `tags=` returns 400).
  - R7.6: `q=tabenakatta` reports romaji → たべなかった → 食べる (negative + past), even when there are no results.
  - R7.7: `q=sake` searches さけ and offers English; `q="sake"` and `q=sake&lang=en` search English; `lang=fr` returns 400.
  - R1.5: `containsKanji=猫` on seed data returns 猫 and 猫タワー, with 猫 (common) first.
  - R2.5: `q=cat` and `q=ねこ` each return 猫 first; `q=日本語` returns 日, 本 and 語.
  - R14.6: rows hold `n`, `v1`, not expanded text (checked in the updater's `JmdictModuleIT`, whose assertion changes).
  - Edge checks: a query over 100 characters, `size` 0 and 101, and a page past 10,000 hits each return 400.
- **Acceptance for the phase:** `GET /api/v1/search?q=tabenakatta` ranks 食べる first, checked by `SearchModuleIT` on seed data.
- **Prior art:** `VocabularyModuleIT`, `KanjiModuleIT`, `NamesModuleIT`, `ModularityTests` and `support/ReadOnlyRoleIT`; phase 02's plain JUnit table tests (D121).

## Out of Scope

- Sentences in unified search: phase 04 adds them after this phase's `search` module is merged (D101).
- Names and sentences detail endpoints, and sentence search by word.
- Furigana and JLPT data: phases 08 and 09.
- Premade lists and word of the day: phase 05.
- Front-end, including the type toggle and tag labels: phase 10.
- R1.4, which is blocked by X2 and is not part of this phase.

## Further Notes

- X10 must land in the updater and the data be re-imported before R7.5 and R14.6 can be verified; `JmdictModuleIT` there currently asserts the expanded text and changes with it (D96, D124). On this service, `VocabSense` and the `Sense` columns for POS and misc then hold codes.
- Docker-only IT runs collect here if this machine has no Docker, and the tasks stay 🔵 (D100).
- Phase 04's task that adds sentences to unified search waits for this phase's merge (D101).
- Task 02 (kanji text search): run `KanjiModuleIT` (R2.5 cases: meaning, kana, romaji, 日本語, tiers, paging, bare and retired kanji, `findCandidates`) with Docker; it also exercises the native query in `KanjiRepository.searchText` for the first time (D100).
- Task 01 Docker-only steps (D100): run `JmdictModuleIT` in the updater on branch `x10-tag-codes`; merge it, then re-import `jmdict` so rows hold codes; check a word's `sense_pos`/`sense_misc` rows in Postgres. Here run `VocabularyModuleIT`, and regenerate seed files with `python docker/generate-seed.py` after the re-import (`seed.sql` was converted to codes by hand to match). The ES `vocab` document has no POS/misc field; add one for `tags=` before R7.5.
- Task 03 (R1.5), Docker-only: run `VocabularyModuleIT` and check the three `containsKanji` cases (猫 then 猫タワー, paging, and the retired 猫又 inserted as owner without an ES document is absent).
