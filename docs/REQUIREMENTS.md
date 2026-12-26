# japanese-dictionary-services: Requirements

_Last updated: 2026-12-25_

## Summary

**Problem:** Learners need a Japanese dictionary in the style of jisho.org, built on open data (JMdict, JMnedict, KanjiDic2, KanjiVG, RADKFILE, Tatoeba). It should search words, kanji, names and example sentences from any kind of input: English, romaji, kana, kanji or inflected forms. Learners also need to keep their own lists and move them in and out of Anki. These are the requirements for the **whole application**: all four applications, not just this repo (D92).
**Users:** Japanese learners, through a web front-end, with no account. Fewer than 100 daily users in the first year (peak around 5 requests per second).
**Success looks like:** A learner types `tabenakatta`, `食べられなかった` or `eat` and gets 食べる ranked first, together with its kanji, related names and example sentences. They save it to a list on their device and export the list to Anki with the fields they chose. Upstream dictionary releases appear within 48 h without anyone doing it by hand.
**Constraints:**
- One developer.
- AWS hosting is planned. The exact shape (Fargate and Elastic Cloud, or something smaller) is decided once every application runs in a container (O4). The tentative budget is $100–200 a month.
- Only openly licensed sources with a public download (U12).
- The development machine used on 2026-11-23 has no Docker. Code can be written and unit-tested with mocks there, but not run against Postgres or ES (see the 🔵 tag).
- Stack: Java 25, Spring Boot 4.1.2, Spring Modulith, springdoc (see `pom.xml`). The ES client is 9.x, so the server must be ES 9 (D57). The updater runs Java 26 / Boot 4.1.1 in package `badee`, on purpose.

**Status tags:** `⬜` new · `🟡` partial · `🔵` built, not verified · `✅` verified.

**References:** a row's module is the Spring Modulith module that owns it (package `baddee.japanese_dictionary_services.<module>`; `root` = the root package); for the updater, the spoke or `hub`. `X1`–`X100` in a row name updater tasks (in the updater's `docs/PLAN.md`) and `U<n>` the updater's decisions; this file's Out-of-Scope items start at `X101`.

**Problem:** Keeps a Postgres copy of the open Japanese dictionary sources up to date, plus a search copy in Elasticsearch. It is the only writer of that data; the dictionary service (`../japanese-dictionary-services`) reads it through the read-only login `dictionary_reader`, and the two never call each other.
**Users:** The dictionary service (reader) and the operator who runs or schedules feed updates.
**Success looks like:** None stated.
**Constraints:** Java 26, Spring Boot 4.1.1, Flyway, Spring Data JPA + Elasticsearch (9.x client), Spring Security as an OAuth2 resource server (Cognito in `prod`, a stub dev token locally), Testcontainers. Package `badee` (the dictionary service uses `baddee`, on purpose).

## In-Scope

### R1: Vocabulary lookup and search `✅`

_Module: `vocabulary`_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R1.1 | `GET /api/v1/vocabulary/{entSeq}` returns the entry with readings and senses (glosses, POS, misc) in JMdict order. Retired entries are returned unchanged (D76) | Seed entry 1358280 returns 食べる with senses in `*_order`. An unknown id returns a 404 ProblemDetail | `✅` |
| R1.2 | `GET /api/v1/vocabulary?q=` searches ES in tiers: exact > prefix > partial, paged, with no retired entries (D36) | `q=日本` on seed data returns 日本 before longer matches. A retired entry never appears | `✅` |
| R1.3 | A page past 10,000 hits is rejected | `page=600&size=20` returns 400 | `✅` |
| R1.4 | Japanese matches tokens and kana variants, and English has an exact tier | `q=cat` ranks entries whose gloss is exactly "cat" first | `✅` |
| R1.5 | "Words using this kanji": active words whose writing contains a given kanji, common words first, paged | `containsKanji=猫` on seed data returns 猫 and 猫タワー, with 猫 (common) first | `✅` |

### R2: Kanji and radicals `✅`

_Module: `kanji`_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R2.1 | `GET /api/v1/kanji/{character}` returns `KanjiDetail` with stroke paths. Bare rows and retired kanji are returned unchanged (D85, D86) | 猫 returns readings, meanings and stroke paths. ⺉ returns a bare row. An unknown character returns 404 | `✅` |
| R2.2 | Radical search returns kanji containing **all** the selected radicals, ordered by strokes, then frequency (unranked last), then character. It is paged, with no bare rows or retired kanji (D84) | 化 + 木 returns 休 and 体, in that order | `✅` |
| R2.3 | Radical search filters `strokes` (exact), `grade` and `joyo`, combined with AND (D89) | `strokes=11&joyo=true` returns only 11-stroke jōyō kanji | `✅` |
| R2.4 | `GET /api/v1/radicals` returns all radicals grouped by stroke count, with kanji counts, not paged (D87) | The response has one group per stroke count. Each radical's count equals its kanji in the data | `✅` |
| R2.5 | `GET /api/v1/kanji?q=` finds kanji by English meaning, by on or kun reading (kana, or romaji through `normalization`), or by the kanji characters in `q`. Tiers are exact > prefix, then frequency. It is paged, with no bare rows or retired kanji (D113) | `q=cat` and `q=ねこ` each return 猫 first. `q=日本語` returns 日, 本 and 語 | `✅` |

### R3: Names `✅`

_Module: `names`_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R3.1 | `GET /api/v1/names/{entSeq}` returns a name with its writings, readings, types and translations in JMnedict order | Seed name 5543705 (田中) returns 200. An unknown id returns 404 | `✅` |
| R3.2 | `GET /api/v1/names?q=` searches in tiers: exact (writing, reading or whole translation, any case) > prefix > a later translation word starts with q. Then by id, with no retired names (D90) | `q=田中` on seed data returns 200 with 5543705 first | `✅` |

### R4: Example sentences `✅`

_Module: `sentences`_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R4.1 | `GET /api/v1/sentences/{id}` returns a Japanese sentence with its English translation, without the raw `index_words`. Retired sentences are returned unchanged (D98) | Seed sentence 170682 returns 200. An unknown id returns 404 | `✅` |
| R4.2 | `GET /api/v1/sentences?word=` returns sentences whose index words contain that headword, paged. Sentences marked as a good example of the word (`~`) come first, then shorter ones, then by id (D97) | `word=食べる` returns only sentences that list 食べる in `index_words`, with the seed sentence marked `~` first | `✅` |
| R4.3 | `GET /api/v1/sentences?q=` searches the Japanese or English text in ES, paged, with no retired sentences, on the kuromoji and English-stemmed multi-fields (D158) | `q=eat` returns sentences whose English contains "eat" | `✅` |
| R4.4 | `SentencesApi` exposes both searches to `search` and for "example sentences of this word" | `ApplicationModules.verify()` passes, and `search` uses only `SentencesApi` | `✅` |
| R4.5 | Sentence detail returns its words as segments, each linked to a vocab `ent_seq` when one matches (uses `ParsingApi` R6.3 and `VocabularyApi`) | Every segment of seed sentence 170682 that is a dictionary word carries an `ent_seq` | `✅` |

### R5: Input normalization `✅`

_Module: `normalization` · own table-driven code (D104)_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R5.1 | Converts romaji to kana in Hepburn and wāpuro spellings: ん before a vowel or y, っ from doubled consonants, long vowels. Spellings with two kana forms return a main form plus alternatives (D120) | `konnichiha`→こんにちは, `kan'i`→かんい, `gakkou`→がっこう, `tōkyō`→とうきょう, `zu`→ず with alternative づ | `✅` |
| R5.2 | Converts era years to Gregorian years and back, for the Meiji to Reiwa eras, including 元年. A year past its era's end is rejected (D109) | 令和7年 ↔ 2025, 平成元年 → 1989. 平成40年 is rejected | `✅` |
| R5.3 | Converts kanji numerals to digits and back, up to 兆, including mixed forms and 〇-style digits. No decimals (D109) | 二千二十五 ↔ 2025, 三億 → 300000000, 2万5千 → 25000, 二〇二五 → 2025 | `✅` |
| R5.4 | `NormalizationApi` is the only entry point other modules use | `verify()` passes. Unit tests cover each table | `✅` |

### R6: Input parsing `✅`

_Module: `parsing` · Kuromoji + own deinflector (D105)_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R6.1 | Detects the input type: English, romaji or Japanese. ASCII that is valid romaji is romaji unless it's in double quotes; other ASCII is English. There is no name detection: the learner picks the type (D112, D116) | `eat`→English, `taberu`→romaji, `sake`→romaji, `"sake"`→English, `食べる`→Japanese | `✅` |
| R6.2 | Deinflects a word to its dictionary form and names the chain of inflections, for the forms in D110, up to 5 steps | 食べられなかった → 食べる (potential + negative + past). 行かせられたくない → 行く (causative-passive + たい + negative) | `✅` |
| R6.3 | Splits a sentence into words | 私は学生です → 私 / は / 学生 / です | `✅` |
| R6.4 | `ParsingApi` is the only entry point other modules use | `verify()` passes | `✅` |

### R7: Unified search `✅`

_Module: `search`_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R7.1 | `GET /api/v1/search?q=&types=vocabulary,kanji,names,sentences&page=&size=` returns ranked results across types. With no `types`, it searches vocabulary and kanji (D112) | `types=kanji` returns only kanji. No `types` returns only vocabulary and kanji. An unknown type returns 400 | `✅` |
| R7.2 | The flow is: detect input → normalize → deinflect → call each module's API. It never reads another module's tables (D10) | `tabenakatta` finds 食べる. `verify()` passes | `✅` |
| R7.3 | One deterministic ranking: tier (exact > deinflected > prefix > partial), then common/frequency, then type, adjusted by input type (D17) | Plain unit tests of the comparator. The same query always gives the same order | `✅` |
| R7.4 | Never returns retired entries (D76) | Searching a retired entry's headword doesn't return it | `✅` |
| R7.5 | Tag filter as a `tags=` parameter (POS or misc codes, combined with AND), with or without `q` | `tags=sl` (slang) returns only words tagged slang. An unknown tag returns 400 | `✅` |
| R7.6 | The response says how the input was read: input type, normalized form, and the deinflected forms tried | `q=tabenakatta` reports romaji → たべなかった → 食べる (negative + past), even when there are no results | `✅` |
| R7.7 | `lang=auto\|ja\|en` (default `auto`) sets the input language. `ja` always converts romaji to kana, `en` never converts, and `auto` uses R6.1. When `auto` converts, the response offers the English search as an alternative (D116) | `q=sake` searches さけ and offers English. `q="sake"` and `q=sake&lang=en` search English. `lang=fr` returns 400 | `✅` |

### R8: Premade lists `✅`

