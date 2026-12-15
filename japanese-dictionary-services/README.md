# japanese-dictionary-services

The read-only API of a Japanese dictionary app (vocabulary, kanji, names, example sentences).
Spring Boot modular monolith. All dictionary data is written by a separate repo, the updater
(`../japanese-dictionary-updater-component`); the two share only Postgres and Elasticsearch.

## The docs

| File | Holds |
|---|---|
| [`../japanese-dictionary/docs/JUMPPOINT.md`](../japanese-dictionary/docs/JUMPPOINT.md) | **Start here.** Read rules, doc index, the next phase and what blocks it |
| [`../japanese-dictionary/docs/REQUIREMENTS.md`](../japanese-dictionary/docs/REQUIREMENTS.md) | What the **whole app** must do, by module, with status tags; decisions (`D<n>`) and open questions (`O<n>`). Grep the id, don't read it whole |
| [`../japanese-dictionary/docs/PLAN.md`](../japanese-dictionary/docs/PLAN.md) | Ordered phases of R-ids; each phase's spec and tasks live in `../japanese-dictionary/docs/phases/NN-slug/` |
| [`../japanese-dictionary/docs/GLOSSARY.md`](../japanese-dictionary/docs/GLOSSARY.md) | The project's terms (modules, data words like bare row or retired entry) |
| [`../japanese-dictionary/docs/HISTORY.md`](../japanese-dictionary/docs/HISTORY.md) | Append-only archive: done work, each decision's why, the old CONTEXT notes on data caveats. Grep by id |
| [`CLAUDE.md`](CLAUDE.md) | Rules, including "Keeping the docs current": which doc each kind of change updates |
| [`written_reports/Architectures/`](written_reports/Architectures/) | Hand-drawn container diagrams (V03 is current, but it says MySQL; it's Postgres) |
The app-wide docs for this repo and the updater are one set at `../japanese-dictionary/docs/`
(merged 2026-12-15), which must sit next to this repo. The updater's own rows are R27–R29 and its
decisions D127–D138 there (D92).

Ids in the docs: `R<n>` in scope, `S<n>` stretch, `N<n>` non-functional, `X<n>` out of scope,
`D<n>` decision, `O<n>` open question, all in `../japanese-dictionary/docs/REQUIREMENTS.md`. The
updater's old `X<n>` and `U<n>` ids map to new ones in HISTORY (grep `merge-docs merged`).
For a decision's reasoning, grep `../japanese-dictionary/docs/HISTORY.md`.

## Coming back after a while

1. Read [`../japanese-dictionary/docs/JUMPPOINT.md`](../japanese-dictionary/docs/JUMPPOINT.md). It says where things stand and what to do first.
2. Check both repos are clean and up to date: `git status` and `git pull` here and in
   `../japanese-dictionary-updater-component`. The updater must sit next to this repo; the
   scripts below use that path.
3. Open the phase doc JUMPPOINT names, and grep [`../japanese-dictionary/docs/REQUIREMENTS.md`](../japanese-dictionary/docs/REQUIREMENTS.md)
   for its R-ids: module, status (`🔵` = built without Docker, not yet checked on data) and
   acceptance criterion.
4. Start the stack and run the app (next section).
5. When you need why something is the way it is, grep [`../japanese-dictionary/docs/HISTORY.md`](../japanese-dictionary/docs/HISTORY.md) for its id.

## Run it

Needs: JDK 25+, Docker, a POSIX shell for `docker/*.sh` (Git Bash on Windows).

```bash
docker compose up -d       # Postgres :5433, Elasticsearch :9201, seed data
./mvnw test                # needs no stack, no Docker
./mvnw verify              # also runs the *IT classes on Testcontainers (needs Docker, not the compose stack)
./mvnw spring-boot:run     # needs the stack; http://localhost:8080/swagger-ui.html
curl "localhost:8080/api/v1/vocabulary?q=日本"
```

The ports differ from the updater's own stack (5432/9200), so both can run at once.

CI (`.github/workflows/ci.yml`) runs `./mvnw -B verify` on every push and pull request.

**Two modes**, chosen when the volumes are first created. Init scripts only run on empty
volumes, so to switch, run `docker compose down -v` first.
- **Seed mode** (default): the schema and a small seed (11 words, 12 kanji, 2 names, 3 sentences).
- **Empty mode** (`DICTIONARY_SEED=false docker compose up -d`): no tables, for a full load.
  Never point the updater at a seed-mode database: Flyway can't adopt tables it didn't create.

**Full load** (the whole dictionary, ~16 min). Start in empty mode, then run the updater
against this stack *as the owner*, so the read-only role can read the tables Flyway creates:

```bash
docker compose down -v && DICTIONARY_SEED=false docker compose up -d

cd ../japanese-dictionary-updater-component
./mvnw spring-boot:run -Dspring-boot.run.arguments="--spring.profiles.active=local --server.port=8091 \
  --spring.datasource.url=jdbc:postgresql://localhost:5433/dictionary \
  --spring.datasource.username=dictionary_owner --spring.datasource.password=dictionary_owner \
  --spring.elasticsearch.uris=http://localhost:9201"
curl -X POST -H "Authorization: Bearer dev-token" localhost:8091/admin/updates   # all feeds
```

One feed only: `POST /admin/updates/{id}` with `jmdict`, `jmnedict`, `kanji` or `tatoeba`.

**Snapshots** save a full load so you don't repeat it:
`sh docker/snapshot.sh save` once, `sh docker/snapshot.sh restore` later (~30 s; it **deletes**
the current volumes first), `list` to see them. A snapshot only works with the same images, so
take a new one after a schema change or an image upgrade.

**Generated files**: never edit these by hand.

| File | Regenerate with | When |
|---|---|---|
| `docker/postgres/seed/schema.sql` | `sh docker/generate-schema.sh` | the updater adds a migration |
| `docker/postgres/seed/seed.sql`, `docker/elasticsearch/seed/*` | `python docker/generate-seed.py` (needs a full load) | schema change, or a new seed case |

After regenerating: `docker compose down -v && docker compose up -d`, then start the app.
It runs `ddl-auto=validate`, so a schema mismatch fails at startup.
