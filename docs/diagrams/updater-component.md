# Updater component — component diagram

The updater (`japanese-dictionary-updater-component`, a Spring Boot app) downloads the open dictionary sources on a cron schedule, on startup (docker profile) or on demand through a bearer-token admin API, and is the only writer of the dictionary data in Postgres and Elasticsearch. A hub of shared pieces (scheduler, version check, retirement guard, hashing and batching helpers) drives six spoke modules, one per feed. Each spoke runs fetch, then hash check against `source_version`, then parse, then upsert to Postgres (and, for `jmdict` and `tatoeba`, mirror to Elasticsearch), then retire entries the new file dropped. `jmdict` runs first because `furigana` and `jlpt` match against its entries.

```mermaid
flowchart LR
    admin(["Admin caller<br/>[Bearer JWT]<br/>curl or tooling"])
    idp["AWS Cognito<br/>[Identity provider]<br/>Issues admin JWTs in prod"]
    edrdg["EDRDG FTP<br/>[HTTP download]<br/>JMdict, JMnedict, KANJIDIC2, RADKFILE, examples.utf"]
    gh["GitHub<br/>[HTTP download]<br/>KanjiVG release, JmdictFurigana release, OpenJLPT pinned commit"]

    subgraph updater["Updater container [Spring Boot]"]
        direction LR

        subgraph hub["Hub (shared)"]
            trigger["Triggers<br/>[Spring scheduling]<br/>UpdateScheduler, StartupUpdateRunner"]
            api["Admin API<br/>[Spring MVC and Security]<br/>UpdateController, SecurityConfig"]
            versioning["Source versioning<br/>[JPA]<br/>SourceVersionService, content hash"]
            guard["RetirementGuard<br/>[Spring bean]<br/>Decides which dropped entries to retire"]
            helpers["Helpers<br/>[Utility]<br/>Hashing, Batches, XmlStreams"]
        end

        subgraph spokes["Spokes (DataSourceModule per feed)"]
            jmdict["JMdict spoke<br/>[Module + StAX parser]<br/>Words, readings, senses"]
            jmnedict["JMnedict spoke<br/>[Module + StAX parser]<br/>Names"]
            kanji["Kanji spoke<br/>[Module + 3 sub-sources]<br/>KANJIDIC2, RADKFILE, KanjiVG"]
            tatoeba["Tatoeba spoke<br/>[Module + parser]<br/>Example sentences"]
            furigana["Furigana spoke<br/>[Module + JDBC store]<br/>Furigana segments"]
            jlpt["JLPT spoke<br/>[Module + parser]<br/>Sets vocab_entry.jlpt"]
        end

        flyway["Schema migrations<br/>[Flyway]<br/>db/migration V1 to V8"]
    end

    pg[("Postgres<br/>[Database]<br/>Dictionary tables and source_version")]
    es[("Elasticsearch<br/>[Search index]<br/>vocab and example sentence indexes")]

    admin -->|"POST or GET /admin/updates"| api
    api -.->|"validates JWT"| idp
    api -->|"run in background"| trigger
    trigger -->|"cron or startup: run every module"| jmdict
    trigger --> jmnedict
    trigger --> kanji
    trigger --> tatoeba
    trigger --> furigana
    trigger --> jlpt

    jmdict -->|"download"| edrdg
    jmnedict -->|"download"| edrdg
    tatoeba -->|"download"| edrdg
    kanji -->|"download"| edrdg
    kanji -->|"download"| gh
    furigana -->|"download"| gh
    jlpt -->|"download"| gh

    jmdict -->|"hash check and mark"| versioning
    jmnedict --> versioning
    kanji --> versioning
    tatoeba --> versioning
    furigana --> versioning
    jlpt --> versioning
    jmdict -->|"retire missing"| guard
    jmnedict --> guard
    kanji --> guard
    tatoeba --> guard
    furigana --> guard
    jmdict -.->|"uses"| helpers

    versioning -->|"source_version rows"| pg
    jmdict -->|"upsert entries"| pg
    jmnedict -->|"upsert names"| pg
    kanji -->|"upsert kanji, radicals, strokes"| pg
    tatoeba -->|"upsert sentences"| pg
    furigana -->|"replace segments"| pg
    jlpt -->|"UPDATE jlpt level"| pg
    jmdict -->|"index and delete docs"| es
    tatoeba -->|"index and delete docs"| es
    flyway -->|"migrates on startup"| pg
```