_Module: `lists`_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R8.1 | `GET /api/v1/lists` returns the catalogue, and `GET /api/v1/lists/{id}` a paged list. Read-only (D11) | An unknown list id returns 404 | `✅` |
| R8.2 | Lists built from current data: common words, by POS, expressions, slang (misc tag), and kanji by grade, jōyō, old JLPT or frequency | Every entry in "jōyō grade 1" has `grade=1` | `✅` |
| R8.3 | Subject and dialect lists | `field=medicine` lists only words tagged with that subject | `✅` |
| R8.4 | Words by JLPT level, from OpenJLPT (D111) | N5 list is non-empty and every entry has `jlpt=5` | `✅` |

### R9: Furigana `✅`

_Modules: `vocabulary` (word readings) and `sentences` (sentence readings, using `parsing`)_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R9.1 | Vocabulary detail returns furigana segments, from the JmdictFurigana data (R14.7), that align each kanji run with its kana | 食べる → [食:た][べる]. 今日 → [今日:きょう] as one segment | `✅` |
| R9.2 | Sentence detail returns furigana segments for its kanji words | Every kanji run in the sentence has a reading segment | `✅` |

### R10: Word of the day `✅`

_Module: `lists`_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R10.1 | `GET /api/v1/lists/word-of-the-day` returns one common, non-retired word, the same for every caller on a UTC date | Two calls on the same day return the same entry. The next day returns a different one | `✅` |

### R11: API platform `✅`

_Module: `root` package + every module_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R11.1 | Every error is an RFC 9457 ProblemDetail (D29) | A 400, 404, 405 and 500 each return `application/problem+json` | `✅` |
| R11.2 | `page` ≥ 0 (default 0), `size` 1–100 (default 20). Anything out of range returns 400 (D28) | `size=101` returns 400 | `✅` |
| R11.3 | Query text is at most 100 characters (D79) | A 101-character `q` returns 400 | `✅` |
| R11.4 | Every response carries an `X-Request-Id`, and every log line includes it (D30, D80) | The header is present, and the same id appears in that request's logs | `✅` |
| R11.5 | Reads are public. Writes return 405, and `/api` paths no module claims are denied (D8, D83) | `POST /api/v1/vocabulary` returns 405. `GET /api/v1/nope` is denied | `✅` |
| R11.6 | CORS allows only the origins in `app.cors.allowed-origins` | A request from an unlisted origin gets no CORS headers | `✅` |
| R11.7 | OpenAPI docs and Swagger UI are served | `/swagger-ui.html` lists every endpoint | `✅` |
| R11.8 | Only actuator `health` and `info` are exposed | `/actuator/env` returns 404 | `✅` |
| R11.9 | Connects with the read-only role and validates the schema at startup (D3, D23) | A schema mismatch fails startup. An `INSERT` through the role is refused | `✅` |

### R12: Scheduled import `🟡`

_Updater: `hub` + spokes `jmdict`, `jmnedict`, `kanji`, `tatoeba`_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R12.1 | A nightly cron (03:00 UTC) runs every feed | The logs show one run per feed per day | `✅` |
| R12.2 | Unchanged files are skipped by content hash | A second run on the same file writes nothing | `✅` |
| R12.3 | Upserts are idempotent under stable keys | Running the same file twice gives identical rows | `✅` |
| R12.4 | Entries gone upstream are retired, not deleted, behind a retire guard (U11) | A file below the guard retires nothing and logs a WARN | `✅` |
| R12.5 | Search copies are written to ES `vocab` and `example-sentence`. Names and kanji stay in Postgres only | Index counts equal active Postgres rows | `✅` |
| R12.6 | A feed never runs twice at once: a trigger for a feed that is already running is skipped and logged | A manual run started during the cron run of the same feed logs "already running" and writes nothing | `⬜` |
| R12.7 | Each feed's `retire-guard` is tuned from the logged retirement counts of real releases (first run: ~0.0005% per feed, against the 2% allowed) | After 3 real releases, every feed's guard is set from its logged counts | `⬜` |

### R13: Admin API `🟡`

_Updater: `hub`_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R13.1 | `POST /admin/updates` runs all feeds, and `/admin/updates/{id}` runs one | Returns 2xx, and the run appears in the logs | `✅` |
| R13.2 | The admin API accepts only Cognito **access** tokens from the `updater-admin` group: create the user pool, an admin app client and the group, and set `COGNITO_ISSUER_URI` and `COGNITO_CLIENT_IDS` (`prod` profile) | 200 for a member, 403 for a non-member, 401 with no token. ID tokens are rejected | `🟡` decoder built and tested (`CognitoJwtDecoderConfig`), but the pool isn't created and it isn't live |
| R13.3 | The dev token and stub decoder are removed once no environment uses them | `StubJwtDecoderConfig` and the `updater.admin.dev-token` / `stub-auth` properties are gone | `⬜` |

### R14: Data the dictionary service needs `✅`

