# japanese-dictionary

A Japanese dictionary: search words, kanji, names and example sentences, break a sentence into
words, keep study lists on your device, and export them to Anki, CSV or TSV.

One repo, three apps and one docs set:

| Folder | What it is |
|---|---|
| [`japanese-dictionary-webapp/`](japanese-dictionary-webapp/) | The web app (React, TypeScript, Vite), run locally |
| [`japanese-dictionary-services/`](japanese-dictionary-services/) | The read-only dictionary API (Spring Boot) on :8080 |
| [`japanese-dictionary-updater-component/`](japanese-dictionary-updater-component/) | Loads the dictionary data into Postgres and Elasticsearch |
| [`docs/`](docs/) | Requirements, plan, history. Start at [`docs/JUMPPOINT.md`](docs/JUMPPOINT.md) |

## Run the application

Needs Docker, JDK 25+ and Node 22+.

```bash
cd japanese-dictionary-services
docker compose up -d          # Postgres :5433, Elasticsearch :9201, small seed data
./mvnw spring-boot:run        # API on http://localhost:8080

cd ../japanese-dictionary-webapp   # in a second terminal
npm install
npm run dev                   # http://localhost:5173
```

The seed holds a few words only. For the whole dictionary, do a full load with the updater:
see [the services README](japanese-dictionary-services/README.md#run-it). Tests, lint and the
smoke test are in [the web app README](japanese-dictionary-webapp/README.md).
