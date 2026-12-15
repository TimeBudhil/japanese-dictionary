# japanese-dictionary-services: Glossary

_Last updated: 2026-12-15_

## Terms

| Term | Meaning | Avoid |
|---|---|---|
| assumed word class | The word class a deinflection candidate is taken to have (`WordClass`, carrying its JMdict POS tag), so `search` can match it to vocabulary (D119) | |
| bare row | A `kanji` row with only KanjiVG stroke paths (radical forms such as ⺉); `codepoint IS NULL` identifies them | |
| candidate | A hit a module returns to `search` before ranking | |
| deinflection chain | The named steps from an inflected form back to its dictionary form (potential + negative + past) (D110) | |
| Dictionary service | This repo: the read-only dictionary API, a Spring Modulith monolith; writes nothing, reads Postgres + ES | |
| drawing pad | Front-end tool: draw a kanji, KanjiCanvas lists candidates in the browser (R21.3) | handwriting search |
| ent_seq | JMdict / JMnedict entry id; primary key of vocab and names | |
| feed / spoke | Updater terms: one tracked upstream file / the module importing one source | |
| Front-end | The temporary React + TypeScript web app in `japanese-dictionary-webapp/` (D108); keeps user lists, history and import/export on the device | |
| full load / snapshot | All feeds imported (~16 min) / its saved volumes (restore ~30 s) | |
| headwords / exampleFor | X12's keyword arrays on `example-sentence`: each index word's headword / those marked `~` (Tatoeba's checked good example) | |
| index words | `example_sentence.index_words`: a space-separated list of headwords, a loose link to vocab with no foreign key | |
| input language | `lang=auto\|ja\|en` on search, romaji first in `auto`, and the search box's Auto \| Japanese \| English toggle (R7.7, D116) | |
| JmdictFurigana | Furigana source (CC BY-SA), keyed by writing + reading, no `ent_seq` (D106) | |
| kana alternative | A second kana spelling of romaji (zu → づ besides ず), tried only when the main spelling finds nothing (D120); in `KanaConversion`, `kana` is the main spelling and `alternatives` the rest | |
| `kanji` (module) | Kanji, radicals, radical search (Postgres only) | |
| keb / reb | JMdict kanji writing / kana reading | |
| `lists` (module) | Premade read-only lists, and word of the day | |
| match tier | Ranking class: exact > deinflected > prefix > partial | |
| `names` (module) | Names, search by kanji, reading or translation (Postgres only) | |
| `normalization` (module) | Romaji → kana, era years, numerals; public API `NormalizationApi` | |
| old JLPT | `kanji.jlpt`: the old 1–4 scale, `oldJlpt` in the API | |
| OpenJLPT | Word-level JLPT source (CC BY-SA 4.0), each word carries a `jmdict_id` (D111) | |
| `parsing` (module) | Input type, deinflection, sentence splitting; public API `ParsingApi` | |
| quoted input | ASCII in double quotes (`"date"`): always searched as English, never converted to kana (D116) | ambiguous input |
| RADKFILE stand-in | A radical written as a kanji containing it (犯 for 犭); returned as stored | |
| retired entry | An entry whose key left upstream: its row is kept (with `retired_at`), its ES document deleted, so it is gone from search but still returned by id (D131) | deleted, archived |
| `search` (module) | Orchestrator: normalize, parse, call modules, rank | |
| seed / empty mode | How the dev stack starts: small seed data, or empty for a full load | |
| sense / gloss | One meaning of an entry / one English translation in it | |
| `sentences` (module) | Example sentences (Postgres + ES) | |
| ~~shell page~~ | _Retired 2026-12-15: the CloudFront rewrite is gone with D108 and X109._ | |
| type #tag / filter #tag | `#words`, `#kanji`, `#names`, `#sentences` pick the search type; any other `#tag` filters by POS or misc code (D112) | |
| Updater | `japanese-dictionary-updater-component`: scheduled import of upstream dictionary files; the only writer of Postgres + ES | |
| User service | Future, Stretch: learner accounts (Cognito) and syncing lists across devices (D94) | |
| `vocabulary` (module) | Vocab details (Postgres) + search candidates (ES); the template other modules copy | |
| Active entry | An entry the latest processed file of its feed still contains | |
| Entry | One top-level record under its stable upstream key (ent_seq, Tatoeba id, kanji character) | item, record, word |
| Feed | One upstream file tracked by content hash (`jmdict`, `kanji.radkfile`) | source file, dataset |
| Retire guard | The smallest share of active entries one run may leave active | |
| Spoke | The module that fetches, parses and stores one source; may own several feeds | plugin, connector |
| Sub-source | One of the three kanji feeds; each owns its own fields of a kanji row | |
| furigana segment | One piece of a word's reading: `{text, reading}`, where `reading` is null for kana; served in order, e.g. 食べる → 食:た, べる | ruby, reading chunk |
| word of the day | The one common, non-retired word chosen by the UTC date, the same for every caller (R10.1) | daily word |
| premade list slug | The id of a premade list in the catalogue, e.g. `jlpt-n5`, `joyo-grade-1` (R8.1) | list id |
