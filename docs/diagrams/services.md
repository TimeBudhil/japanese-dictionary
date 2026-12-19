# Services — component diagram

`japanese-dictionary-services` is the read-only API of the dictionary: a Spring Boot modular monolith with one package per feature (vocabulary, kanji, names, sentences, search, parsing, normalization, lists). Each feature has a REST controller, a service behind a public `*Api` interface, and its own security chain and logging aspect. Vocabulary, kanji, names and sentences read Postgres through Spring Data repositories; vocabulary and sentences also query Elasticsearch through search clients. The webapp calls the `/api/v1/**` endpoints over HTTP. The services never write dictionary data: the updater (a separate application) fills Postgres and Elasticsearch, and the two share only those datastores. Arrows between feature modules go through the `*Api` interfaces.

```mermaid
flowchart LR
    webapp["Webapp<br/>[Browser SPA]<br/>Calls /api/v1 over HTTP"]
    updater["Updater<br/>[Separate application]<br/>Writes dictionary data"]
    pg[("Postgres<br/>[Database]<br/>Dictionary tables, read-only role")]
    es[("Elasticsearch<br/>[Search index]<br/>Vocabulary and sentence indexes")]

    subgraph svc["japanese-dictionary-services [Spring Boot]"]
        direction TB
        cross["Cross-cutting config<br/>[Spring Security, Filter]<br/>Root deny-all chain, RequestIdFilter, error handler"]
        searchc["Search module<br/>[Spring REST + service]<br/>Unified search, input reading, ranking"]
        vocab["Vocabulary module<br/>[Spring REST + service]<br/>Entry lookup and search"]
        kanji["Kanji and Radicals module<br/>[Spring REST + service]<br/>Kanji detail, filters, radical search"]
        names["Names module<br/>[Spring REST + service]<br/>Name lookup and search"]
        sent["Sentences module<br/>[Spring REST + service]<br/>Example sentences with segments"]
        parse["Parsing module<br/>[Spring REST + service]<br/>Sentence splitting, deinflection"]
        norm["Normalization module<br/>[Service]<br/>Romaji, kana, era and kanji numerals"]
        lists["Lists module<br/>[Spring REST + service]<br/>Lists, word of the day, import and export"]
        vsc["Vocabulary search client<br/>[Spring Data Elasticsearch]<br/>Queries the vocabulary index"]
        ssc["Sentence search client<br/>[Spring Data Elasticsearch]<br/>Queries the sentence index"]
        repos["Repositories<br/>[Spring Data JPA]<br/>Vocabulary, kanji, names, sentences"]
        aop["Module logging aspects<br/>[Spring AOP]<br/>Per-module call logging"]
    end

    webapp -->|"HTTP JSON"| searchc
    webapp -->|"HTTP JSON"| vocab
    webapp -->|"HTTP JSON"| kanji
    webapp -->|"HTTP JSON"| names
    webapp -->|"HTTP JSON"| sent
    webapp -->|"HTTP JSON"| parse
    webapp -->|"HTTP JSON, multipart"| lists

    cross -.->|"filters every request"| searchc

    searchc -->|"VocabularyApi"| vocab
    searchc -->|"KanjiApi"| kanji
    searchc -->|"NamesApi"| names
    searchc -->|"SentencesApi"| sent
    searchc -->|"ParsingApi"| parse
    searchc -->|"NormalizationApi"| norm
    lists -->|"VocabularyApi"| vocab
    lists -->|"KanjiApi"| kanji
    lists -->|"NamesApi, export"| names
    lists -->|"SentencesApi, export"| sent
    parse -->|"VocabularyApi"| vocab
    parse -->|"NormalizationApi"| norm
    kanji -->|"NormalizationApi"| norm
    sent -->|"ParsingApi"| parse

    vocab --> vsc
    sent --> ssc
    vocab --> repos
    kanji --> repos
    names --> repos
    sent --> repos
    vocab -.-> aop

    repos -->|"JDBC, read-only"| pg
    vsc -->|"HTTP"| es
    ssc -->|"HTTP"| es
    updater -.->|"writes"| pg
    updater -.->|"writes"| es
```

## Components

| Component | Key classes / packages | Responsibility |
|---|---|---|
| Cross-cutting config | `SecurityConfig`, `RequestIdFilter`, `UnexpectedErrorHandler`, `application.properties` | Catch-all security chain (opens API docs and health, denies the rest), request id for logs, 500 handling, datasource, Elasticsearch and CORS settings. |
| Search module | `search/controller/SearchController`, `SearchService`, `InputReader`, `RankingComparator` | `/api/v1/search`: reads the input, fans out to the other modules, ranks and pages the combined results. |
| Vocabulary module | `vocabulary/controller/VocabularyController`, `VocabularyService`, `VocabEntryReader`, `VocabularyApi` | `/api/v1/vocabulary`: entry detail and search, furigana and sense data. |
| Kanji and Radicals module | `kanji/controller/KanjiController`, `RadicalController`, `KanjiService`, `KanjiApi` | `/api/v1/kanji` and `/api/v1/radicals`: kanji detail, filters, radical groups. |
| Names module | `names/controller/NamesController`, `NamesService`, `NamesApi` | `/api/v1/names`: name entry lookup and search. |
| Sentences module | `sentences/controller/SentencesController`, `SentencesService`, `SentenceReader`, `SentencesApi` | `/api/v1/sentences`: lookup by id, by word, by query, with segments. |
| Parsing module | `parsing/controller/ParsingController`, `ParsingService`, `Deinflector`, `SentenceSplitter` | `/api/v1/parse`: splits sentences and deinflects words. |
| Normalization module | `normalization/services/NormalizationService`, `RomajiConverter`, `EraConverter`, `KanjiNumeralConverter` | Internal only (no controller): romaji to kana, era years, kanji numerals. |
| Lists module | `lists/controller/ListsController`, `ListsService`, `ListExporter`, `ListImporter`, `ApkgWriter` | `/api/v1/lists`: built-in lists, word of the day, export (including `.apkg`) and import. |
| Vocabulary search client | `vocabulary/integration/VocabSearchClient`, `VocabDocument` | Elasticsearch queries for vocabulary. |
| Sentence search client | `sentences/integration/SentenceSearchClient`, `SentenceDocument` | Elasticsearch queries for sentences. |
| Repositories | `*/repository/*Repository`, `*/models/*` entities | Spring Data JPA reads of Postgres (Hibernate `ddl-auto=validate`, Hikari read-only). |
| Module logging aspects | `*/aop/*LoggingAspect` | One logging aspect per feature module (vocabulary, kanji, names, sentences, lists). |

Each feature module also has its own `*/integration/*SecurityConfig` (security chain limited to its `/api/v1/<module>/**` path, public reads, stateless, CORS from `app.cors.allowed-origins`); these are folded into the module boxes above.

## Sources

- `japanese-dictionary-services/README.md` and `CLAUDE.md` (modular monolith, read-only API, updater shares only Postgres and Elasticsearch)
- `japanese-dictionary-services/src/main/resources/application.properties` and `application-prod.properties`
- `japanese-dictionary-services/src/main/java/baddee/japanese_dictionary_services/SecurityConfig.java` and each module's `integration/*SecurityConfig.java`
- `*/controller/*Controller.java` (request mappings), `*/services/*.java` (inter-module `*Api` fields), `*/repository/`, and the `Elasticsearch` search clients in `vocabulary/integration` and `sentences/integration`
