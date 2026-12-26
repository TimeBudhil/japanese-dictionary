# japanese-dictionary-services: Glossary

_Last updated: 2026-12-25_

## Terms

| Term | Meaning | Avoid |
|---|---|---|
| assumed word class | The word class a deinflection candidate is taken to have (`WordClass`, carrying its JMdict POS tag), so `search` can match it to vocabulary (D119) | |
| available radical | A radical that, added to the current selection, still matches at least one kanji; others are greyed in the radical picker (R39.3, R40.1) | |
| bare row | A `kanji` row with only KanjiVG stroke paths (radical forms such as ⺉); `codepoint IS NULL` identifies them | |
| breakdown row | The first row of search results for Japanese input that splits into several words: each word with furigana; the results below are the selected word's (R35.2, R35.3, D218) | |
| candidate | A hit a module returns to `search` before ranking | |
| deinflection chain | The named steps from an inflected form back to its dictionary form (potential + negative + past) (D110) | |
| device list | A learner's own list, kept in the browser (IndexedDB) on the device; a premade list is copied into one (R17, R36.3) | |
| Dictionary service | This repo: the read-only dictionary API, a Spring Modulith monolith; writes nothing, reads Postgres + ES | |
| drawing pad | Front-end tool: draw a kanji, KanjiCanvas lists candidates in the browser (R21.3) | handwriting search |
| ent_seq | JMdict / JMnedict entry id; primary key of vocab and names | |
| feed / spoke | Updater terms: one tracked upstream file / the module importing one source | |
| filter chips | The Vocabulary, Kanji, Names and Sentences chips above results; same state as the type selector, they set `types=` (R44.1, D199) | tabs |
| example search patterns | Clickable sample searches, shown when the search box is searched empty, each showing one kind of input the search accepts (R20.10) | |
| Front-end | The temporary React + TypeScript web app in `japanese-dictionary-webapp/` (D108); keeps user lists, history and import/export on the device | |
| full load / snapshot | All feeds imported (~16 min) / its saved volumes (restore ~30 s) | |
| headwords / exampleFor | X12's keyword arrays on `example-sentence`: each index word's headword / those marked `~` (Tatoeba's checked good example) | |
| icon toggle | A Phosphor icon button with `aria-pressed`: Dark in the top bar, and the Palette button that opens the palette menu (R43.2, D195) | switch |
| index words | `example_sentence.index_words`: a space-separated list of headwords, a loose link to vocab with no foreign key | |
| input language | `lang=auto\|ja\|en` on search, romaji first in `auto`, and the search box's Auto \| Japanese \| English toggle (R7.7, D116) | |
| JmdictFurigana | Furigana source (CC BY-SA), keyed by writing + reading, no `ent_seq` (D106) | |
| kana alternative | A second kana spelling of romaji (zu → づ besides ず), tried only when the main spelling finds nothing (D120); in `KanaConversion`, `kana` is the main spelling and `alternatives` the rest | |
| kanji strip | Below 760 px, the kanji shown as a compact strip above the vocabulary rows instead of the side column (R44.2) | |
| `kanji` (module) | Kanji, radicals, radical search (Postgres only) | |
| keb / reb | JMdict kanji writing / kana reading | |
| `lists` (module) | Premade read-only lists, and word of the day | |
| match tier | Ranking class: exact > deinflected > prefix > partial | |
| menu icon | The top bar's control that collapses History, Lists, About and the toggles below 960 px (R43.3, D196) | hamburger |
| menu panel | The panel the menu icon opens; it behaves like a tool popover (R43.3, D198) | drawer |
| `names` (module) | Names, search by kanji, reading or translation (Postgres only) | |
| `normalization` (module) | Romaji → kana, era years, numerals; public API `NormalizationApi` | |
| old JLPT | `kanji.jlpt`: the old 1–4 scale, `oldJlpt` in the API | |
| OpenJLPT | Word-level JLPT source (CC BY-SA 4.0), each word carries a `jmdict_id` (D111) | |
| options popover | The tool popover holding the type selector and the Auto \| Japanese \| English toggle (R38.4) | search options, details |
| palette combination | One of six accent and tag colour pairs: Crimson (default) plus five from Wada's colour combinations; kept on the device (R37.7, D205) | palette preset, scheme |
| palette menu | The tool popover the Palette icon opens, listing the six palette combinations as swatches (R43.2, D205) | |
| `parsing` (module) | Input type, deinflection, sentence splitting; public API `ParsingApi` | |
| premade list | A read-only list the dictionary service serves by slug, such as JLPT N5 or jōyō grade 1 (R8.1) | |
| quoted input | ASCII in double quotes (`"date"`): always searched as English, never converted to kana (D116) | ambiguous input |
| radical picker | Front-end tool: pick radicals, see kanji containing all of them, grouped by stroke count, click one to insert it (R21.1, R39) | kanji selector |
| RADKFILE stand-in | A radical written as a kanji containing it (犯 for 犭); returned as stored | |
| reader | The part of the app that opens an EPUB, looks up its words and saves them to device lists (R46) | |
| retired entry | An entry whose key left upstream: its row is kept (with `retired_at`), its ES document deleted, so it is gone from search but still returned by id (D131) | deleted, archived |
| seal | The crimson 辞 square that is the app's logo; it goes home (R37.3, D164) | hanko, logo |
| `search` (module) | Orchestrator: normalize, parse, call modules, rank | |
| seed / empty mode | How the dev stack starts: small seed data, or empty for a full load | |
| selected word | The word of the breakdown row whose results are shown; the first one by default (R35.3) | |
| sense / gloss | One meaning of an entry / one English translation in it | |
| sentence breakdown | Splitting Japanese text into its words, each with dictionary form, reading and `ent_seq`, by `POST /api/v1/parse` (R35, D165) | |
| `sentences` (module) | Example sentences (Postgres + ES) | |
| ~~shell page~~ | _Retired 2026-12-15: the CloudFront rewrite is gone with D108 and X109._ | |
| token file | The one front-end file holding every colour, font, spacing and motion value, tuned after implementation (N4.6, D167) | |
| tool icon | One of the three icons at the right end of the search input that opens a tool popover (R38.1) | |
| tool popover | A panel anchored below the search input that overlays the page: the drawing pad, the radical picker or the options popover; one open at a time (R38, D180) | modal, dropdown |
| top bar | The bar on every page but home: seal, centred search with tool icons, links and icon toggles; a menu icon below 960 px (R37.3, R43) | |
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