_Updater: spokes as listed_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R14.1 | X5: `pg_trgm`, two functions and two trigram indexes on `name_entry` (spec in the updater's PLAN), for R3.2 | A name search takes at most 40 ms on the full load | `✅` |
| R14.2 | X2 (`jmdict`, `tatoeba`): kuromoji + ICU multi-fields, plus a keyword subfield on `glosses`, for R1.4 and R4.3 | The ES mapping has the fields, and an exact gloss query matches | `✅` |
| R14.3 | X3 (`jmdict`): store `<field>` and `<dial>` tags with order columns, for R8.3 | Rows exist after a re-import, in JMdict order | `✅` |
| R14.4 | X6 (new spoke `jlpt`): word-level JLPT from OpenJLPT (CC BY-SA 4.0), pinned to a release and joined on its `jmdict_id`, for R8.4 (D111) | Vocab rows carry a JLPT level. A `jmdict_id` with no vocab row is logged and skipped | `✅` |
| R14.5 | X8: keep upstream order for X3's new tables | Order columns exist | `✅` kanji and names checked; X3's tables get order columns as part of R14.3 |
| R14.6 | X10 (`jmdict`): store POS and misc as JMdict codes, for R7.5 | Rows hold `n`, `v1`, not expanded text | `✅` |
| R14.7 | New spoke `furigana`: import JmdictFurigana (CC BY-SA, monthly release). Its entries have no `ent_seq`, so they are matched to vocab by writing + reading, for R9 (D106) | Every common vocab writing with kanji that JmdictFurigana lists has segments | `✅` |
| R14.8 | X12 (`tatoeba`): `headwords` and `exampleFor` keyword arrays on the `example-sentence` document, parsed from `index_words`, for R4.2 (D97) | Seed sentence 170682 has `headwords` 最近, 猫, は, 鼠, を, 食べる | `✅` |
| R14.9 | X13 (`jmdict`): index POS and misc codes on the `vocab` Elasticsearch document, for R7.5 (D124) | After re-import, a `vocab` document carries its senses' POS and misc codes | `✅` |

### R15: Deployment `🟡`

_All backend repos · hosting deferred until everything is containerized (O4)_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R15.1 | Each backend builds a container image, and CI runs `./mvnw verify` before building it | A merge to `main` produces a tagged image only if verify passes | `🟡` (the updater has a `Dockerfile`; the dictionary service doesn't) |
| R15.2 | The updater runs as **exactly one** instance (the cron runs in-process) | The deployment's instance count is fixed at 1 | `⬜` |
| R15.3 | Secrets (`DB_*`, `ES_*`, `COGNITO_*`) come from the platform's secret store, never from images or repos | No secret appears in an image or a repo | `⬜` |
| R15.4 | Postgres has `dictionary_reader` with read-only grants, created by infra from `docker/postgres/dictionary_reader.sql` with a real password. ES has one write key (updater) and one read-only key (service) | N1.6 passes. The updater's key can write | `⬜` |
| R15.5 | The updater's memory is sized from a measured JMdict run (the JVM takes 75% of the container) | A full load completes with no out-of-memory error at the chosen size | `⬜` |
| R15.6 | The updater's network allows outbound HTTPS to EDRDG, GitHub (KanjiVG) and Tatoeba, and inbound only from admin callers. `updater.kanjivg.url` is pinned, since GitHub can rate-limit (once seen as a 403) | An admin call from outside the allowed sources is refused. A full load succeeds | `⬜` |

### R16: Accounts and list sync `⬜`

_Retired 2026-11-23: moved to S22 (D94)._

### R17: Lists on the device `✅`

_Front-end · moved from the user service (D94)_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R17.1 | Create, rename and delete lists, stored in IndexedDB | A renamed list keeps its entries after a page reload | `✅` |
| R17.2 | Add and remove vocabulary, kanji, example sentences and names, stored by dictionary id (`ent_seq`, character, or sentence id). One list can mix types | A list shows each added entry once, in the order added | `✅` |
| R17.3 | Lists are kept only on the device. The services receive a list's entry ids and field choices only to build or read an export file, and store none of them (D171) | Only export and import requests carry list contents, and the services keep no copy of them | `✅` |
| R17.4 | Entries that later retire still resolve (D76) | A retired entry in a list still opens its detail | `✅` |
| R17.5 | At most 100 lists of 50,000 entries each (D168) | Adding the 50,001st entry shows a message, and the list is unchanged | `✅` |
| R17.6 | Protection against data loss: request persistent storage, offer a one-click backup of all lists to a JSON file and a restore from it, and remind the learner when there has been no backup for 30 days | Back up, clear site data, restore: the lists are identical. The reminder appears after 30 days | `✅` |

### R18: Export `✅`

_Front-end · moved from the user service_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R18.1 | Export a list as an Anki deck (`.apkg`), built by the services' `lists` module from the list's ids and chosen fields, storing nothing (D171). For each entry type, the learner picks which fields go on the front and the back. The choice is remembered on the device | A mixed list imports into Anki desktop with one note per entry, carrying exactly the chosen fields | `✅` |
| R18.2 | Export a list as CSV or TSV (UTF-8 with a BOM, header row), built by the services' `lists` module the same way, with the same field picker (D171) | It opens in a spreadsheet with Japanese text intact and one column per chosen field | `✅` |

Fields offered per type:
- **Vocabulary:** word, furigana, readings, meanings, POS, common, JLPT (once X6 lands).
- **Kanji:** character, on and kun readings, meanings, strokes, grade, jōyō, stroke-order image.
- **Sentences:** Japanese, furigana, English.
- **Names:** writing, reading, type, translation.

### R19: Import `✅`

_Front-end · moved from the user service_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R19.1 | Import CSV, TSV or an Anki deck into a new list: the services' `lists` module reads the file and returns its rows, storing nothing, and the rows are matched to dictionary entries through the dictionary API (D171, D176) | A file of 100 known words gives a list of 100 entries | `✅` |
| R19.2 | Rows that match no entry, or more than one, are reported, not silently dropped | The import report lists each unmatched or ambiguous row with its line number | `✅` |
| R19.3 | Files over 50 MB or 50,000 rows, or of the wrong format, are rejected before any lookups (D168) | A 60 MB file shows a reason and makes no API calls | `✅` |

### R20: Search and entry pages `🟡`

_Front-end_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R20.1 | The search box calls `/api/v1/search` when the learner presses Enter or the search button, not while typing. Results are grouped by type and paged | Typing makes no request. Enter on `taberu` shows 食べる first | `✅` |
| R20.2 | Detail pages for words, kanji, names and sentences | Each has a shareable URL that loads directly | `✅` |
| R20.3 | Word pages show example sentences (R4) | 食べる's page lists sentences that contain it | `✅` |
| R20.4 | Errors and slow responses each show a clear state | A forced 500 shows an error message, not a blank page. A response delayed over 1 s shows a loading indicator | `✅` |
| R20.5 | `#words`, `#kanji`, `#names` and `#sentences` in the search box set `types=`. Any other `#tag` is sent as `tags=` (R7.5) (D112) | `食べる #sentences` sends `q=食べる&types=sentences`. `#slang やば` sends `q=やば&tags=slang` | `✅` |
| R20.6 | An empty result explains how the input was read (R7.6) and suggests other types or spellings | `tabenakatta` with no results shows "searched 食べる (negative + past) from たべなかった" | `✅` |
| R20.7 | The search box has a type selector (Vocabulary, Kanji/Radicals, Names, Sentences; none picked shows vocabulary + kanji), an Auto \| Japanese \| English toggle sent as `lang` (R7.7), and buttons for the drawing pad (R21.3) and the radical picker (R21.1) (D112, D115, D116) | Picking Names sends `types=names`. Picking English sends `lang=en`. A converted romaji search offers a one-click "search as English" | `✅` |
| R20.8 | A results-per-page control on the results page offers 10, 20, 50 and 100 (default 20). It applies to every column, goes back to page 1, is kept in the URL and is remembered on the device (D219) | Picking 50 sends `size=50` and shows page 1. A new search after a reload still uses 50. A shared link opens with its own size. An unsupported size in the URL falls back to 20 | `⬜` |
| R20.9 | Sentence hits are shown on the results page in their own Sentences group: Japanese text and English translation, each linked to its sentence page | `食べる` with Sentences picked lists sentences, not an empty page. With Sentences and Vocabulary picked, every hit on a page is shown under its type's heading | `⬜` |
| R20.10 | Searching with an empty search box opens a page of example search patterns, like jisho, each saying what it demonstrates; clicking one runs that search. They cover at least English, romaji, an inflected form, a whole sentence and a `#tag`. They are not on the home page or a results page (D223) | Pressing Enter with an empty search box shows the examples and makes no search request. Clicking `食べられなかった` opens its results, with that text in the search box | `⬜` |

### R21: Kanji tools `🟡`

_Front-end_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R21.1 | A radical picker, opened from a button beside the search box and grouped by stroke count (R2.4), runs a radical search (R2.2). Clicking a result inserts it into the search box (D115) | Picking 化 and 木 shows 休 and 体. Clicking 休 puts it in the search box, with no search until Enter | `✅` |
| R21.2 | Kanji pages show the stroke order from the KanjiVG paths | The strokes draw in order | `✅` |
| R21.3 | A drawing pad, opened from a button beside the search box, recognizes a drawn kanji in the browser with KanjiCanvas and lists candidates. Clicking one inserts it into the search box. No request is sent while drawing (was S3) (D114, D115) | Drawing 猫 lists 猫 among the first 10 candidates. Drawing makes no network request | `🟡` the user reports that complex kanji fail; see R21.4–R21.7 |
| R21.4 | The drawing pad still finds a kanji when the learner draws a few strokes too many or runs some together | On simulated drawings of jōyō kanji of 6–20 strokes, the right kanji is in the first 10 candidates for at least 85% with two extra strokes, and at least 80% with three strokes merged. The user draws 5 kanji that failed before and finds each one | `⬜` |
| R21.5 | Recognition never freezes drawing | While drawing a 15-stroke kanji, no main-thread task from recognition runs longer than 50 ms | `⬜` |
| R21.6 | The recognizer's reference data has the right strokes for every jōyō kanji it covers | Each one, drawn cleanly with its KanjiVG strokes, is in its first 10 candidates, including 臨, 衛 and 敢 | `⬜` |
| R21.7 | Candidates always match what is on the canvas | A stroke released outside the canvas updates the candidates. Undoing the last remaining stroke empties the list | `⬜` |

### R22: Search history on the device `✅`

_Front-end_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R22.1 | The newest searches are kept in browser storage, can be cleared, and can be turned off | No network request contains the history. "Clear" empties it | `✅` |

### R23: Lists UI `✅`

_Front-end_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R23.1 | _Retired 2026-11-23: sign-in screens moved to Stretch (S22)._ | — | `⬜` |
| R23.2 | Manage lists, and add an entry from any detail page (R17) | "Add to list" on a word, kanji, name or sentence page saves it | `✅` |
| R23.3 | Import and export from a list page (R18, R19), showing unmatched rows | The import report lists unmatched rows | `✅` |

### R24: Learning extras `✅`

_Front-end_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R24.1 | Furigana above kanji on word and sentence pages (R9), with an on/off toggle | Toggling hides and shows the readings | `✅` |
| R24.2 | Word of the day on the home page (R10) | The home page shows the day's word | `✅` |

### R25: About page `✅`

_Front-end_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R25.1 | An about page credits every data source with its licence, plus contact information; the Wada colour data (D205) is credited next to Phosphor | It lists EDRDG (JMdict, JMnedict, KanjiDic2, RADKFILE), KanjiVG, Tatoeba, JmdictFurigana, OpenJLPT and KanjiCanvas, with licence links, and credits the Wada colour data (mattdesl/dictionary-of-colour-combinations, MIT) and Sanzo Wada's book | `✅` |

### R26: Cross-links between pages `🟡`

_Front-end_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R26.1 | A word page lists each kanji in its writing, linked to the kanji page | 日本語 links 日, 本 and 語 | `✅` |
| R26.2 | A kanji page lists common words that use it (R1.5) | 猫's page lists 猫 | `✅` |
| R26.3 | A name page links each kanji in its writings | 田中 links 田 and 中 | `✅` |
| R26.4 | A sentence page links each of its words to the results of searching that word, not to one chosen entry (R4.5, D218) | Clicking 食べ in seed sentence 170682 opens the results for 食べる | `🟡` words link to a single word page today |

### R27: Retire entries removed upstream `✅`

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R27.1 | An entry whose key disappears from a changed file is retired: its ES document is deleted and its Postgres row gets `retired_at`; the row and its children stay. | _None stated._ | `✅` |
| R27.2 | If a retired entry's key comes back, the row is un-retired and re-indexed. | _None stated._ | `✅` |
| R27.3 | Retirement happens only at the end of a fully successful changed-file run; a failed run or a hash-skip retires nothing. | _None stated._ | `✅` |
| R27.4 | Guard `updater.<feedId>.retire-guard` (default `0.98`) is the smallest share of active entries a run may leave active; a file below it retires nothing and logs a WARN, while its upserts still apply. | A file leaving fewer than 98% of entries active retires nothing and logs a WARN. | `✅` |
| R27.5 | Every changed-file run logs the would-retire count. | _None stated._ | `✅` |
| R27.6 | ES deletes go before the Postgres update, so a failed update is redone next run. | _None stated._ | `✅` |
| R27.7 | Kanji: a sub-source that drops a character deletes only its own data; the row is retired once no sub-source has it. | _None stated._ | `✅` |
| R27.8 | A spoke retires only its own source's rows (Tatoeba: `source = 'tanaka-corpus'`). | _None stated._ | `✅` |

### R28: Run feeds `✅`

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R28.1 | A run is started by the cron (`0 0 3 * * *`, UTC in the container), by the admin API, or on startup (`docker` profile only). | _None stated._ | `✅` |
| R28.2 | Admin-API and startup runs share one background thread, so they queue; the cron uses the scheduler thread. | _None stated._ | `✅` |
| R28.3 | Per feed: download, hash, and skip if the hash is unchanged; otherwise parse, upsert every entry under its stable key, and index the searched ones. | _None stated._ | `✅` |
| R28.4 | Re-running is safe: the same file gives the same rows. | The same file run twice gives the same rows. | `✅` |

### R29: Data the dictionary service needs `✅`

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R29.1 | kuromoji + ICU multi-fields on `vocab` and `example-sentence` (keyword exact, tokenized, edge-ngram prefix), plus a keyword subfield on `glosses` so English gets an exact match; needs an ES image with the plugins. | _None stated._ | `✅` |
| R29.2 | Parse and store JMdict `<field>` (subject) and `<dial>` (dialect) tags on `Sense`, like misc, with order columns; re-import. | _None stated._ | `✅` |
| R29.3 | Index each vocab sense's POS and misc codes on the `vocab` ES document, for the service's `tags=` filter; re-import. Built in the service's phase 03 task 05. | _None stated._ | `✅` |

### R35: Sentence breakdown `🟡`

_Modules: `parsing` (endpoint) and front-end_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R35.1 | `POST /api/v1/parse` takes Japanese text in the request body and returns its words in order (R6.3, D118), each with its surface, dictionary form, reading and the vocab `ent_seq` when one matches (as R4.5). The app sets no length limit (D165) | 私は学生です returns 私 / は / 学生 / です, and 学生 carries an `ent_seq`. A 2,000-character text returns 200 | `✅` |
| R35.2 | When the search input is Japanese and splits into more than one word, the parsed sentence shows as a breakdown row between the search box and the results: large text, furigana above, each word underlined separately. The search box keeps the whole sentence (D218) | Searching 私は学生です shows 私 / は / 学生 / です as four separately underlined words above the results, and the search box still holds 私は学生です. Searching 食べる shows no row | `🟡` the row shows, but its words aren't underlined separately |
| R35.3 | One word of the breakdown row is selected at a time, the first by default, and is visibly marked. Everything below the row is what searching that word alone gives: its list of vocabulary results and its kanji, not the whole sentence's. Clicking another word selects it and replaces the results, without leaving the page. An inflected word is searched by its dictionary form (D218) | Searching 私は学生です marks 私 and shows its results. Clicking 学生 marks it and shows the same vocabulary and kanji (学 and 生, not 私) as searching 学生; no word page opens and the row stays. In a sentence with 食べました, clicking it shows the results for 食べる | `⬜` |

### R36: Premade list pages `✅`

_Front-end_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R36.1 | A catalogue page lists every premade list (R8.1), grouped by kind (D166) | It shows JLPT N5 and jōyō grade 1, each linking to its list page | `✅` |
| R36.2 | A premade list page shows its entries paged, each linking to its detail page | Page 2 of `jlpt-n5` shows the next entries. Clicking one opens its word page | `✅` |
| R36.3 | "Copy to my lists" copies a premade list whole into a new device list (R17) | Copying `jlpt-n5` gives a device list with the same entries, in the same order | `✅` |

### R37: Visual identity `🟡`

_Front-end · D164, [VISUAL-IDENTITY.md](VISUAL-IDENTITY.md)_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R37.1 | The home page shows the seal, one large centred search with its three tool icons (R38.1), the word of the day below it and an About link, and nothing else (D184) | At 1280 px the home page shows the seal, the search with its tool icons, the word of the day and an About link, and nothing else | `🟡` the tool icons aren't on home yet (R38.1) |
| R37.2 | One search input moves between the home page and the top bar with the search glide, and is never remounted | Text typed on the home page is still in the top-bar input after searching, in the same DOM node | `✅` |
| R37.3 | Every page but home has the top bar, laid out as in R43: the seal (goes home), the compact search with its tool icons, History, Lists and About links, and the Dark and Palette toggles (R43.2) | Each link opens its page and each toggle switches. The seal opens the home page | `✅` |
| R37.4 | Results show two-column rows (furigana headword, then numbered senses with part-of-speech labels) and a kanji side column; below 760 px they stack into one column | 食べる's row shows furigana and numbered senses. At 700 px wide there is one column | `✅` |
| R37.5 | Word, kanji, name and sentence pages follow the layouts in VISUAL-IDENTITY.md | A word page has a 680 px reading column with a breadcrumb back to the results. A kanji page puts the character beside its label/value table | `✅` |
| R37.6 | Dark mode follows `prefers-color-scheme` until the learner picks; the choice is kept on the device (D167) | A system set to dark opens dark. Picking light survives a reload | `✅` |
| R37.7 | The palette offers six combinations, each an accent and tag pair, the same in both themes except Carmine Red's dark-mode accent #b8343f (D208): Crimson (the default, current values) plus five from Sanzo Wada's A Dictionary of Color Combinations: Diamine Green #1a7444 / Deep Lyons Blue #1c4286; Rosolanc Purple #b73f74 / Helvetia Blue #005b8d; Antwarp Blue #007190 / Red Violet #59256a; Ochre Red #ab544d / Deep Lyons Blue #1c4286; Carmine Red #a62c37 / Violet #4f4086. Burgundy is retired. In dark mode tags show their text in --ink with the tag colour as the border. The choice is kept on the device (D167, D205, D208) | Picking Antwarp Blue / Red Violet recolours the seal, links and kanji to #007190 and tags to #59256a, and survives a reload. Every combination's accent and tag meet 4.5:1 on the light paper; in dark mode the tag text is --ink (at least 4.5:1) and the accent is at least 3:1. The About page credits the Wada colour data (mattdesl/dictionary-of-colour-combinations, MIT) and Sanzo Wada's book | `✅` |
| R37.8 | Motion moves only `transform` and `opacity`, except the kanji stroke-order drawing (R21.2), which may move `stroke-dashoffset`; all motion is off under `prefers-reduced-motion`; an Enter that confirms an IME composition never searches (D186) | With reduced motion on, no animation runs. No animation outside KanjiPage's stroke drawing moves anything but `transform` or `opacity`. Enter during IME composition makes no request | `✅` |

### R38: Search tool popovers `✅`

_Front-end · D180, D181, D184, D185, D187, D200_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R38.1 | Three tool icons sit at the right end of the search input, on home and in the top bar: drawing pad, radical picker and search options. Each opens its tool popover anchored below the input, overlaying the page without moving it; below 760 px the popover spans the width under the input (D180, D184) | At 1280 px and 360 px, opening each popover leaves every element beneath it in the same position, and the popover is fully on screen | `✅` |
| R38.2 | One tool popover is open at a time. A click outside it, Esc, or its icon again closes it, and focus returns to its icon (D180) | Opening the drawing pad while the radical picker is open closes the picker. A click on page text closes the popover. Esc returns focus to the drawing pad icon | `✅` |
| R38.3 | Picking a kanji in the radical picker or the drawing pad appends it to the search input and keeps the popover open; the drawing pad clears for the next kanji; no search runs until Enter (D185) | Picking 休 then 体 leaves 休体 in the input, the popover open, and no request to `/api/v1/search` | `✅` |
| R38.4 | The options popover holds the type selector and the Auto \| Japanese \| English toggle (R20.7); the `<details>` in the search form is gone (D181). On a results page, changing a type or the language reruns the search at once from page 1 (as the chips do, D199) and the popover stays open; on any other page the choice applies to the next search (D212) | On /search?q=sake, picking English in the options popover sends `lang=en` at once and the results change, without Enter; picking Names there sends `types=names` and the Names chip shows selected; on home, picking Names then pressing Enter sends `types=names` | `✅` |
| R38.5 | Each tool icon is a button with an accessible name from `strings.ts` and `aria-expanded`; opening a popover moves focus into it; the radical picker stays the keyboard path (D115) | Keyboard only: open the radical picker, select 化 and 木, pick 休, press Esc. axe reports no violations with each popover open | `✅` |
| R38.6 | The tool icons are Phosphor SVGs (MIT) copied inline, and the about page credits Phosphor with its licence (D187, R25.1) | The about page lists Phosphor with a link to its MIT licence. No icon is fetched over the network | `✅` |
| R38.7 | Candidate and match buttons in the drawing pad and the radical picker are spaced with a gap from the spacing tokens, and the drawing pad's candidates wrap into a grid of rows and columns that fills the popover width (D200) | No two kanji buttons touch; at 360 px, 10 drawing-pad candidates show in at least 2 rows | `✅` |
| R38.8 | The options popover matches the filter chips: the types are `.btn` toggle buttons with `aria-pressed`, styled like the chips (R44.3) and multi-select (D201); the input language is a three-way segmented control (Auto \| Japanese \| English) with one option marked; the groups have quiet labels and no fieldset box (D214) | The popover shows no native checkbox, radio or fieldset border; the type buttons look like the chips, active ones accent-marked; picking English marks it and (on a results page) reruns the search (R38.4); keyboard: Tab reaches each control and Space or Enter toggles it; axe clean | `✅` |

### R39: Radical picker matches `✅`

_Front-end · D183, D206, D211_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R39.1 | The radical picker loads matching kanji 100 at a time (R2.2, `size=100`), and a More button loads the next 100 until none are left (D183) | Selecting 口 shows 100 matches and a More button; clicking More shows the next 100. The button is gone on the last page | `✅` |
| R39.2 | Matches are grouped under stroke-count headings; clicking a heading shows only that stroke count through `strokes=` (R2.3), and clicking it again clears the filter (D183) | 化 + 木 shows 休 under 6 and 体 under 7. Clicking 7 sends `strokes=7` and shows only 体 | `✅` |
| R39.3 | Radicals that can't combine with the current selection are greyed and can't be picked, from R40.1 (D183) | After picking 化, every radical R40.1 marks unavailable is greyed and disabled; clearing the selection enables them all | `✅` |
| R39.4 | On desktop the radical picker popover is wider, about 670 px (a token; two-thirds of the sampled width). The matches area sits on top and scrolls inside itself. Below it the radicals show as one row per stroke count, with the stroke number at the row's start and fixed-size cells in a grid; stroke counts never share a row. Below 760 px the popover spans the width, and the radicals area scrolls inside itself while the matches stay above (D206) | At 1280 px the popover is about 670 px wide; 化 + 木 shows its matches above the radicals; each stroke count starts a new row; scrolling the radicals never moves the matches area | `✅` |
| R39.5 | The radical picker shows radkfile's stand-in characters as their real radical forms (亻 for 化, 氵 for 汁, 扌 for 扎, …), each with an accessible name giving the form and its meaning; the stand-in is still the value sent to the API and kept in the URL (D211) | The 2-stroke row shows 亻, not 化; picking 亻 and 木 shows 休 under 6 and 体 under 7, with requests sending `化`; the button's accessible name is '亻 (person)' | `✅` |

### R40: Radical combination `✅`

_Module: `kanji` · was S1 (D183)_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R40.1 | `GET /api/v1/radicals?selected=` returns the same groups as R2.4, each radical marked available when the selection plus that radical still matches at least one active, non-bare kanji (D84) | `selected=化` marks 木 available and a radical that shares no kanji with 化 unavailable. With no `selected`, every radical with kanji is available | `✅` |
| R40.2 | A `selected` radical that isn't a known radical returns 400 | `selected=x` returns a 400 ProblemDetail | `✅` |

### R41: Prototype styling `✅`

_Front-end · D182, [VISUAL-IDENTITY.md](VISUAL-IDENTITY.md)_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R41.1 | No button uses the browser's default look: action buttons (Undo, Clear, Export, Import, Copy to my lists and the like) use the prototype's bordered style (rule border, 3 px radius, accent on hover), text buttons look like links, and tool icons are quiet and turn accent on hover or when open (D182) | A component test over every page finds no `<button>` without one of the three styles. Hovering an action button turns its border and text accent | `✅` |
| R41.2 | Colour tokens equal the focus prototype's, with paper `#fffcfb` (D182) | Every colour in `tokens.css` equals VISUAL-IDENTITY's tokens for both themes | `✅` |
| R41.3 | Tags (the common tag) and part-of-speech labels use `--tag`, as in the prototype (D182) | 食べる's result row shows its common tag and POS labels in `--tag` | `✅` |
| R41.4 | Tool popovers use `--popover`, a rule border, a 4 px radius, the prototype's shadow and the 200 ms popover motion (D182) | An open popover's computed background is `--popover` and it has the border, radius and shadow. With reduced motion on, it opens with no animation | `✅` |
| R41.5 | Kanji characters are in `--accent` wherever the prototype shows them: the results' kanji side column, the kanji page's character, and the kanji list on word and name pages (D182) | Each of those kanji renders in `--accent` in both palette presets | `✅` |
| R41.6 | Text inputs outside the search box use the search's underline style (a bottom rule, no box, ink text, accent rule on focus) with spacing from their label; the home page's About link is a nav-style `.btn-text` (ink, accent on hover, no underline, R43.5); the results pager's buttons and its 'Page X of Y' text, and the results page's alternative-search and furigana links, are spaced with tokens (D213) | On /lists the New list name input has no box border and a bottom rule, with a gap from its label; the home About link has no underline and is ink until hovered; the pager buttons and its text don't touch; 'Search as English' and 'Furigana' have a gap | `✅` |
| R41.7 | Text inputs show focus as an accent bottom rule of `--rule-strong` width instead of the browser's focus box, and the focus indicator stays visible (N4.1) | A focused New list name input has no outline box and a 2 px accent bottom rule | `✅` |

### R42: Phase-10 leftovers `✅`

_Front-end · D188_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R42.1 | The token lint (N4.6) also checks inline `style` values in `.tsx` and the lines inside `@media` blocks, and no component has an inline colour, border or size (DrawingPad's inline border moves to CSS) | Adding `style={{ border: '1px solid red' }}` to a component fails `npm run lint`. DrawingPad.tsx has no `style` prop except `touchAction` | `✅` |
| R42.2 | `src/lists/entries.ts` holds each entry type's route, fetch and key in one per-type table, with no other switch on type strings; VocabRow and NameRow share their row markup | Adding a fifth type needs one table entry in `entries.ts`. ResultRows.tsx has one row component used by both | `✅` |
| R42.3 | DrawingPad.test.tsx shows that no search ran without a fixed sleep | The test has no `setTimeout` or sleep, and 50 runs in a row are green | `✅` |

### R43: Top bar and navigation `✅`

_Front-end · D194, D195, D196, D197, D198, D204, D205_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R43.1 | At 960 px and wider, inner pages show the seal on the left, the search with its tool icons centred at a capped width (about 560 px), and History, Lists, About and the two toggles on the right (D194) | At 1280 px the search's centre is within 8 px of the viewport's centre, and the links and toggles sit right of it on one row | `✅` |
| R43.2 | Dark stays a Phosphor icon toggle button with aria-pressed and an accessible name from strings.ts. Palette is a Phosphor icon button with aria-expanded that opens the palette menu, a tool popover (R38.2 rules: one open at a time, Esc, outside click) listing the six combinations (R37.7) as swatches, the current one marked aria-pressed; the choice is kept on the device (R37.6, R37.7) (D195, D205) | Pressing Dark flips its aria-pressed and the theme, and the choice survives a reload. Pressing Palette opens the palette menu with six swatches and aria-expanded true; picking one recolours the seal and links, marks it aria-pressed, and closes with Esc or an outside click | `✅` |
| R43.3 | Below 960 px, History, Lists, About and the toggles collapse into a menu icon whose panel behaves like a tool popover (R38.2): opening it closes any open tool popover, it has `aria-expanded` and moves focus inside, and Esc, a click outside or choosing a link closes it with focus back on the icon (D196, D198) | At 800 px the links are hidden; the menu opens with all five; Esc returns focus to the menu icon; opening it while the radical picker is open closes the picker | `✅` |
| R43.4 | In a mobile browser at 360 px the top bar is one row: the seal, a full-width search with its tool icons, and the menu icon (D197) | At 360 px the bar is a single row and the page has no horizontal scroll | `✅` |
| R43.5 | History, Lists and About are `.btn-text` links that rest in `--ink` with no underline at any time. On hover the colour moves to `--accent` over `--dur-popover`, and the current page is `--accent` with `aria-current="page"` (D204) | No nav link has a text-decoration or border-bottom on hover or as the current page; hovering History changes its computed colour to the accent; on /lists the Lists link has `aria-current="page"` and the accent colour | `✅` |

### R44: Results type filter `🟡`

_Front-end · D199_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R44.1 | Filter chips for Vocabulary, Kanji, Names and Sentences above the results share state with the options popover's type selector (R20.7, R38.4): a chip sets `types=` and reruns the search; no chip picked means vocabulary + kanji (D199) | Clicking Kanji sends `types=kanji`, the options popover shows Kanji selected, and reloading the URL shows the same view | `✅` |
| R44.2 | Below 760 px the kanji show as a compact strip above the vocabulary rows instead of a column below them | At 360 px, searching 食べる shows the kanji strip above the first vocabulary row | `✅` |
| R44.3 | An active filter chip is visibly marked: accent border and text, or an accent fill, distinct from an inactive chip in both themes | With Kanji on, its chip's computed border colour equals `--accent` and differs from the inactive chips | `✅` |
| R44.4 | The results page requests its columns separately: the main column searches the selected types other than kanji; when kanji is selected (or by default), the kanji column makes its own `types=kanji` request. One pager drives both: page N shows the main column's page N and the kanji column's page N (both at the page size of R20.8), the page count is the larger of the two, and a column with no entries on that page shows a short 'no more' line. There is no 'More kanji' link (D210) | Searching `af` shows its vocabulary and its first 20 kanji on page 1 at the default size and 'Page 1 of 2'; page 2 shows the remaining kanji and a 'no more vocabulary' line; with only Kanji selected, the main column shows the kanji, paged | `🟡` the page size is fixed at 20 (R20.8) |

### R45: History and Lists pages `✅`

_Front-end · D207_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R45.1 | The history and lists pages list their entries as rows: no bullets, rule separators, spacing tokens, the query or list name as the main text, quiet metadata (time, entry count) in `--quiet`, the main text turning accent on hover, and actions as `.btn-text` on the right (D207) | No `li` on either page shows a list marker; each row has a bottom rule; Rename and Delete are `.btn-text` at the row's right | `✅` |
| R45.2 | "Browse premade lists" and the restore "Choose file" control use the `.btn` style (R41.1); the native file input is hidden behind a `.btn` label | Neither control shows the browser's default look; the file picker still opens from the keyboard and imports a file | `✅` |

### R46: Reader `⬜`

_New services module (name open, O24) and front-end · D220, D221 · its look and exact functions are settled by a prototype (O24)_

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| R46.1 | Open an EPUB and read its text in the app | A Japanese EPUB opens with its chapters in order and its text selectable | `⬜` |
| R46.2 | _Retired 2026-12-25: moved to Stretch as S41 (D224)._ | — | `⬜` |
| R46.3 | Look up a word in the text without leaving the reader | Picking 食べた in an open book shows the entry for 食べる, and the reading position doesn't move | `⬜` |
| R46.4 | Save a looked-up word to a device list (R17) from the reader | The saved word is in the chosen list after a page reload | `⬜` |
| R46.5 | The service converts an uploaded file and keeps nothing; the book and the reading position stay in the browser (D220) | After a conversion the services hold no copy of the file or its text. Reopening the app offers the book at its last position | `⬜` |
| R46.6 | A file that can't be read is refused with a reason: a copy-protected EPUB, a damaged file, or any other format, PDF included (D224) | Opening a PDF says that only EPUB is supported, and no book is added | `⬜` |
| R46.7 | The learner sees the books kept in the browser, and can add and remove them | A removed book is gone from the list after a reload, and its file and reading position are no longer in browser storage. Words saved from it stay in their lists | `⬜` |

## Stretch

- **S1:** _Retired 2026-12-16: moved to In-Scope as R40 (D183)._
- **S2:** _Retired 2026-12-16: parsing endpoint moved to In-Scope as R35 (D165); converter page moved to S37._
- **S3:** _Retired 2026-12-05: moved to In-Scope as R21.3 (D114)._
- **S4: OCR from image** (new services module `ocr`, plus its page): the learner uploads an image, opened from the menu or the top bar, and gets text to copy and search. Words are selected as in the breakdown row (R35.3), with vocabulary and kanji results in a side panel. Engines are prototyped before one is picked. _Why stretch:_ wanted in scope, but how it works is still to be thought through.
- **S5: Slang dataset** (`lists`, plus a new updater spoke). _Why stretch:_ there is no openly licensed source yet (U12).
- **S6: Kanji mastery map** (front-end, or the user service): a grid of the kanji a user knows, possibly from Anki data. _Why stretch:_ it depends on user data.
- **S7: Pitch accent, frequency, grammar points, audio** (`vocabulary`). _Why stretch:_ there is no sourced data yet (`written_reports/Archived/`).
- **S8: Bulk upserts** (updater `jmdict`): `SEQUENCE` ids and batch statements cut the ~10 min JMdict run. _Why stretch:_ a nightly run has time.
- **S9: Link `example_sentence.index_words` to vocab ids** (updater `tatoeba`). _Why stretch:_ R4.2 works on headwords.
- **S10: Cleanup of long-retired, unreferenced radicals** (updater `kanji`). _Why stretch:_ harmless rows.
- **S11: Admin UI for feeds** (updater). _Why stretch:_ the secured `/admin` API and curl are enough.
- **S12: More than one updater instance** (ShedLock or an external schedule). _Why stretch:_ one is enough.
- **S13: Achievements** (user service): badges and streaks. _Why stretch:_ it doesn't help a learner look up words.
- **S14: Payments or subscriptions** (user service). _Why stretch:_ the app is free for now.
- **S15: Community features** (user service; shared lists, comments). _Why stretch:_ moderation is a lot of work for one developer.
- **S16: Synced settings** across devices (comes with S22). _Why stretch:_ settings on the device are enough.
- **S17: Mobile app** (React Native or Flutter), keeping lists in SQLite on the device. It's the home for offline mode (S18). _Why stretch:_ the web SPA works on phones first.
- **S18: Offline mode** in the mobile app: a downloadable SQLite copy of the dictionary. _Why stretch:_ too large for a browser, and the data export needs design.
- **S19: Onboarding tour and preferences page** (front-end). _Why stretch:_ not needed to search.
- **S20: OCR and mastery-map UIs** (front-end) for S4 and S6. Handwriting input moved to R21.3.
- **S21: User profile and primary source recommendations** (front-end): assess the learner's Japanese level, then recommend books, anime and other primary sources for it. Possible level data: an optional vocabulary check when first opening the app, imported Anki data, and in-app spaced repetition (no such feature exists). _Why stretch:_ wanted in scope, but how it works and which data it uses are undecided; the user is thinking it through, and it is not to be prototyped. There is no recommendation source yet.
- **S22: Accounts and list sync** (user service, was R16): learners sign in with Cognito (email + password) and their device lists sync to the user service. Spring Boot + Postgres, in its own database and login, never touching dictionary tables. When it's built, these come with it: every endpoint requires a valid access token; a user can delete their account and all its data; a user sees only their own lists; data is encrypted in transit and at rest (was N3.1); daily backups are kept 7 days (was N3.2); it has integration tests (was N3.4). Sign-in screens come with it (was R23.1). _Why stretch:_ wanted in scope (sign-in and sign-up), but how it works is still to be thought through; local lists cover one device.
- **S23: Did-you-mean spelling suggestions** (`search`): fuzzy suggestions when nothing matches. _Why stretch:_ R7.6 already explains an empty result.
- **S24: Japanese UI language** (front-end). The UI strings are kept in one file so it can be added later. _Why stretch:_ the dictionary data is English glosses.
- **S25: Local ES security** (`xpack.security.enabled=true`) so the dictionary service gets a read-only ES user locally too. _Why stretch:_ production keys already enforce it (R15.4).
- **S26: A config server** to replace the duplicated `local` / `docker` property files. _Why stretch:_ two files are manageable.
- **S27: Update container diagram V03**: Postgres (not MySQL), the local stacks, and the separate observability ES. _Why stretch:_ the docs already say this in words.
- **S28: Updater housekeeping**: remove `hibernate.dialect` (detected automatically) and upgrade to Boot 4.1.2. _Why stretch:_ nothing is broken.
- **S29: Word-level JLPT source**: add a word-level JLPT source, once the service decides which list (its O3). _Why stretch:_ blocked on the service's choice of list; nobody waits on it.
- **S37: Normalization endpoints and a converter page** (`normalization`, front-end): public HTTP endpoints for the APIs in R5, and a front-end page that converts era years, kanji numerals and romaji with them (was part of S2). _Why stretch:_ `search` only needs the Java API and already applies the conversions.
- **S38: Keyboard shortcuts for the search tools** (front-end): for example `/` focuses the search and `r` opens the radical picker. _Why stretch:_ the tools are already reachable by Tab (R38.5).
- **S39: JLPT tag on results** (front-end): a JLPT level tag beside the common tag on a result row, in `--tag` (dropped from R41.3). _Why stretch:_ the vocab API carries no JLPT field to show.
- **S40: Scanned PDFs in the reader** (reader, `ocr`): pages with no text layer go through OCR, so lookup works on them. _Why stretch:_ it needs S4 and S41 first.
- **S41: PDFs with a text layer in the reader** (reader; was R46.2): its logic is decoupled from EPUB's (D221). _Why stretch:_ the reader starts with EPUB only; PDF text can come out in the wrong order (vertical text above all), with furigana mixed in.

## Out-of-Scope

- **X101: User data in the dictionary service**: lists live on the device (D94), and accounts belong to the user service (D1, D33).
- **X102: Writing dictionary data**: the updater is the only writer. This service never creates database objects (D91).
- **X103: Calling the updater**: the two share only the databases.
- **X104: Sources that aren't openly licensed** (e.g. Jreibun): U12.
- **X105: AWS OpenSearch**: the 9.x client rejects it (U15, D57).
- **X106: Serving reads from the updater**: the updater writes only. The dictionary service reads.
- **X107: Server-side search history**: history stays on the device (R22).
- **X108: Our own password storage**: Cognito owns credentials.
- **X109: Server-side rendering**: Hosting the web app: deferred. Phase 17 runs the temporary web app locally only; deployment stays with phase 13, and no host (S3 + CloudFront or other) is settled.
- **X110: Search as you type**: search runs on Enter (R20.1).
- **X124: Draggable or resizable tool popovers**: anchored popovers are enough (D180).
- **X125: A separate mobile bottom-sheet layout for the tools**: below 760 px the popovers span the width under the input instead (R38.1).

_None._

## Non-functional

### N1: Dictionary service `🟡`

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| N1.1 | Search endpoints (`/vocabulary`, `/names`, `/sentences`, `/kanji` radical search, `/search`) respond fast enough for search pages | p95 < 500 ms on the full load, measured over 1,000 mixed real queries | `⬜` |
| N1.2 | Detail endpoints are at least as fast | p95 < 500 ms on the full load | `⬜` |
| N1.3 | Each module stays inside its boundary (D9, D37) | `ApplicationModules.verify()` passes in `./mvnw test` | `✅` |
| N1.4 | Every endpoint has a controller test with the real security configs (D93) | `./mvnw test` is green, with no Docker needed | `✅` |
| N1.5 | Every module has an integration test against seed data (Testcontainers) (D93, D99). `vocabulary` is covered by `VocabularyModuleIT`, `names` by `NamesModuleIT` and `kanji` by `KanjiModuleIT`. All three pass | `./mvnw verify` is green on CI | `✅` |
| N1.6 | In production it reads with a read-only ES key as well as the read-only DB role (D23) | An index or delete call with the production key returns 403 | `⬜` |
| N1.7 | API tasks are stateless, so more of them can run behind a load balancer | Two tasks serve the same results, with no sticky sessions | `⬜` |
| N1.8 | End-to-end tests run against the containerized stack: this service's image (R15.1) with Postgres and ES on seed data (D101) | The stack starts from images and an e2e suite over HTTP is green on CI | `⬜` |

### N2: Updater `🟡`

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| N2.1 | Upstream releases are live within 48 h | Release date to first successful run is ≤ 48 h | `⬜` |
| N2.2 | A failed or partial run never breaks reads or retires entries | Kill a run midway: the API keeps serving, and the retired count is unchanged | `⬜` |
| N2.3 | A full load finishes in under 30 min (now ~16 min) | Timed on the production-sized instance | `⬜` |
| N2.4 | A failed run alerts the developer | A forced failure produces an alert within 1 h | `⬜` |
| N2.5 | Integration tests cover persist and index round-trips for each spoke (`*ModuleIT`) | `./mvnw verify` is green on CI | `✅` |
| N2.6 | Observability data goes to its own ES, never the search cluster (U16) | No observability index exists on the search cluster | `⬜` |

### N3: User service `⬜`

_Retired 2026-11-23: N3.1, N3.2 and N3.4 moved into S22; N3.3 moved to the front-end as N4.4._

### N4: Front-end `✅`

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| N4.1 | WCAG 2.1 AA, with one exception: in dark mode, palette accent links need 3:1, not 4.5:1 (D208) | Search, results and lists work keyboard-only. Contrast is at least 4.5:1, except dark-mode accent links at least 3:1 (D208). Japanese text has lang="ja". No axe violations at AA | `✅` |
| N4.2 | Works on the latest two versions of Chrome, Firefox, Safari and Edge, from 360 px wide | A manual check at 360 px shows no horizontal scroll | `✅` |
| N4.3 | Fast first load | The search page is interactive in < 3 s on a throttled 4G profile | `✅` |
| N4.4 | Exporting is quick (was N3.3) | A 1,000-entry list exports in < 10 s, from the click to the downloaded file | `✅` |
| N4.5 | The UI is English only, with every string in one place | No UI string literal outside the strings file (lint rule) | `✅` |
| N4.6 | Colour, type, spacing and motion values live only in one token file, so they can be tuned after implementation without touching components (D167) | No colour hex, font family or duration outside the token file (lint rule, like N4.5) | `✅` |

### N5: Whole application `🟡`

| ID | Requirement | Acceptance criterion | Status |
|----|-------------|----------------------|--------|
| N5.1 | 99% monthly availability for the front-end and the dictionary service | Uptime check: ≤ 7.3 h downtime per month | `⬜` |
| N5.2 | Abusive traffic is rate-limited at the edge (D8), sized for fewer than 100 daily users | Requests over the limit get 429 | `⬜` |
| N5.3 | Data licences are honoured: only open sources (U12), with attribution (R25.1) | Every source in the about page is listed with its licence | `✅` |
| N5.4 | Every repo follows the docs system (D103, U10) | Each repo has CLAUDE.md, README and docs within budget | `✅` |
| N5.5 | Unverified code is visible as unverified | Features built without Docker carry `🔵` until checked on seed or full data | `✅` |
| N5.6 | Hosting stays within the budget | The monthly AWS + ES bill is ≤ $200 (tentative, O4) | `⬜` |

_Skipped areas:_ usability: covered by the front-end requirements and N4.1, data retention: the server keeps no user data in the first release (D94).

_None._

## Decisions

- **D0:** Postgres is the source of truth (diagram V03 says MySQL; outdated). ES holds search copies
- **D1:** Dictionary data only. User accounts and lists go to a future user service
- **D2:** Own read-only copies of the updater's entities and ES documents, no shared library
- **D3:** The updater owns the schema (Flyway). This service runs `ddl-auto=validate`
- **D4:** Java version differs per repo (25 here). Intentional
- **D6:** Package name differs per repo (`baddee` here). Intentional
- **D7:** Package by feature. Every module uses the same sub-package names
- **D8:** Public reads, no auth. Rate limiting later, at the edge
- **D9:** Spring Modulith; `verify()` runs in the tests
- **D10:** `search` orchestrates; modules expose an API and never read each other's tables
- **D11:** `lists` serves premade read-only lists, and stateless export and import file conversion that stores nothing (D171)
- **D14:** Japanese match quality comes from analyzers in the updater (X2)
- **D17:** `search` ranks with its own tier rules; ES scores aren't comparable across indexes
- **D18:** Names stay in Postgres only
- **D20:** REST under `/api/v1`, OpenAPI, page/size paging
- **D23:** Read-only database role (and read-only ES key in production)
- **D25:** No shared module. App-level pieces in the root package; each module owns its security chain and CORS
- **D27:** Connection settings are env vars with local defaults; the `prod` profile has none
- **D28:** `page` ≥ 0 (default 0), `size` 1–100 (default 20); out of range → 400
- **D29:** Each module owns its exceptions; all errors render as RFC 9457 ProblemDetail
- **D30:** One request id per request, set at the root; each module logs in its own `aop/`
- **D33:** No Cognito here: this API has no users
- **D34:** Upstream order is data and the updater keeps it; `search` only ranks results
- **D35:** Collections load lazily in batches, never join-fetched
- **D36:** Vocab search is one ES query with named exact / prefix / partial clauses; the English exact clause matches a normalized `glosses.exact` keyword that drops one trailing parenthetical and a leading 'to ', so `cat` ranks 猫 first and `eat` ranks 食べる first
- **D37:** Each module's public API is one interface + its records in the module's base package
- **D57:** Elasticsearch 9.x: Boot 4.1's client rejects 8.x servers
- **D59:** Seed data is generated from a full load, never hand-written
- **D71:** Do a full load once, then snapshot and restore it
- **D74:** Two stack modes: seed, or empty for a full load
- **D76:** Detail endpoints return retired entries unchanged; search never returns them
- **D77:** Test fixtures copy real entries from the data
- **D78:** _Retired 2026-11-26: replaced by D103._
- **D79:** Query text stays limited to 100 characters (was O5)
- **D80:** Logging aspects rely on the log pattern for the request id, no code (was O6)
- **D81:** `spring-boot-starter-aspectj` is declared in the pom, not inherited through JPA (was O7)
- **D82:** No `dto/` layer: API records are the JSON contract until the shapes must differ (was O8)
- **D83:** Module chains allow every method; writes get 405 (was O9)
- **D84:** Radical search: kanji containing all selected radicals; order strokes, frequency (unranked last), character; paged; no bare rows or retired kanji (was O11)
- **D85:** Kanji detail returns bare rows and retired kanji unchanged, no flags, like D76 (was O12)
- **D86:** Two kanji records: `KanjiDetail` (all, with stroke paths) and `KanjiSummary` for lists (was O13)
- **D87:** `GET /api/v1/radicals`: all radicals grouped by stroke count, with kanji counts, not paged (was O14)
- **D88:** RADKFILE stand-in radicals (犯 for 犭) are returned as stored; display mapping is the front-end's or a later updater task
- **D89:** Radical search filters: `strokes` (exact), `grade`, `joyo`, combined with AND
- **D90:** Name search tiers: exact (writing, reading or whole translation, any case) > prefix > a later translation word starts with q; then by id; no retired names (was O15)
- **D91:** Name search queries call the updater's X5 functions; the updater adds them first, this service never creates database objects
- **D92:** This repo holds the app-wide docs: `docs/REQUIREMENTS.md` and the diagrams (`written_reports/Architectures/`), for all four applications. Per-repo decisions stay in each repo; the updater links here
- **D93:** Tests: controller tests + Modulith, and an integration test per module against seed data (Testcontainers), run by CI (replaces D22; requirement N1.5)
- **D94:** User lists and search history live in the front-end, on the device; Anki, CSV and TSV files are built and read by stateless `lists` endpoints from the ids the device sends (D171). The user service (accounts, sync) is Stretch
- **D95:** _Retired 2026-11-26: replaced by D103._
- **D96:** Updater code may change when an R row here needs it: tracked by its `X<n>`, committed in the updater first, D3 and D91 still hold. Its mirror is the updater's U18
- **D97:** `sentences?word=` matches the headword only, through X12's ES arrays; order: `exampleFor` first, then shorter sentence, then id. Callers try a word's writings, then readings
- **D98:** Sentence detail returns retired sentences unchanged and leaves out raw `index_words`. Text search uses ES default analyzers until X2: `match_phrase` on Japanese, `match` on English, then by id
- **D99:** Integration tests are `*IT`, run by Failsafe in `./mvnw verify` only; single Postgres and ES containers load the same `docker/` seed files; a minimal GitHub Actions workflow runs `./mvnw verify`
- **D100:** Work without Docker goes on to 🔵; its Docker-only steps collect in the phase doc (`docs/phases/NN-slug/phase.md`), done in one sitting on a Docker machine
- **D101:** The build order: phase 02 (normalization and parsing) first, then phases 03 (search), 04 (sentences) and 05 (lists) in parallel. The one ordering inside them: 04's task that adds sentences to unified search waits until 03's search module is merged
- **D102:** _Retired 2026-11-26: replaced by D103._
- **D103:** Docs follow the standard `docs/` set: REQUIREMENTS, GLOSSARY, PLAN with `phases/`, HISTORY and JUMPPOINT; REQUIREMENTS rows and phase task files are the task list (replaces D78, D95, D102)
- **D104:** Normalization is our own table-driven code, with unit tests per table (was O2)
- **D105:** Parsing splits sentences with Lucene Kuromoji (IPADIC) and deinflects with our own rule table that names the chain (was O1)
- **D106:** Furigana comes from JmdictFurigana (CC BY-SA, monthly releases); the `furigana` spoke matches its entries to vocab by writing + reading (was O17)
- **D107:** _Retired 2026-12-05: replaced by D116._
- **D108:** Front-end is a temporary React + TypeScript web app in its own folder, `japanese-dictionary-webapp/`, in this monorepo next to the services and the updater, with its own CLAUDE.md and README (N5.4); it uses the services API; a stopgap front-end to use all the features (was O18)
- **D109:** Era years cover Meiji to Reiwa, including 元年, and reject years past an era's end; kanji numerals go up to 兆, with mixed and 〇-style forms and no decimals
- **D110:** Deinflection covers godan, ichidan, する and 来る verbs and i- and na-adjectives: negative, past, te, potential, passive, causative, causative-passive, volitional, imperative, ば and たら conditionals, たい, ている/てる and ます; chains of up to 5; lexical keigo is out
- **D111:** Word-level JLPT comes from OpenJLPT (CC BY-SA 4.0, Waller-derived), pinned to commit `0d1d341` because no tagged release has `jmdict_id`, and joined on its `jmdict_id` (was O3)
- **D112:** No name detection: the learner picks the type (Vocabulary, Kanji/Radicals, Names, Sentences); none picked means vocabulary + kanji; `#words`, `#kanji`, `#names` and `#sentences` pick the type, and other `#tags` filter
- **D113:** Kanji text search matches English meaning, on and kun readings, and the kanji characters in the query
- **D114:** Handwriting recognition runs in the browser with KanjiCanvas (MIT); no backend module
- **D115:** The drawing pad and the radical picker open from buttons beside the search box and insert the chosen kanji into it; search still runs on Enter; the drawing pad is pointer-only and the radical picker is the keyboard path (N4.1)
- **D116:** Input language is `lang=auto|ja|en`, default `auto`, romaji first like jisho: in `auto`, ASCII that is valid romaji is romaji unless it's in double quotes; the response offers the English search as an alternative; the search box has an Auto | Japanese | English toggle (replaces D107)
- **D117:** Kuromoji is Lucene's `lucene-analysis-kuromoji` (IPADIC), pinned to the Lucene major the ES 9 server uses
- **D118:** A word from sentence splitting merges auxiliaries and て/た endings into the verb or adjective before it, and carries its surface, dictionary form and reading
- **D119:** Deinflection returns every candidate dictionary form with its chain and the word class it assumes, shortest chain first; `search` keeps those that exist in vocabulary with a matching POS
- **D120:** Romaji with two kana spellings (zu, ji, long vowels) converts to a main spelling plus alternatives; `search` tries the alternatives only when the main spelling finds nothing
- **D121:** Phase 02's checks are plain JUnit table tests through `NormalizationApi` and `ParsingApi`, plus `ModularityTests`; no Spring context, no Docker
- **D122:** Romaji converts to hiragana only, whatever the case of the input
- **D123:** A Gregorian year in an era change converts to both era readings (1989 → 昭和64年 and 平成元年)
- **D124:** POS and misc tags are stored as JMdict codes (`n`, `v1`, `sl`) in Postgres and ES, the vocabulary API returns the codes, and `tags=` matches codes; labels are the front-end's (X10, R14.6)
- **D125:** Unified search ranks all types together: fetch the first (page+1)×size candidates from each type, rank them, return the page slice; past 10,000 hits returns 400 like R1.3
- **D126:** With `tags=`, search covers vocabulary only: other types are left out, and an explicit non-vocabulary `types` with `tags=` returns 400
- **D127:** The compose stack lives in this repo; ES server 9.4.8, the same as the dictionary service.
- **D128:** Gloss, POS and misc lists keep JMdict order through order columns (V4).
- **D129:** The read-only login is `dictionary_reader`, in every environment.
- **D130:** Docs system: `CLAUDE.md` rules, one purpose per file, size budgets, `HISTORY.md` archive; a cross-repo decision lives in the repo it changes; small choices are reported in chat only.
- **D131:** Entries removed upstream are retired, not deleted: the row stays with `retired_at`, the ES document is deleted; readers decide how to show retired rows (the dictionary service returns them by id and never in search, its D76).
- **D132:** Only openly licensed sources with a public download; Jreibun is not ingested.
- **D133:** Flyway owns the schema; Hibernate only validates; never edit an applied migration, add a new one.
- **D134:** No default profile: `local`, `docker` or `prod` must be chosen, so a missing setting fails fast.
- **D135:** Production search is Elastic Cloud (ES 9.x); AWS OpenSearch doesn't work with the 9.x client.
- **D136:** Observability gets its own Elasticsearch, never the search cluster.
- **D137:** Tasks other than specs live as rows in the services repo's `docs/REQUIREMENTS.md` (mirrors its D95).
- **D138:** The dictionary service's sessions may change this repo when one of its requirement rows needs it: committed here first, D133 still holds (mirrors its D96).
- **D155:** Word of the day is picked by the hash of the UTC date mod the count of common, non-retired words, over a stable order: no stored state, so it fits the read-only login (R10.1)
- **D156:** Furigana is stored in a table keyed by (writing, reading) with ordered segment rows and served as `[{text, reading|null}]`; sentence furigana (R9.2) is computed from the R4.5 segments by lookup, not stored; JmdictFurigana is pinned to a release, like D111; the web app shows furigana by default on word and sentence pages, a toggle hides it, and `rt`/`rp` are `aria-hidden` so accessible names stay plain (extends D106)
- **D157:** Word-level JLPT is a `jlpt` column on vocab (one new Flyway migration) filled by the `jlpt` spoke, with OpenJLPT pinned to commit `0d1d341` (extends D111)
- **D158:** ES analyzers (R14.2): a custom Elasticsearch image, a Dockerfile adding `analysis-kuromoji` and `analysis-icu` to 9.4.8, shared by the compose stack and Testcontainers; D98's "default analyzers until X2" clause ends when R14.2 lands; kana-variant matching lives in the analyzer: an ICU Katakana-Hiragana `kana_fold` filter in `ja_tokenized` plus a `readings.kana` keyword subfield (extends D14, D117)
- **D159:** Sentences join unified search only with `types=sentences` or `#sentences`; the default stays vocabulary + kanji (D112); inside the type they rank by match tier (D125 applies)
- **D160:** Premade lists use slug ids (`jlpt-n5`, `joyo-grade-1`, ...); word lists return the existing `VocabCandidate` shape and kanji lists the `KanjiSummary` shape, both paged (D28) (extends D11)
- **D161:** The web app is built with Vite + React Router; its API base is `VITE_API_BASE` (default `http://localhost:8080`; the services' CORS default already allows :5173); routes are client-side, such as `/word/:id`; KanjiVG strokes render as SVG and KanjiCanvas is vendored (MIT) (extends D108, D114)
- **D162:** Web app tests: component tests with Vitest + React Testing Library + MSW, axe for N4.1, plus one Playwright smoke test (`npm run test:smoke`) that runs unmocked against the services over a full-load stack and checks only that a word of the day shows; N4.2 and N4.3 are manual checks
- **D163:** Phase 17 verifies R27 and R28 by adding integration tests for the rows with no test (R27.3, R27.5, R27.6, R28.1 to R28.3); every other R27/R28 row is verified by a Docker run (D100)
- **D164:** The web app's visual identity is "Focus": minimal when idle (a near-empty paper page with one large centred underlined search), dense when searching (the same input moves to a compact top bar; results in two-column rows of furigana headword and numbered senses with part-of-speech labels, plus a kanji side column), and calm reading pages for words; a crimson accent (#c8203c) with palette presets and a dark mode; a crimson 辞 hanko seal as the logo; a serif font stack (Hiragino Mincho ProN, Noto Serif JP) for Japanese and English (phase 10)
- **D165:** Sentence breakdown is In-Scope in phase 10 (from S2): `POST /api/v1/parse` with the text in the body, so no URL limit applies and the app sets no length limit; the breakdown row shows automatically in search results when Japanese input splits into more than one word
- **D166:** Premade lists get a catalogue page, paged list pages and "Copy to my lists" into a device list, in phase 10
- **D167:** Theme: dark mode follows the system until the learner picks; dark mode and palette are kept in `localStorage` on the device (synced settings stay S16); presets are Crimson (`#c8203c`) and Burgundy (`#a3182f`) only (Vermilion, Plum and Ink only dropped); every token lives in one file and its values are tuned after implementation to pass N4.1 (amends D164's presets)
- **D168:** Device lists hold up to 50,000 entries (was 5,000), and import accepts files up to 50 MB or 50,000 rows (was 5 MB or 5,000), so a copied premade list fits and any list round-trips
- **D169:** Merge mode: push + PR
- **D170:** Phase 10 test seams: web app page and App-level component tests (Vitest + RTL + MSW, D162) with fake-indexeddb and axe on every new page; services `@WebMvcTest` controller tests plus module ITs on seed data; the Playwright smoke test gains one path (search 私は学生です, see the breakdown, add 学生 to a list, export CSV); `.apkg` is checked by a manual import into Anki desktop (extends D162)
- **D171:** Anki, CSV and TSV files are built and read by the services' `lists` module through stateless POST endpoints: export takes a list's entry ids and field choices and returns the file; import takes the file and returns its rows; nothing is stored
- **D172:** `POST /api/v1/parse` lives in the `parsing` module, which now depends on `vocabulary`; the word-to-`ent_seq` and furigana linking moves from `sentences` into `parsing`, and `sentences` reuses it; each distinct dictionary form is looked up once, in one batch exact-match call added to `VocabularyApi`
- **D173:** One layout route holds the single search input for every page (R37.2); results live at `/search?q=&types=&lang=&page=`, so reload, back and shared links work
- **D174:** The breakdown row sits directly below the search input, above the results; `/parse` runs after the search response reports Japanese input, the row shows at 2+ words, and a failed or slow parse hides the row without blocking results
- **D175:** Search history is the newest 50 searches in `localStorage`, a repeat moves to the top, on by default; the History page lists them with Clear and an off switch
- **D176:** Import matching: rows with type and id columns (this app's own exports) match exactly; otherwise the first column is looked up, a single kanji as kanji, else an exact vocabulary writing or reading match; 0 or 2+ matches go to the import report; 4 requests at a time, with progress and cancel
- **D177:** Batch id reads, up to 100 ids each and returning retired entries (D76): `GET /api/v1/vocabulary?ids=`, `/kanji?chars=`, `/names?ids=`, `/sentences?ids=`; device list pages show 50 entries a page, and import and copy reuse them
- **D178:** Backup JSON carries a version number; restore shows how many lists the device and the file each hold, then the learner picks Replace all or Merge (a name clash gets " (restored)")
- **D179:** Device lists use the `idb` wrapper over IndexedDB; tokens live in one `tokens.css` of custom properties for both themes and both presets, an inline script in `index.html` applies the saved theme and palette before first paint, and a lint rule bans hex colours, font families and durations elsewhere (N4.6)
- **D180:** The radical picker, drawing pad and search options open as tool popovers anchored below the search input, overlaying the page; one open at a time; a click outside, Esc or the icon closes it (amends D115's "beside the search box")
- **D181:** The type selector and the Auto | Japanese | English toggle move from the search form's `<details>` into the options popover; `#tags` still work (R20.5, R20.7)
- **D182:** Colours, buttons, tags and popover surfaces follow the focus prototype: paper `#fffcfb` (the prototype's `#fffafa` read too pink on screen; replaces the neutral `#fafafa`), `--tag` on tags and POS, crimson kanji, and a shadow on tool popovers as the one exception to "no shadows"
- **D183:** The radical picker loads matches 100 at a time with a More button, groups them by stroke count with headings that filter through `strokes=`, and greys out radicals that can't combine through `GET /api/v1/radicals?selected=` (S1 promoted to R40)
- **D184:** The three tool icons show on home too, at the right end of the home search (amends R37.1)
- **D185:** Picking a kanji in a tool popover appends it to the input and leaves the popover open; the drawing pad clears for the next kanji
- **D186:** The kanji stroke-order drawing is the one animation allowed to move `stroke-dashoffset`, still off under reduced motion (amends R37.8)
- **D187:** Tool icons are Phosphor SVGs (MIT), copied inline and credited on the about page; SF Symbols are excluded by Apple's licence
- **D188:** Phase 18 also fixes phase 10's open issues: the token lint gaps and DrawingPad's inline border, the per-type table in `entries.ts` and shared VocabRow/NameRow markup, and DrawingPad.test's fixed sleep (R42)
- **D189:** Phase 18 test seams: App-level component tests (Vitest + RTL + MSW, D162, D170) with axe for the front-end, `@WebMvcTest` on `RadicalController` plus `KanjiModuleIT` on seed data for R40, and `lint.test.ts` for R42.1; no Playwright spec: R38.1's layout and N4.2 at 360 px are checked by hand by the user as the UI changes
- **D190:** Tool popovers are one shared React `ToolPopover` component positioned under the search form; the layout holds which popover is open; an outside `pointerdown` listener closes it, ignoring clicks inside the search form, so typing in the input keeps it open; Esc closes it and returns focus to its tool icon
- **D191:** `GET /api/v1/radicals?selected=` keeps each radical's `kanjiCount` (alone) and adds an always-present `available` boolean; with no `selected`, `available` is `kanjiCount > 0`; selected radicals are available; same groups and order as R2.4
- **D192:** Tool icons are Phosphor Light `PencilSimple` (drawing pad), `SquaresFour` (radical picker) and `SlidersHorizontal` (options), inline SVG coloured by `currentColor`
- **D193:** Buttons: one base rule resets every `<button>` to inherit font and colour and drop the browser look; `.btn` (bordered action), `.btn-text` (link-like) and `.btn-icon` (tool icon) add the three styles; no Button component
- **D194:** The top bar on inner pages is seal | centred search | links and toggles
- **D195:** Dark and Palette are Phosphor icon toggle buttons with `aria-pressed`
- **D196:** The top bar's links and toggles collapse into the menu below 960 px, not 760 px; page layout still switches at 760 px
- **D197:** On mobile browsers, navigation is a menu icon with a collapsible panel (the mobile web only, not a native mobile front end)
- **D198:** The menu panel behaves like a tool popover: one open at a time, Esc and outside click close it, focus returns to its icon
- **D199:** The results filter chips are the type selector's state: they set `types=` and rerun the search
- **D200:** The four changes and the drawing-pad and picker spacing land in phase 18 as new tasks, not as a new phase
- **D201:** The results filter chips are multi-select toggles, like the type selector's checkboxes; clicking an active chip turns it off, and no chip on means vocabulary + kanji
- **D202:** The filter chips show on a search with no results, above the empty-state message (R20.6)
- **D203:** The mobile kanji strip is one row of kanji characters, each a link to its kanji page, that scrolls sideways inside the strip, never the page
- **D204:** Nav links are `.btn-text` in ink with accent fading in on hover, and the current page in accent
- **D205:** The palette is a menu of six Wada accent and tag pairs (Crimson plus five) opened from the Palette icon
- **D206:** The radical picker is a wider popover (about 670 px) with matches above and one radical row per stroke count
- **D207:** History and lists rows are a simpler form of the search rows, not cards
- **D208:** The palette colours are the same in both themes, with one exception: Carmine Red's accent is #b8343f in dark mode (3.07:1 on #1b1617; light stays #a62c37), its tag unchanged. Only in dark mode, tags render their text in --ink with the palette's tag colour as the border, so small text stays readable. Accent links in dark mode get a recorded N4.1 exception: 3:1, not 4.5:1
- **D209:** The second round of the user's feedback lands in phase 18 as new tasks, like D200
- **D210:** The results page fetches the kanji column with its own `types=kanji` request, and one pager drives both columns (page count = the larger); D125's mixed ranking stays for the API
- **D211:** The radical picker maps radkfile stand-ins to their real radical forms for display only, through one table in the front end; the API and stored data keep radkfile's characters
- **D212:** Options popover changes apply at once on a results page and on the next search elsewhere
- **D213:** Text inputs take the search box's underline style; disabled radicals drop to 25% opacity with no border and a not-allowed cursor
- **D214:** The options popover reuses the chips' toggle style for types and a segmented control for language; text inputs show focus as a thicker accent rule
- **D215:** Light `--quiet` is `#7a6d6d`, darkened from `#8a7c7c` so quiet text passes 4.5:1 (N4.1)
- **D216:** Dark `--popover` is `#151011`, darker than the page, so every palette's dark accent is at least 3:1 on it (R37.7, N4.1, D208)
- **D217:** The next phase holds the drawing pad fix, results per page, example search patterns, the sentence word picker, the Sentences results fix and the reader; it comes before phase 06
- **D218:** Breakdown row words select what is searched instead of linking to word pages; the first word is selected by default, and the whole sentence stays in the search box. Words on sentence pages open that word's results too (amends D165, D174)
- **D219:** The results-per-page control sits on the results page; the choice is kept in the URL and on the device
- **D220:** The reader's file conversion is stateless: the service keeps no file or text; books and reading positions live in the browser
- **D221:** PDF and EPUB intake share one services module, with their logic decoupled
- **D222:** The menu, the sentence word picker and the reader are prototyped before the next phase is built
- **D223:** Example search patterns show on their own page, opened by an empty search; the home page stays as it was
- **D224:** The reader opens EPUB only at first; PDFs are Stretch (S40, S41)

## Open Questions

- **O4:** Deployment: hosting shape (Fargate + Elastic Cloud, or one box with Compose), hosted ES (must speak 9.x), CI/CD, tracing, and the final budget (tentative $100–200/month) (advice: decide with the updater): after every application runs in a container. It affects R15, N5.1, N5.6 and U15.
- **O16:** Observability design (N2.4, N2.6; U16 is decided): OpenTelemetry vs Elastic APM, log shipping, JSON logs, dashboards: needs its own design session, with the updater.
- **O19:** Rate limit numbers for N5.2: decide at deploy time (O4).
- **O22:** Does a dropdown menu (Search as the default and home page, History, Lists, About) replace today's navigation, and on which pages and widths? The user decides from a prototype; it affects R37.1, R37.3 and R43.
- **O23:** How does the sentence word picker look and behave (R35.2, R35.3), for example for particles and words with no entry? It works like jisho but is styled like the rest of this app (VISUAL-IDENTITY.md). The user decides from a prototype.
- **O24:** Reader: its look, its exact functions, adding and removing books, the file size limit, vertical text, and the module name (`fileio` or `fileintake`). The user decides from a prototype; it blocks the final wording of R46.

_None open._