## Components

| Component | Key classes / packages | Responsibility |
|---|---|---|
| Triggers | `hub/UpdateScheduler`, `hub/StartupUpdateRunner` | Runs every `DataSourceModule` on `updater.schedule.cron` (default 3am daily), or in the background on startup when `updater.run-on-startup=true`; one failed module does not stop the others. |
| Admin API | `hub/UpdateController`, `hub/SecurityConfig`, `hub/CognitoJwtDecoderConfig`, `hub/StubJwtDecoderConfig` | `GET /admin/updates` lists spoke ids, `POST /admin/updates[/{id}]` queues runs (202). Bearer JWT, caller must be in the `updater-admin` group; Cognito decoder in prod, stub dev token otherwise. |
| Source versioning | `hub/SourceVersionService`, `SourceVersion`, `SourceVersionRepository` | Stores a content hash per feed id; a spoke skips parsing when the hash is unchanged and marks it only after a full successful run. |
| RetirementGuard | `hub/RetirementGuard` | Given active keys and keys seen in the new file, returns the dropped ones in batches, unless that would retire more than the per-feed guard allows (default keep 98 percent). |
| Helpers | `hub/Hashing`, `hub/Batches`, `hub/XmlStreams` | SHA-256 of a downloaded file, bounded key batches, shared XML stream setup. |
| JMdict spoke | `spokes/jmdict/` (`JmdictModule`, `fetch`, `parse`, `domain`, `search`) | Downloads JMdict_e, StAX-parses into `VocabEntry`, `Reading`, `Sense` in 1000-row batches, mirrors each into the `vocab` Elasticsearch index, then retires missing entries. Ordered first. |
| JMnedict spoke | `spokes/jmnedict/` | Downloads and parses names into `NameEntry` rows in Postgres. |
| Kanji spoke | `spokes/kanji/` (`KanjiModule`, `kanjidic2`, `radkfile`, `kanjivg`, `fetch`, `domain`) | Runs three `KanjiSubSource`s (KANJIDIC2, RADKFILE, KanjiVG, whose release is located via GitHub releases) and upserts `Kanji`, `Radical` and stroke data through `KanjiUpserter`. |
| Tatoeba spoke | `spokes/tatoeba/` | Downloads `examples.utf`, parses sentences into `ExampleSentence` rows, mirrors to an Elasticsearch example sentence index, retires missing ones. |
| Furigana spoke | `spokes/furigana/` (`FuriganaModule`, `FuriganaStore`) | Downloads the pinned JmdictFurigana release, stores segments for writing and reading pairs that match a vocab entry (JDBC), deletes dropped pairs behind the guard. Postgres only. |
| JLPT spoke | `spokes/jlpt/` (`JlptModule`, `JlptFetcher`, `OpenJlptParser`) | Downloads the OpenJLPT files at a pinned commit and sets `vocab_entry.jlpt` by `ent_seq` with JDBC updates. |
| Schema migrations | `src/main/resources/db/migration/V1` to `V8` | Flyway SQL migrations, applied against Postgres. |

## Sources

- `japanese-dictionary-updater-component/README.md`, `SOURCES.md`, `docker-compose.yml`
- `src/main/java/badee/updaterComponent/hub/` (`DataSourceModule`, `UpdateScheduler`, `StartupUpdateRunner`, `SecurityConfig`, `RetirementGuard`, `SourceVersionService`)
- `src/main/java/badee/updaterComponent/spokes/*Module.java` and their `fetch`, `parse`, `domain`, `search` packages
- `src/main/resources/application*.properties` (download URLs, cron, Postgres and Elasticsearch URIs)
