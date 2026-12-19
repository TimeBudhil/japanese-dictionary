# Container diagram

The dictionary is a React web app that calls a read-only Spring Boot API. The API reads dictionary data from Postgres (as a read-only role) and searches it in Elasticsearch. A separate Spring Boot updater, run on a cron (03:00 by default) or through its admin API, downloads the open dictionary datasets and writes them into Postgres (schema owned by the updater, via Flyway) and Elasticsearch. The user's study lists, search history and theme stay in the browser's IndexedDB, never on the server. In production the updater's admin API is authenticated through AWS Cognito.

```mermaid
flowchart LR
    user(["User<br/>[Person]<br/>Searches words, kanji, names, sentences"])
    admin(["Operator<br/>[Person]<br/>Triggers data updates"])

    subgraph system["Japanese dictionary"]
        webapp["Webapp<br/>[React + TypeScript + Vite]<br/>Search UI, study lists, import and export"]
        idb[("Browser storage<br/>[IndexedDB]<br/>Device lists, history, theme")]
        api["Dictionary services API<br/>[Spring Boot, :8080]<br/>Read-only search and lookup API"]
        updater["Updater<br/>[Spring Boot, admin :8081 in compose]<br/>Downloads feeds, loads data, runs on cron"]
        pg[("Postgres<br/>[PostgreSQL 16]<br/>Dictionary data")]
        es[("Elasticsearch<br/>[9.4.8 + kuromoji + ICU]<br/>Search indexes")]
    end

    sources["Open dictionary sources<br/>[External]<br/>JMdict, JMnedict, KANJIDIC2, RADKFILE, KanjiVG, Tatoeba examples, JmdictFurigana, OpenJLPT"]
    cognito["AWS Cognito<br/>[External, prod only]<br/>Admin token validation"]

    user -->|"uses, browser"| webapp
    webapp -->|"reads and writes"| idb
    webapp -->|"REST/JSON over HTTP"| api
    api -->|"JDBC, read-only role"| pg
    api -->|"HTTP, search queries"| es
    admin -->|"REST + Bearer token"| updater
    updater -->|"validates JWT, prod"| cognito
    updater -->|"HTTPS download of feeds"| sources
    updater -->|"JDBC + Flyway, writes"| pg
    updater -->|"HTTP, indexes documents"| es
```

## Containers

| Name | Tech | Responsibility |
|---|---|---|
| Webapp | React, TypeScript, Vite (dev server :5173, runs locally) | Search UI over the API; study lists, history and theme kept in the browser |
| Browser storage | IndexedDB | Device lists, search history, theme and palette |
| Dictionary services API | Spring Boot, port 8080 | Read-only dictionary API (search, parse, import); CORS allow-list from `CORS_ALLOWED_ORIGINS` |
| Updater | Spring Boot; admin API `/admin/updates` (:8081 in compose) | Fetches the source feeds (hash-skips unchanged ones), loads Postgres and Elasticsearch, owns the schema (Flyway); cron `0 0 3 * * *` |
| Postgres | PostgreSQL 16 (:5433 in the services stack) | Dictionary data; the API connects with a read-only role |
| Elasticsearch | 9.4.8 with kuromoji and ICU plugins (:9201 in the services stack) | Search indexes, written by the updater and read by the API |
| Open dictionary sources | External (EDRDG files, KanjiVG, Tatoeba, GitHub releases) | Upstream data and their licences |
| AWS Cognito | External, prod profile only | Validates admin JWTs (group `updater-admin`); local and docker profiles use a stub dev token |

## Sources

- `README.md`
- `japanese-dictionary-webapp/README.md`
- `japanese-dictionary-services/docker-compose.yml`
- `japanese-dictionary-services/src/main/resources/application.properties` and `application-prod.properties`
- `japanese-dictionary-updater-component/README.md`
- `japanese-dictionary-updater-component/SOURCES.md`
- `japanese-dictionary-updater-component/src/main/resources/application.properties`, `application-docker.properties` and `application-prod.properties`
- `docker/elasticsearch/Dockerfile`
