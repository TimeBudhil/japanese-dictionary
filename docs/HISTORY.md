# japanese-dictionary-services: History

Append-only, newest at bottom. Not read by default; grep by ID.

## 2026-11-14 — Docs restructure (U10)

Archived word for word at commit `6ec308d`: the old `NEXT_STEPS.md` (done sections 2, 3, 6 and
the decisions U1–U9), both ADRs (their rules now live in `docs/CONTEXT.md`, their decisions in
`docs/PLAN.md` as U11 and U12), and the cross-repo task text from the dictionary service.

### NEXT_STEPS.md as of 2026-11-14


All four spokes (JMdict, JMnedict, Kanji, Tatoeba) are implemented, covered by unit and
Testcontainers integration tests, and verified end-to-end on real upstream data (2026-09-27).
Its history is in this repo's git log.

#### 1. Go live on AWS Cognito

The code is ready (`hub/CognitoJwtDecoderConfig`, `hub/SecurityConfig`); it needs a real user pool.

- [ ] Create (or pick) the user pool, an app client for admin callers, and a Cognito group
      `updater-admin` (or change `updater.admin.required-group`). Add admin users to the group.
- [ ] Configure the deployed environment: the `prod` profile already sets
      `updater.admin.stub-auth=false` and reads `COGNITO_ISSUER_URI`
      (`https://cognito-idp.<region>.amazonaws.com/<userPoolId>`) and `COGNITO_CLIENT_IDS`.
- [ ] Smoke-test with a real **access** token (ID tokens are rejected by design): expect 200 on
      `GET /admin/updates` for a group member, 403 for a non-member, 401 without a token.
- [ ] Once no environment uses the dev token, delete `hub/StubJwtDecoderConfig` and the
      `updater.admin.dev-token` / `stub-auth` properties.

#### 2. Schema migrations: done (2026-10-06)

Flyway owns the schema (`src/main/resources/db/migration`); Hibernate runs with
`ddl-auto=validate`, so an entity/schema mismatch fails startup. `V1__baseline.sql` is the
Hibernate-generated schema as of 2026-10-06 (verified identical via `pg_dump` diff).

- Schema changes: add a new `V<n>__<description>.sql`; never edit an applied one.
- Pre-Flyway databases with that exact schema are adopted as V1 by
  `spring.flyway.baseline-on-migrate=true` (the compose DB was, keeping its 2026-09-27 data).
  A DB whose schema differs from V1 (anything created before 2026-09-27) must be reset:
  `docker compose down -v` (from the repo root; this deletes the data volumes).

#### 3. Entries removed upstream: done (2026-10-06)

An entry missing from a changed upstream file is deleted from Elasticsearch and **retired** in
Postgres (`retired_at` set, row kept). It is un-retired and re-indexed if it comes back. Kanji
sub-sources clear only their own data, and a kanji is retired once no sub-source has it. The
guard `updater.<feedId>.retire-guard` defaults to 0.98. Policy and reasons:
`docs/adr/0001-retire-in-postgres-delete-from-search.md`.

- [ ] The future API backend must filter `retired_at IS NULL` (a view or a default repository
      filter there).
- [ ] Tune each feed's `retire-guard` from the logged `Retirement [<feed>]` counts once a few
      real releases have run. First real run (2026-10-06, against the 2026-09-27 load):

      | Feed | Active before | Retired | Notes |
      |---|---|---|---|
      | jmdict | 218,868 | 1 (`1905600` 深い霧) | ~37 new entries added; ES `vocab` = 218,867 = active rows |
      | jmnedict | 743,675 | 1 (`5540981` 天文科学館) | |
      | kanji.kanjidic2 | 13,108 | 0 | |
      | kanji.radkfile, kanji.kanjivg, tatoeba | | | unchanged upstream (hash-skip) |

      About 0.0005% per feed for 9 days of churn, far below the 2% the default guard allows.
- [ ] Not done: radicals that RADKFILE drops stay in `radical` (only kanji links are cleared).
      Purging long-retired, unreferenced rows is a possible later cleanup job.

#### 4. Run time of changed-file runs

V3 indexes the foreign-key columns. Without the indexes, updating existing JMdict entries
full-scanned the child tables for every entry (~25 entries/s, ~2.5 h). With them, a changed
JMdict file takes ~10 min and JMnedict ~4 min (2026-10-06). The rest of the time is
statement round trips: Hibernate deletes and inserts child rows one at a time, and `IDENTITY`
ids block insert batching. If run time matters, switch to `SEQUENCE` ids / bulk upserts.

#### 5. Jreibun: not ingested

Out of scope: it isn't openly licensed or publicly downloadable. See
`docs/adr/0002-open-data-sources-only-no-jreibun.md`.

#### 6. Profiles and local Docker stack: done (2026-10-23)

Spring profiles `local` (IDE), `docker` (compose service) and `prod` (AWS). There is no
default profile, so a start without one fails fast. `docker-compose.yml` runs
Postgres, Elasticsearch, `db-init` (creates the read-only `dictionary_reader` login) and the
updater, which runs every feed on start-up. Commands: root `README.md`. Profiles,
properties, env vars and logins: `docs/configuration.md`.

Verified 2026-10-23: `docker compose up --build` reused the existing data (218,867 active
vocab entries), `dictionary_reader` can read and gets "permission denied" on writes, the health
endpoint is UP, the admin API returns 401 without a token, and the image without a
profile fails on the missing datasource URL.

#### 7. AWS deployment notes (not started)

The `prod` profile is ready; the infrastructure is not. Decisions made so far:
RDS Postgres 16 and **Elastic Cloud** (ES 9.x; AWS OpenSearch doesn't work with the 9.x
client), secrets as plain env vars (`docs/configuration.md`), Cognito for the admin API.

- [ ] **Image**: build `Dockerfile` and push it to ECR. The build skips
      tests, so CI must run `./mvnw verify` (Testcontainers needs Docker) before it.
- [ ] **Runtime**: e.g. ECS Fargate. Run **exactly one** task: the cron is in-process,
      so two tasks would update every feed twice at once. More tasks would need a lock
      (e.g. ShedLock) or an EventBridge-scheduled task instead of `@Scheduled`.
- [ ] **Secrets**: inject `DB_*`, `ELASTICSEARCH_*` and `COGNITO_*` from Secrets Manager
      or SSM through the task definition's `secrets`. The app only reads env vars.
- [ ] **Cron time zone**: the container runs in UTC, so `0 0 3 * * *` means 03:00 UTC
      (locally too). Set `TZ` or change the cron if another time matters.
- [ ] **Memory**: the JVM uses 75% of the container memory (`-XX:MaxRAMPercentage=75`).
      Size the task from a measured JMdict run.
- [ ] **Network**: outbound HTTPS to the upstreams (EDRDG, GitHub releases for KanjiVG,
      Tatoeba) through a NAT gateway; inbound only from admin callers (internal
      ALB/VPN). Health check: `GET /actuator/health`.
- [ ] **RDS**: the datasource user owns the schema (Flyway runs as it on start-up).
      `db-init` is local only. Create the API backend's read-only role in RDS through
      infra (same grants as `docker/postgres/dictionary_reader.sql`, with a real password).
- [ ] **Elastic Cloud**: one API key for the updater (write `vocab`, `example_sentence`)
      and a separate read-only key for the API backend.
- [ ] Observability goes to its **own** Elasticsearch/Kibana, never the search cluster
      (see 8).

#### 8. Open items from the 2026-10-23 session

- [ ] **ELK monitoring, tracing and logging**: a separate design session. Decided: a
      separate Elasticsearch + Kibana for observability, never the search ES. Open:
      tracing (OpenTelemetry vs Elastic APM agent), log shipping (Filebeat, Logstash or
      an OTel collector), log format (structured JSON), and which metrics/dashboards.
      Actuator is in place (only `health` exposed).
- [ ] **Config server**: may replace the duplicated `local`/`docker` property files.
- [ ] **Container diagram** (`written_reports/Architectures/Container_Diagram_V03.JPG`):
      says MySQL; the relational DB is Postgres. Add the local Docker stack and the
      separate observability ES.
- [ ] **Overlapping runs**: admin-API and start-up runs share one queue, but the cron
      run uses the scheduler thread and can overlap a manual run of the same feed.
- [x] **Volume names**: _done 2026-11-14._ The compose file moved into this repo (U2) with
      default volume names; the old `updatercomponent_*` volumes were deleted.
- [ ] **Local Elasticsearch has no auth**: the API backend can write to it locally. A
      read-only ES user needs `xpack.security.enabled=true` in compose.
- [ ] **Cleanup**: remove `hibernate.dialect` (Hibernate warns HHH90000025: it's
      detected automatically); Spring Boot 4.1.2 is out (on 4.1.1).

#### 9. Decisions (2026-11-14, history restored + Docker run)

Made while testing this repo with the dictionary service (`~/repos/japanese-dictionary-services`).
The same decisions are in that repo's `docs/PLAN.md` (numbers in brackets). Rule [D70]: a
decision that changes this repo's code, schema, feeds or compose file is logged in both repos.

| # | Decision | Reason / impact |
|---|---|---|
| U1 | **This repo is the updater's home, with its full history** [O10 → D73]. It was created from an older commit (`b6fdd02`, 2026-09-26) of the earlier combined repository, so five later commits (integration tests, Flyway, retirement, FK indexes, profiles) were missing. They were restored with `git format-patch` + `git am`, keeping author and dates | The split was meant to move the newest code. The combined repository is retired; nothing should point to it |
| U2 | `docker-compose.yml` **moved here** from the combined repository's root, with `docker/postgres/dictionary_reader.sql`: build context `.`, `updater-*` container names, default volume names, ES **9.4.8** [D57] | A split repo needs its own stack. 9.4.8 is what the dictionary service runs; the client here is 9.4.5, which works with it. Testcontainers still use 9.4.5 |
| U3 | **Sense lists keep the JMdict order**: `@OrderColumn` `gloss_order` / `pos_order` / `misc_order` (0-based, PK with `sense_id`), Flyway **V4** [X118] | The first gloss is the most important; the dictionary service reads these exact names |
| U4 | V4 on an existing DB **deletes the unordered sense lists and forgets the `jmdict` feed version**, so the next run re-imports every entry [D61] | No order can be rebuilt from old rows. "Drop and re-import" (user's call), done by the migration instead of by hand. Until that run, senses have no glosses or tags |
| U5 | V4 **drops V3's `sense_*_sense_id_idx`** | The new PKs start with `sense_id`, so they index the foreign key; `everyForeignKeyColumnIsIndexed` accepts them |
| U6 | `KanjiFileFetcher` errors carry the **status, rate-limit headers and the first 300 body characters** [D69] | A one-off GitHub 403 could not be explained. The GitHub API call itself is already gone (KanjiVG's latest release comes from the `releases/latest` redirect) |
| U7 | Open [X120]: POS/misc are stored as the **expanded DTD text**, not codes | `JmdictModuleIT` asserts the expansion on purpose ("DTD entity expanded to its description"), so changing it is a design change here, not a bug fix |
| U8 | Open [D65]: check whether the order of `name_entry` arrays and kanji `meanings[]` matters | Before the dictionary service's kanji and names phases |
| U9 | The read-only login is **`dictionary_reader`** (was `api_reader`), created by `docker/postgres/dictionary_reader.sql` [D75] | One name in both stacks and in production. It names its reader, the dictionary service, whose config already defaults to it |

Superseded by the port (were today's fixes on the stale copy): the nested-repository flag
(the ported code uses a top-level `VocabEsRepository`), the `text` gloss / `text[]` stroke
paths (V1 already has them), and the ES version bump in the old compose file.

### docs/adr/0001-retire-in-postgres-delete-from-search.md


Status: accepted (2026-10-06)

When an entry's key disappears from a changed upstream file, the updater deletes its
Elasticsearch document and **retires** its Postgres row (`retired_at` is set, and the row and
its children are kept). Changed entries are updated in place under the same key, never deleted.
Search must stop showing removed entries, such as a JMdict duplicate that was merged away or a
deleted Tatoeba sentence. But the planned API backend will store entry ids in user lists, so the
rows must keep resolving. Retiring also makes a bad run reversible, and the row shows why an
entry disappeared.

#### Rules

- **When:** only at the end of a fully successful changed-file run. A failed or partial run, or a
  hash-skip, retires nothing.
- **Guard:** `updater.<feedId>.retire-guard` (default `0.98`) is the smallest fraction of active
  entries a run may leave active. A file below it retires nothing and logs a WARN, while its
  upserts still apply. A truncated gzip already fails the parse, so the guard only has to catch
  valid-but-wrong files (a partial mirror, a parser bug). Real removals are expected to be far
  under 1% per release. A false block costs little, because stale entries stay searchable until
  someone checks. A loose guard costs a lot: 90% on JMdict would allow ~21,800 removals in one run.
  Every changed-file run logs the would-retire count so the guards can be tuned from data.
  A blocked file is still marked processed, so its removals are re-checked only when upstream
  changes again. Lowering the guard applies from the next changed file.
  For a Kanji sub-source, the guard counts the characters that sub-source has data on, not all
  active kanji rows.
- **Un-retire:** a retired key that comes back is upserted with `retired_at` cleared and
  re-indexed.
- **Order:** Elasticsearch deletes go before the Postgres update. If the update fails, the rows
  are still active, so the next run deletes and retires them again.
- **Kanji:** KanjiDic2, RADKFILE and KanjiVG each own different fields of one row. A sub-source
  that no longer lists a character hard-deletes only its own data (a correction, not a removal).
  The row is retired once no sub-source has data on it.
- **Scope:** a spoke only retires rows of its own source (Tatoeba: `source = 'tanaka-corpus'`).

#### Consequences

- Anything that reads these tables (the future API backend) **must filter
  `retired_at IS NULL`**. Put that in one place there, as a view or a default repository filter,
  so it is hard to forget.
- Retired rows accumulate. Purging long-retired rows that nothing references is a possible later
  cleanup job, not done now.

#### Considered options

- **Hard delete everywhere:** this breaks stored ids and cannot be undone after a bad file.
- **Keep everything (the previous behaviour):** removed entries stay searchable forever.

### docs/adr/0002-open-data-sources-only-no-jreibun.md


Status: accepted (2026-10-06)

The updater only ingests sources with an open licence and a stable public download URL that a
scheduled job can fetch. Jreibun is listed next to Tatoeba under "example sentences" in
`written_reports/Architectures/Container_Diagram_V03.JPG`, but it is out of scope.
Version 1.0 (2026-09-10, 18,877 sentences) is distributed only through GSK: you apply by email
with a signed pledge form, pay ¥33,000 unless you are a GSK member, and receive the files by
manual file share. Use is limited to education, research and non-profit purposes. JMdict's own
examples file (`JMdict_e_examp.gz`, checked 2026-10-06) contains only Tatoeba sentences.

Sources: the Jreibun project page
(https://www.tufs.ac.jp/ts/personal/SUZUKI_Tomomi/jreibun/index-jreibun.html) and the GSK
catalogue entry (https://www.gsk.or.jp/catalog/gsk2026-a/).

#### Consequences

`example_sentence` stays keyed by the Tatoeba Japanese sentence id. The `(source, id)` re-key
that a second sentence source would need is not done. Do it only when an open second source
is added.

### Cross-repo tasks X111–X121, as tracked in the dictionary service until 2026-11-14


Tracked here so they're not forgotten. Do them in the updater repo.

| # | Task | Needed by |
|---|---|---|
| X111 | ✅ _Done in the updater (Flyway V1–V3 from its restored history, V4 for X118; ported 2026-11-14, D73). This repo reuses the migrations (D74)._ Replace `ddl-auto=update` with **Flyway** migrations. The updater owns the schema (D129) | Phase 0 (DDL reuse), schema stability |
| X112 | Add **kuromoji + ICU** multi-field mappings to `vocab` and `example-sentence` (keyword exact / kuromoji tokenized / edge-ngram prefix). Use a custom ES image with the plugins (D14) | Phases 1, 4, 7 (match quality) |
| X113 | Parse and store JMdict `<field>` (subject) and `<dial>` (dialect) tags on `Sense` (same pattern as `miscTags`), then re-import | Phase 8 |
| X114 | ✅ _Done: the ported `NEXT_STEPS.md` is current (D73)._ Update stale `NEXT_STEPS.md` (Kanji + JMnedict spokes are implemented) | housekeeping |
| X115 | (If needed) GIN / `pg_trgm` indexes on `name_entry` arrays via Flyway | Phase 3 |
| X116 | (Later) word-level JLPT source ingestion, once O3 is decided | Phase 8 |
| X117 | ✅ _Done in the updater (V1: sentence text is `text`; ported, D73). This repo's schema, seed and role script no longer handle large objects._ Map `example_sentence.japanese/english/index_words` to `text`, not `@Lob` (which makes Postgres `oid` large objects), e.g. `@JdbcTypeCode(SqlTypes.LONGVARCHAR)`. Do it as a Flyway migration (X111). Then update this repo's `01-schema.sql` and drop the per-LO grants. Reason: large objects need per-object `GRANT`s (no default privileges in Postgres 16), so the read-only role can't read full-load sentences | Phase 4 |
| X118 | _Shipped as updater Flyway **V4** (U3/U4): on an existing DB it drops the unordered rows and forces a JMdict re-import. This repo's `seed/schema.sql` includes V4._ ✅ _Done 2026-11-14 for `sense_gloss`/`sense_pos`/`sense_misc` (`@OrderColumn` in the updater's `Sense`; this repo's `01-schema.sql` regenerated). Still open: X113's tables when they exist, and checking the other spokes' arrays._ **Keep upstream order** for ordered lists. The updater loses it today: `Sense` glosses / POS / misc are `@ElementCollection` lists with no order column, so the order of the JMdict XML (most important gloss first) is not stored. Add `@OrderColumn` (e.g. `gloss_order`) to `sense_gloss`, `sense_pos`, `sense_misc` (and X113's `<field>`/`<dial>` tables) via Flyway (X111), then re-import. **This repo already expects these exact column names** (`gloss_order`, `pos_order`, `misc_order`, 0-based, PK `(sense_id, <x>_order)`); until X118 lands, `validate` fails against a real updater DB. Also check the other spokes for lists whose source order matters (e.g. `name_entry` arrays, kanji `meanings[]`). Readings and senses are fine: identity ids follow insert order. Then update this repo's `01-schema.sql` and add the matching `@OrderColumn` in `vocabulary/models/Sense` | Phase 1 (gloss display order) |
| X119 | _Superseded 2026-11-14 by the port (D73): the ported code already had its own fixes (top-level `VocabEsRepository`, `text` columns in V1, ES 9). Kept as a record of what the Docker run found._ ✅ _Done 2026-11-14_ (found by the Docker run). (a) The app could not start: the ES repositories are nested interfaces inside the `*IndexWriter` facades, which Spring Data skips by default, so the fix is `@EnableElasticsearchRepositories(considerNestedRepositories = true)`. (b) The compose ES was 8.15.3, but Boot 4.1's client is 9.x, and ES 8 rejects its `compatible-with=9` header (400), so ES is now 9.4.8 (D57). (c) Full loads failed on `varchar(255)`: one JMdict gloss is 354 chars and KanjiVG stroke paths are up to 377, so `sense_gloss.gloss` is now `text` and `kanji.stroke_paths` is `text[]` (`length = Length.LONG32`). An existing updater DB needs `ALTER ... TYPE text` (no Flyway yet, X111) | Phase 0/1 (full load) |
| X120 | _Note (2026-11-14): the updater asserts the expansion on purpose (`JmdictModuleIT`, "DTD entity expanded to its description", U7), and this repo's fixtures now use the expanded text (D77). Changing it is a design decision in both repos._ Store JMdict **entity codes** for POS/misc (`n`, `v1`, `exp`, `sl`), not the expanded DTD text (`noun (common) (futsuumeishi)`). The parser resolves the inline DTD entities today. Codes are short, stable, and what Phase 7 tag search and Phase 8 lists (`exp`, slang) want; the display text can be a lookup table. Needs a re-import | Phases 7, 8 |
| X121 | _Mostly resolved by the port: the GitHub API call is gone (KanjiVG's latest release comes from the `releases/latest` redirect), and failures now carry status, rate-limit headers and body (D69, U6). Pinning `updater.kanjivg.url` in production is still an option._ (Optional) KanjiVG's "latest release" lookup calls the GitHub API without a token, so it can get **HTTP 403** (rate limit; seen once 2026-11-14, fine on retry). Pin `updater.kanjivg.url` or send a token in production | Reliability |

## 2026-11-23 — Task lists moved to REQUIREMENTS.md (U17)

These PLAN.md sections left for the app-wide `REQUIREMENTS.md` in the dictionary service, to
keep one task list (its D95). Moved here word for word. Where each item went:
Cognito → R13.2, R13.3; image, CI → R15.1; one task → R15.2, S12; secrets → R15.3; cron time
zone → R12.1; memory → R15.5; network, KanjiVG pin → R15.6; RDS reader, ES keys → R15.4;
monitoring design → open question; overlapping runs → R12.6; local ES auth → S25; retire-guard
tuning → R12.7; radical cleanup → S10; bulk upserts → S8; config server → S26; container
diagram → S27; `hibernate.dialect` and Boot 4.1.2 → S28.

## Go live on Cognito

- [ ] Create the user pool, an app client for admin callers, and the group `updater-admin`.
- [ ] Set `COGNITO_ISSUER_URI` and `COGNITO_CLIENT_IDS` (the `prod` profile reads them).
- [ ] Smoke test with an **access** token: 200 for a group member, 403 for a non-member, 401
  without a token. ID tokens are rejected by design.
- [ ] Once no environment uses the dev token, delete `hub/StubJwtDecoderConfig` and the
  `updater.admin.dev-token` / `stub-auth` properties.

## AWS deployment (not started)

- [ ] Image: build the `Dockerfile`, push to ECR. The image build skips tests, so CI runs
  `./mvnw verify` first (Testcontainers needs Docker).
- [ ] Runtime, e.g. ECS Fargate, with **exactly one** task: the cron runs in-process, so two
  tasks would run every feed twice. More tasks need a lock (ShedLock) or an EventBridge schedule.
- [ ] Secrets: `DB_*`, `ELASTICSEARCH_*`, `COGNITO_*` from Secrets Manager / SSM as env vars.
- [ ] Cron time zone: the container is UTC, so `0 0 3 * * *` is 03:00 UTC.
- [ ] Memory: the JVM takes 75% of the container. Size it from a measured JMdict run.
- [ ] Network: outbound HTTPS to EDRDG, GitHub (KanjiVG) and Tatoeba; inbound only from admin
  callers. Consider pinning `updater.kanjivg.url`, since GitHub can rate-limit (once seen as a 403).
- [ ] RDS: the datasource user owns the schema. Create `dictionary_reader` through infra, with
  the grants from `docker/postgres/dictionary_reader.sql` and a real password.
- [ ] Elastic Cloud: one write API key for the updater (`vocab`, `example-sentence`), a separate
  read-only key for the dictionary service.

## Other open work

- [ ] Monitoring, tracing, logging: needs its own design session. Decided so far: U16.
  Open: OpenTelemetry vs Elastic APM, log shipping, JSON logs, dashboards.
- [ ] Overlapping runs: a cron run can overlap a manual run of the same feed (different threads).
- [ ] Local ES has no auth, so the dictionary service could write to it locally. A read-only ES
  user needs `xpack.security.enabled=true`.
- [ ] Tune each feed's `retire-guard` from the logged retirement counts after a few real releases
  (first run: about 0.0005% per feed, far below the 2% the guard allows).
- [ ] Radicals that RADKFILE drops stay in `radical`. A cleanup job for long-retired,
  unreferenced rows is possible later.
- [ ] Run time: a changed JMdict file takes ~10 min, mostly row-by-row statements. If that
  matters, switch to `SEQUENCE` ids and bulk upserts.
- [ ] A config server may replace the duplicated `local` / `docker` property files.
- [ ] The container diagram (in the dictionary service's `written_reports/`) says MySQL. Add the
  local stack and the separate observability ES.
- [ ] Cleanup: remove `hibernate.dialect` (detected automatically); upgrade to Boot 4.1.2.

Decision:
- **U17 — one task list.** Asked whether the updater should follow the services repo's
  workflow. Options offered: move the task lists into REQUIREMENTS.md and keep the committed
  `X<n>` specs here (advised). Chosen as advised; the README was reordered to match.

## 2026-11-23 — X118 done, X122 added, U18

X118 is done: kanji arrays and the `name_entry` arrays keep upstream order (the parser appends
`keb`, `reb` and `trans_det` in file order and keeps the first of each repeated name type).
X113's future tables get order columns as part of X113. Its text, as it stood in PLAN.md:

- [ ] **X118** — Check whether the order of `kanji.meanings[]` and the `name_entry` arrays matters
  and is kept. If it is lost, add order columns in a new migration. Needed before the service's
  kanji and names phases. (The sense lists already keep order: U3.)

X122 was added from the dictionary service's grilling session (its D97, which has the options
and reasoning). U18 mirrors the service's D96: updater changes are allowed from its sessions,
with the guardrails written there.

## 2026-11-23 — X115 built (without Docker)

X115 is built as `V5__name_search.sql`: `pg_trgm`, `name_entry_jp_text`, `name_entry_en_text` and
their two GIN trigram indexes, verbatim from the spec. `JmnedictModuleIT` gained a test that finds
a fixture name through both functions. Built without Docker, so the IT has not been run yet. The
services repo regenerates its `schema.sql` with `sh docker/generate-schema.sh`. Its text, as it
stood in PLAN.md:

- [ ] **X115** — Name search indexes. Needed now: unindexed, a names search page takes ~3 s on the
  full 743k rows; with these, 3–40 ms (a lone kana ~200 ms; measured 2026-11-16). The service's name search (its R29.2) already
  calls the two functions by these exact names, so its name search fails until this migration
  runs. Add as a new migration, verbatim:
  ```sql
  CREATE EXTENSION IF NOT EXISTS pg_trgm;
  -- Values joined by spaces, with a leading space, so `LIKE '% q%'` is a word-start match
  -- that the trigram index serves even for 2-character queries (田中). array_to_string is
  -- only STABLE, so it can't be indexed directly; these wrappers are IMMUTABLE.
  CREATE FUNCTION name_entry_jp_text(kanji text[], readings text[]) RETURNS text
      LANGUAGE sql IMMUTABLE PARALLEL SAFE
      AS $$ SELECT ' ' || array_to_string(kanji || readings, ' ') $$;
  CREATE FUNCTION name_entry_en_text(translations text[]) RETURNS text
      LANGUAGE sql IMMUTABLE PARALLEL SAFE
      AS $$ SELECT ' ' || lower(array_to_string(translations, ' ')) $$;
  CREATE INDEX name_entry_jp_text_idx ON name_entry USING gin (name_entry_jp_text(kanji, readings) gin_trgm_ops);
  CREATE INDEX name_entry_en_text_idx ON name_entry USING gin (name_entry_en_text(translations) gin_trgm_ops);
  ```
  The two indexes take ~90 MB on the full load. An IT asserts that both functions exist after
  Flyway. The service then regenerates its `schema.sql` (its D90, D91).

## 2026-11-23 — X122 done (built without Docker)

The tatoeba spoke now writes two keyword arrays to the `example-sentence` document: `headwords`
(each token's headword with `(reading)`, `[nn]`, `{form}` and `~` removed, in order, duplicates
dropped) and `exampleFor` (headwords of `~` tokens). `indexWords` and the Postgres table are
unchanged; no migration. `TatoebaParserTest` passes; `TatoebaModuleIT` compiles but was not run
(no Docker), so the service's R14.8 is 🔵 until the `tatoeba` feed is re-run. Its text, as it
stood in PLAN.md:

- [ ] **X122** — Sentence headwords, for the service's R4.2 (its D97). The tatoeba spoke parses
  `index_words` and adds two keyword arrays to the `example-sentence` document: `headwords`, each
  token's headword with `(reading)`, `[nn]`, `{form}` and `~` removed, in order, duplicates
  dropped; and `exampleFor`, the headwords of tokens marked `~`. `indexWords` stays as it is; no
  Postgres change. `TatoebaParserTest` covers `其の[01]{その}`, `猫(ねこ)[01]`, `食べる{食べない}`
  and a `~` token. Re-run the `tatoeba` feed. The service keeps its own copy of the mapping.

## 2026-11-26: Restructured existing docs into the standard set (X101–X110, O16–O19)

- **Archived:** `HELP.md` § (intro) → HISTORY.md, text below
  > The following was discovered as part of building this project:
  >
  > * The original package name 'baddee.japanese-dictionary-services' is invalid and this project uses 'baddee.japanese_dictionary_services' instead.
  >
  > # Getting Started
  >
  > ### Reference Documentation
  > For further reference, please consider the following sections:
  >
  > * [Official Apache Maven documentation](https://maven.apache.org/guides/index.html)
  > * [Spring Boot Maven Plugin Reference Guide](https://docs.spring.io/spring-boot/4.1.2/maven-plugin)
  > * [Create an OCI image](https://docs.spring.io/spring-boot/4.1.2/maven-plugin/build-image.html)
  > * [Spring Web](https://docs.spring.io/spring-boot/4.1.2/reference/web/servlet.html)
  > * [Spring Security](https://docs.spring.io/spring-boot/4.1.2/reference/web/spring-security.html)
  > * [Spring Data JPA](https://docs.spring.io/spring-boot/4.1.2/reference/data/sql.html#data.sql.jpa-and-spring-data)
  > * [Spring Data Elasticsearch](https://docs.spring.io/spring-boot/4.1.2/reference/data/nosql.html#data.nosql.elasticsearch)
  > * [Spring Boot Actuator](https://docs.spring.io/spring-boot/4.1.2/reference/actuator/index.html)
  > * [Config Client](https://docs.spring.io/spring-cloud-config/reference/client.html)
  >
  > ### Guides
  > The following guides illustrate how to use some features concretely:
  >
  > * [Building a RESTful Web Service](https://spring.io/guides/gs/rest-service/)
  > * [Serving Web Content with Spring MVC](https://spring.io/guides/gs/serving-web-content/)
  > * [Building REST services with Spring](https://spring.io/guides/tutorials/rest/)
  > * [Securing a Web Application](https://spring.io/guides/gs/securing-web/)
  > * [Spring Boot and OAuth2](https://spring.io/guides/tutorials/spring-boot-oauth2/)
  > * [Authenticating a User with LDAP](https://spring.io/guides/gs/authenticating-ldap/)
  > * [Accessing Data with JPA](https://spring.io/guides/gs/accessing-data-jpa/)
  > * [Building a RESTful Web Service with Spring Boot Actuator](https://spring.io/guides/gs/actuator-service/)
  >
  > ### Maven Parent overrides
  >
  > Due to Maven's design, elements are inherited from the parent POM to the project POM.
  > While most of the inheritance is fine, it also inherits unwanted elements like `<license>` and `<developers>` from the parent.
  > To prevent this, the project POM contains empty overrides for these elements.
  > If you manually switch to a different parent and actually want the inheritance, you need to remove those overrides.
- **Archived:** `written_reports/Archived/Architecture.md` § (intro) → HISTORY.md, text below
  >                     ====================
  >
  >        EDRDG / JMdict              KANJIDIC2
  >              │                         │
  >              │ XML                     │ XML
  >              ▼                         ▼
  >        ┌───────────┐             ┌───────────┐
  >        │  Fetcher  │             │  Fetcher  │
  >        └─────┬─────┘             └─────┬─────┘
  >              │                         │
  >              └──────────┬──────────────┘
  >                         ▼
  >                 ┌─────────────────┐
  >                 │   Raw staging   │
  >                 │                 │
  >                 │ version/hash    │
  >                 │ downloaded file │
  >                 └────────┬────────┘
  >                          │
  >                          ▼
  >                 ┌─────────────────┐
  >                 │    Importers    │
  >                 │                 │
  >                 │ JMdict parser   │
  >                 │ KANJIDIC parser │
  >                 │ JMnedict parser │
  >                 │ RADKFILE parser │
  >                 └────────┬────────┘
  >                          │
  >                          ▼
  >                 ┌─────────────────┐
  >                 │ Normalization / │
  >                 │   enrichment    │
  >                 └────────┬────────┘
  >                          │
  >                          ▼
  >              ┌───────────────────────┐
  >              │       Jisho DB        │
  >              │                       │
  >              │ words                 │
  >              │ readings              │
  >              │ senses                │
  >              │ kanji                 │
  >              │ names                 │
  >              │ radicals              │
  >              │ examples              │
  >              │ cross-references      │
  >              └───────────┬───────────┘
  >                          │
  >                  ┌───────┴────────┐
  >                  ▼                ▼
  >           search indexes      application
  >           / caches            API/web app
  >                  │                │
  >                  └───────┬────────┘
  >                          ▼
  >                      jisho.org
  >
  >
  >
  > # Example pipeline
  >                  EDRDG
  >                    │
  >                    │ new JMdict XML
  >                    ▼
  >           ┌──────────────────┐
  >           │ update detector  │
  >           └────────┬─────────┘
  >                    │
  >                    ▼
  >           ┌──────────────────┐
  >           │ download + verify│
  >           └────────┬─────────┘
  >                    │
  >                    ▼
  >           ┌──────────────────┐
  >           │ JMdict importer  │
  >           └────────┬─────────┘
  >                    │
  >                    ▼
  >         ┌───────────────────────┐
  >         │ staging Jisho database│
  >         └───────────┬───────────┘
  >                     │
  >           ┌─────────┴───────────┐
  >           ▼                     ▼
  >    normalize data         derive relationships
  >           │                     │
  >           └──────────┬──────────┘
  >                      ▼
  >              build search index
  >                      │
  >                      ▼
  >               validation tests
  >                      │
  >                      ▼
  >               publish release
  >                      │
  >                      ▼
  >                jisho.org
- **Archived:** `written_reports/CONTEXT.md` § (intro) → HISTORY.md, text below
  > How the service works and the rules it follows: only what the code can't tell you.
  > Tasks and decisions: [`PLAN.md`](./PLAN.md). Running it: [`README.md`](../README.md).
  >
  > _Last updated: 2026-11-23_
- **Archived:** `written_reports/CONTEXT.md` § The application → HISTORY.md, text below; GLOSSARY.md § Terms
  > A jisho.org-style Japanese dictionary, with learning features later. One repo per application:
  >
  > | Repo | Role | Writes | Reads |
  > |---|---|---|---|
  > | `../japanese-dictionary-updater-component` | **Updater**: scheduled import of upstream dictionary files | Postgres + ES | upstream files |
  > | this repo | **Dictionary service**: the read-only API | nothing | Postgres + ES |
  > | _future_ user service | Stretch: accounts and syncing lists across devices (D94) | its own store | this API |
  > | _future_ front-end | Web UI; user lists, history, import/export on the device (D94) | browser storage | this API |
  >
  > **Hard rules**
  > - The updater is the only writer of dictionary data. This service connects with a read-only role.
  > - The two never call each other. They share only the databases.
  > - No user accounts or user data in this service.
  >
  > ```
  > JMdict  JMnedict  KanjiDic2  KanjiVG  RADKFILE  Tatoeba   (upstream files)
  >                         ▼
  >       Updater: scheduled, hash-checked, idempotent
  >           ▼                          ▼
  >  Postgres (source of truth)    Elasticsearch (search copy)
  >           └────────────┬─────────────┘
  >                        ▼
  >    Dictionary service (this repo, modular monolith)
  >                        ▼
  >             Front-end / user service
  > ```
- **Archived:** `written_reports/CONTEXT.md` § The data → HISTORY.md, text below; GLOSSARY.md § Terms
  > | Data | Postgres | Elasticsearch | Source |
  > |---|---|---|---|
  > | Vocabulary | yes | index `vocab` | JMdict |
  > | Example sentences | yes | index `example-sentence` | Tatoeba |
  > | Kanji + radicals | yes | no | KanjiDic2, KanjiVG, RADKFILE |
  > | Names | yes | no | JMnedict (~740k rows) |
  >
  > The schema is the updater's Flyway migrations, copied in `docker/postgres/seed/schema.sql`. The
  > ES mappings are in `docker/elasticsearch/mappings/`. Read those for tables and columns.
  > What they don't show:
  > - **Retired entries.** When an entry leaves upstream, the updater sets `retired_at`, keeps the
  >   row and deletes the ES document. This service returns retired rows like active ones (D76).
  > - **Order.** Gloss, POS and misc lists keep JMdict order through their `*_order` columns.
  >   Readings and senses are in JMdict order only because the updater inserts them in order.
  > - **POS and misc tags** are the expanded text (`noun (common) (futsuumeishi)`), not codes (X10).
  >   JMdict `<field>` and `<dial>` tags are not stored (X3).
  > - `reading.kanji`: true = kanji writing (keb), false = kana reading (reb).
  > - `example_sentence.id` is the Japanese Tatoeba id. `index_words` is a space-separated list of
  >   headwords, a loose link to vocab with no foreign key. In ES, `indexWords` is one keyword (the
  >   whole string), so `word=` search needs X12's `headwords` array (D97).
  > - **Kanji.** Arrays are in KanjiDic2 / KanjiVG order. Every jōyō kanji has stroke paths.
  >   `codepoint` hex is mixed case as KanjiDic2 gives it (`732b`, `342E`); it is returned as stored.
  > - **Bare rows** come from KanjiVG: stroke paths only, no KanjiDic2 data and no radicals. 21 are
  >   radical forms or characters KanjiDic2 lacks (⺉, 々); 9 are CJK compatibility ideographs that
  >   look like ordinary kanji (令 U+F9A8, not U+4EE4). `codepoint IS NULL` identifies them.
  > - **RADKFILE stand-ins.** About 20 radicals are written as a kanji containing them (犯 for 犭,
  >   艾 for 艹, 尚 for ⺌, 化 for 亻); the API returns them as stored (D88).
  > - **Names.** `name_entry` arrays are in JMnedict order; `name_types` holds each type once. The
  >   lists are flat, so which reading goes with which writing is not stored. Name search depends on
  >   two functions and trigram indexes that the updater's X5 migration adds; until it lands (and
  >   `schema.sql` is regenerated), `GET /api/v1/names?q=` returns 500 (D91).
  > - `kanji.jlpt` is the **old** 1–4 scale (`oldJlpt` in the API). `source_version` and `flyway_schema_history` are the
  >   updater's bookkeeping; ignore them.
  > - ES has no `id` field in the updater's mapping. ES adds it dynamically, and vocab search sorts
  >   on `id.keyword` last for stable paging.
  > - Japanese ES fields use the default analyzer, so matching is exact characters only (X2).
- **Archived:** `written_reports/CONTEXT.md` § Modules → HISTORY.md, text below; GLOSSARY.md § Terms
  > Root package `baddee.japanese_dictionary_services`. One Spring Modulith module per feature:
  >
  > | Module | Job | Status |
  > |---|---|---|
  > | `vocabulary` | Vocab details (Postgres) + search candidates (ES) | done, **the template** |
  > | `kanji` | Kanji, radicals, radical search (Postgres only) | done |
  > | `names` | Names, search by kanji/reading/translation (Postgres only) | built, waits on X5 |
  > | `sentences` | Example sentences (Postgres + ES) | |
  > | `normalization` | Romaji → kana, era years, numerals | |
  > | `parsing` | Input type, deinflection, sentence splitting | |
  > | `search` | Orchestrator: normalize, parse, call modules, rank | |
  > | `lists` | Premade read-only lists | last |
  >
  > There is no shared module (D25). Three classes in the root package act before any module, and
  > no module imports them: `SecurityConfig` (catch-all chain that denies `/api` paths no module
  > claims), `RequestIdFilter` (request id in MDC and the `X-Request-Id` header),
  > `UnexpectedErrorHandler` (last-resort 500).
- **Archived:** `written_reports/CONTEXT.md` § Conventions every module follows → HISTORY.md, text below
  > Copy them from `vocabulary/`; the code shows how.
  > - **Public API:** one `<Module>Api` interface + the records it uses, in the module's base package.
  >   Sub-packages are internal. Other modules use only the API, never another module's tables (D37).
  > - **Sub-packages:** `aop/` (own logging aspect), `controller/`, `integration/` (ES clients, the
  >   module's own security chain + CORS), `models/` (read-only entities), `repository/` (read methods
  >   only), `services/` (implements the API).
  > - **Security:** each module's chain claims only its own `/api/v1/<module>/**` paths. Read the CORS
  >   origins from `app.cors.allowed-origins`.
  > - **Errors:** module exceptions extend `ErrorResponseException`. The API returns `Optional`; only
  >   the controller turns empty into a 404.
  > - **Paging and limits:** `page`/`size` as in D28; query text max 100 chars; ES-backed searches
  >   reject pages past 10,000 hits with a 400.
  > - **Entities:** read-only, children mapped one way, nullable booleans read as false, no N+1 (D35).
  > - **Tests:** `@WebMvcTest` with the module API mocked and the **real** security configs imported;
  >   fixtures are real entries (D77).
- **Placed:** `written_reports/CONTEXT.md` § Stack → REQUIREMENTS.md § Summary
- **Placed:** `written_reports/CONTEXT.md` § Glossary → GLOSSARY.md § Terms
- **Archived:** `written_reports/CONTEXT.md` § Integration tests → HISTORY.md, text below
  > - `*IT` classes extend `support/IntegrationTest`: full app, MockMvc, one shared Postgres and ES container started per JVM from the `docker/` init, mapping and seed files. The app connects as `dictionary_reader`. Surefire skips them; Failsafe runs them in `verify` (D99).
- **Archived:** `written_reports/HISTORY.md` § (intro) → HISTORY.md, text below
  > Archive. Not read by default (see `CLAUDE.md`). Newest entry first; entries are never edited.
  > Every decision id (`D<n>`, `X<n>`, `O<n>`) that left `PLAN.md` keeps its full text here.
- **Archived:** `written_reports/HISTORY.md` § 2026-11-14 — Docs restructure (D78) → HISTORY.md, text below
  > Archived word for word from `docs/PLAN.md` at commit `04462ac`: the status, the finished
  > phases 0 and 1 with their verification notes, the cross-repo task table, and the full decision
  > log (live decisions are repeated in short form in `PLAN.md`). Smaller choices (D38–D56, D58,
  > D60, D63, D72, …) and superseded ones (D13, D26, D31, D61, D62, D64, D66, D70) live only here.
  >
  > ### Status as of 2026-11-14
  >
  >
  > - Phase 0 is **done** and verified on a Docker machine _(2026-11-14)_: schema, ES mappings, app boot with `validate`, read-only role, seed dataset.
  > - Phase 1 (vocabulary) is **done** and verified against a full updater load _(2026-11-14)_: `validate` with the order columns, real ES queries, 6 SQL queries per 100-entry page, stable paging. `./mvnw test` is green (Modulith `verify()` + 21 controller tests).
  > - The Docker run found and fixed bugs in both repos (ES client/server versions, updater boot, column sizes, CRLF scripts). See X8, X9 and D57–D60.
  > - The updater repo was missing five commits of its own history (Flyway, retirement, FK indexes, profiles, integration tests). They were restored, plus X8 as Flyway V4 (D73, committed on branch `updater-history-and-sense-order`, not merged into `main` yet). This repo now follows Flyway: two stack modes (seed / empty for full loads, D74), `schema.sql` = the migrations, no large objects (X7). Phase 0 and 1 were re-checked on the Flyway-built schema (see the Phase 0 verify box).
  > - **Next: Phase 2 (kanji). A new session starts at [Phase 2, "Start here"](#start-here-handoff-written-2026-11-14).** Open decisions O5–O9 (Phase 1 template choices) are deferred by the user _(2026-11-13)_; the current behaviour stays until they are decided. O11–O14 (kanji design) are new and come first in Phase 2.
  >
  > ### Phase 0 — Foundation
  >
  > **pom.xml**
  > - [x] Remove `spring-cloud-starter-config`, the `spring-cloud.version` property, and the `spring-cloud-dependencies` BOM (D5).
  > - [x] Add the Postgres driver (`org.postgresql:postgresql`, runtime).
  > - [x] Add Spring Modulith (`spring-modulith-starter-core`, `spring-modulith-starter-test`, plus the `spring-modulith-bom`). **2.1.2**, built against Boot 4.1.2 (D9).
  > - [x] Add `springdoc-openapi-starter-webmvc-ui`. **3.2.0**, parent Boot 4.1.2 (D20).
  > - [x] Add `spring-boot-starter-validation` (for `@Min/@Max` on `page`/`size`, D28).
  >
  > **Config (`application.properties`)**
  > - [x] Datasource `jdbc:postgresql://localhost:5433/dictionary` with the **read-only role** `dictionary_reader` (D23), via env vars with local defaults (D27).
  > - [x] `spring.jpa.hibernate.ddl-auto=validate` (D3), `spring.jpa.open-in-view=false`.
  > - [x] `spring.elasticsearch.uris=http://localhost:9201`.
  > - [x] Actuator: expose `health,info` only.
  > - [x] CORS allow-list property `app.cors.allowed-origins` (one key for all modules, D25).
  > - [x] `spring.mvc.problemdetails.enabled=true` (D29), `spring.data.web.pageable.serialization-mode=via-dto` (D28), `logging.pattern.correlation` with `requestId` (D30).
  >
  > **Local infra (D16, D19)**
  > - [x] `docker-compose.yml`: `postgres:16` on 5433, `elasticsearch:9.4.8` on 9201 (same versions as the updater; was 8.15.3, see D57), with healthchecks and named volumes, plus a one-shot `elasticsearch-init` curl container.
  > - [x] Postgres init scripts (`docker/postgres/init/`):
  >   1. [x] `docker/postgres/seed/schema.sql` (was `init/01-schema.sql`): the updater's Flyway migrations V1–V4, concatenated by `sh docker/generate-schema.sh` (D74). Before the port it was generated from the updater's entities with Hibernate (D31).
  >   2. [x] `02-readonly-role.sh`: read-only role (`GRANT SELECT` on all tables, plus default privileges). Large objects need per-object grants (X7).
  >   3. [x] `docker/postgres/seed/seed.sql` (was `init/03-seed.sql`): seed data, **generated** by `docker/generate-seed.py` (D59). Both run from `init/01-seed-data.sh`, in seed mode only (D74). Sentences are plain `text` since X7, so no large-object grants.
  > - [x] ES: index mappings in `docker/elasticsearch/mappings/` (generated from the updater's documents, D31; add kuromoji/ICU fields once X2 lands, which needs a custom ES image with the plugins), loaded by `docker/elasticsearch/init.sh`. In seed mode it also bulk-loads `docker/elasticsearch/seed/<index>.ndjson` into an index it has just created (D72, D74).
  > - [x] Seed dataset (Postgres SQL + ES ndjson) covering edge cases: multi-reading word, kana-only word, conjugatable verb (る/う verbs), `common` vs non-common, slang misc tag, kanji with radicals and stroke paths, kana-only name, sentence whose `index_words` hit seeded vocab. Plus: two entries with the same kana (two exact hits for `あの`), a gloss over 255 characters. _(2026-11-14: 11 entries, 8 kanji, 2 names, 2 sentences, copied from a full load by `docker/generate-seed.py`, D59)_ Do not copy ids from `VocabularyControllerTests` (`1358280` 食べる, `1415370` たばこ): they were written from memory and are unchecked against JMdict; take real ids from the loaded data. _(2026-11-14: all seed ids come from the loaded data. `1358280` is really 食べる there (食べる / 喰べる / たべる), so the seed keeps it. `1415370` たばこ is still unchecked; it is not in the seed.)_
  > - [x] Document the "full load" steps (CONTEXT.md, "Running locally").
  > - [x] **Verify on a Docker machine** _(2026-11-14)_, all 4 pass (the CONTEXT.md section is removed):
  >   1. Schema: an updater booted on an empty Postgres matches `01-schema.sql` (`pg_dump --schema-only`; only column order and FK names differ). The other way round, the updater's `ddl-auto=update` makes no changes to a DB built from `01-schema.sql`. Fixes: Hibernate's `CHECK (x_order >= 0)` on the order columns; `sense_gloss.gloss` and `kanji.stroke_paths` are now `text` (X9).
  >   2. ES mappings: the live `vocab` and `example-sentence` mappings match the committed ones, plus the expected dynamic `id` (`text` + `id.keyword`). `vocab.json` now declares `id` (D58).
  >   3. The app boots with `validate`, `/actuator/health` is UP, `/swagger-ui.html` loads (on ES 9.4.8, D57).
  >   4. `dictionary_reader`: `SELECT` works, `INSERT` and `CREATE TABLE` are denied, seeded sentence large objects are readable (large objects are gone since X7).
  >   5. **Re-checked after the port** _(2026-11-14)_, on the Flyway-built schema (V1–V4): seed mode builds `schema.sql` + `seed.sql` without errors and the app passes `validate`; empty mode leaves the DB empty, Flyway applies V1–V4, a full load passes (219,080 entries, 743,691 names, 13,108 kanji, 147,836 sentences, ~16 min); the app passes `validate` on it, `dictionary_reader` reads sentence text directly, a 100-entry page still costs 6 SQL queries. The regenerated seed equals the old one except the sentence ids (now the Japanese Tatoeba ids, `170682` / `207310`).
  >
  > **App-level, root package (D25; replaces the `shared` module of D13)**
  > - [x] `SecurityConfig`: catch-all chain, `@Order(LOWEST_PRECEDENCE)`. Swagger UI/API docs, `/actuator/health|info` and `/error` open; deny all else. Stateless, CSRF/basic/form login off (D8). Each module's own chain + CORS comes with its first controller.
  > - [x] Errors: `UnexpectedErrorHandler` (last-resort 500 `ProblemDetail`, RFC 9457). 400/404 come from Boot's ProblemDetail handler and the modules' own `ErrorResponseException`s (D29).
  > - [x] `RequestIdFilter`: `X-Request-Id` in/out, MDC key `requestId`. The tracing backend stays open (O4) (D30).
  > - [x] Pagination convention: `page`/`size` with `@Min/@Max` per controller (default 20, max 100, over max → 400), `Page<Dto>` serialized `via-dto` (D28).
  >
  > **Tests / housekeeping**
  > - [x] `ModularityTests`: `ApplicationModules.of(JapaneseDictionaryServicesApplication.class).verify()` (D9).
  > - [x] `contextLoads` is `@Disabled` (needs a live DB/ES) (D22).
  > - [x] Rename `vocabularyRepository` → `VocabularyRepository` (empty interface for now). In Phase 1, extend `Repository<VocabEntry, Long>` with `find*` methods only, so no `save`/`delete` is exposed (read-only by design).
  >
  > ### Phase 1 — vocabulary
  >
  > - [x] `models/`: `VocabEntry`, `Reading`, `Sense` as `@Immutable` entities mapping the updater tables (D2). Collections are `sense_gloss`, `sense_pos`, `sense_misc`. Children are one-way `@OneToMany @JoinColumn(name="ent_seq")` with `@OrderBy("id")`; getters return unmodifiable lists. `Sense` lists have `@OrderColumn` (`gloss_order`/`pos_order`/`misc_order`), **assuming X8** (D35). Not yet checked by `validate` (needs Docker).
  > - [x] `repository/`: `findByEntSeq`, `findByEntSeqIn` on `Repository<VocabEntry, Long>`. No N+1: `readings`/`senses` use `@BatchSize(100)` (counts entries), the `Sense` lists use `@Fetch(SUBSELECT)` (one query per list, whatever the sense count), so a page of up to 100 entries costs 6 queries. `common`/`kanji` are `Boolean`, null reads as false. Not join fetch / entity graph: two `List`s in one fetch throw `MultipleBagFetchException` and multiply rows (D35).
  > - [x] `integration/`: read-only `VocabDocument` (index `vocab`, `createIndex=false`) + `VocabSearchClient` that returns `Page<VocabCandidate>` (`entSeq`, `MatchTier`, `common`) (exact on `kanji`/`readings`, prefix, gloss full-text) (D36). `MatchTier` and `VocabCandidate` are in the module base package (D37). Query JSON checked offline; not yet run against ES.
  > - [x] Public API (D37): `VocabularyApi` in the base package: `findByEntSeq` (`Optional`), `findAllByEntSeq(List)` (keeps input order), `findCandidates`, `searchEntries` (candidates → full entries, ES total). Implemented by `services/VocabularyService`; Postgres work is in `services/VocabEntryReader` (`@Transactional(readOnly)`), so the ES call holds no DB connection.
  > - [x] Entry detail type: `VocabEntryDetail` (`entSeq`, `common`, `kanji`, `readings`, `senses`) + `VocabSense` (`glosses`, `partsOfSpeech`, `miscTags`), records in the base package (D37). Written with Step 4, because the API returns them.
  > - [x] Deep-page guard: ES rejects `from + size > 10,000` (`index.max_result_window`). `VocabSearchClient` throws `VocabPageTooDeepException` (400, base package so `search` can catch it) before calling ES. A blank query is checked first and returns an empty page. A caller's `Sort` is dropped (page number + size only).
  > - [x] `controller/`: `GET /api/v1/vocabulary/{entSeq}` (404 if unknown), `GET /api/v1/vocabulary?q=&page=&size=` (`q` `@NotBlank`, max 100 chars; pagination per D28). Returns `VocabEntryDetail` / `Page<VocabEntryDetail>`; depends only on `VocabularyApi`. **Unreachable until the security chain below exists** (root chain denies `/api/**`).
  > - [x] _(done: `integration/VocabularySecurityConfig`, `@Order(100)` shared by all modules since paths don't overlap; CORS source built per chain, not a bean; allowed + exposed header `X-Request-Id`, no credentials, max age 1h)_ `integration/`: the module's `SecurityFilterChain` (`securityMatcher("/api/v1/vocabulary/**")`, `permitAll`, stateless, CSRF off, `@Order` before the root chain) and its CORS (`GET/HEAD/OPTIONS`, origins from `app.cors.allowed-origins`, expose `X-Request-Id`) (D25). This is the template for the other modules.
  > - [x] Exceptions (D29): `controller/VocabEntryNotFoundException` (404, controller-only), `VocabPageTooDeepException` (400, base package: thrown by `VocabularyApi`, D37). Both extend `ErrorResponseException`.
  > - [x] `aop/`: logging aspect for the module's service calls (D30). `VocabularyLoggingAspect` wraps every `VocabularyApi` method: DEBUG with time, WARN over 500 ms, DEBUG on failure (type only, rethrown). No arguments logged. Request id comes from `logging.pattern.correlation`, not added by hand. AspectJ comes in through `spring-boot-starter-data-jpa`.
  > - [x] Controller unit tests (MockMvc + Mockito + Hamcrest) (D22). `VocabularyControllerTests`: `@WebMvcTest` + `@MockitoBean VocabularyApi`, with the **real** root + module security chains imported. 21 tests: JSON shape, 404/400/500 ProblemDetails, validation (`q`, `page`, `size`), `via-dto` page metadata, root chain denies other `/api` paths, CORS preflight allow/deny, `X-Request-Id` echo + exposed. Template for the other modules.
  > - [x] **Verify on a Docker machine** _(2026-11-14, full updater load: 219,080 entries)_:
  >   1. `validate` passes for the vocab entities, with X8's order columns (now real in the updater).
  >   2. The query JSON works against the real `vocab` index (exact / prefix / gloss tiers; `q=日本` → 日本, then prefix hits; unknown id → 404 ProblemDetail; page 100 × 100 → 400).
  >   3. `searchEntries` with `size=100` costs **6** SQL queries, checked with `q=あ` (223 senses), `q=生` (166) and `q=run` (106).
  >   4. Stable paging: `id.keyword` (unique, from the dynamic `id` field) is now the last sort key in `VocabSearchClient`, with `unmapped_type: keyword` so an empty index does not fail (D58). `q=あ` and `q=生`, pages 0–2 × 100: 300 unique ids, same order on repeat.
  >   - Seen, not fixed: English queries have no exact tier until X2 (D36), so `q=cat` ranks 猫タワー above 猫. POS/misc are stored as the expanded DTD text (`noun (common) (futsuumeishi)`), not JMdict codes (`n`); see X10.
  > - Known limitation (review #7): if an id is in ES but not in Postgres, `searchEntries` skips it, and on the **last** page `PageImpl` recomputes `totalElements` from the shorter content. Only happens when the stores are out of sync. Documented on `VocabularyApi.searchEntries`; no fix planned.
  >
  > ### Cross-repo tasks (for `japanese-dictionary-updater-component`)
  >
  > Tracked here so they're not forgotten. Do them in the updater repo.
  >
  > | # | Task | Needed by |
  > |---|---|---|
  > | X1 | ✅ _Done in the updater (Flyway V1–V3 from its restored history, V4 for X8; ported 2026-11-14, D73). This repo reuses the migrations (D74)._ Replace `ddl-auto=update` with **Flyway** migrations. The updater owns the schema (D3) | Phase 0 (DDL reuse), schema stability |
  > | X2 | Add **kuromoji + ICU** multi-field mappings to `vocab` and `example-sentence` (keyword exact / kuromoji tokenized / edge-ngram prefix). Use a custom ES image with the plugins (D14) | Phases 1, 4, 7 (match quality) |
  > | X3 | Parse and store JMdict `<field>` (subject) and `<dial>` (dialect) tags on `Sense` (same pattern as `miscTags`), then re-import | Phase 8 |
  > | X4 | ✅ _Done: the ported `NEXT_STEPS.md` is current (D73)._ Update stale `NEXT_STEPS.md` (Kanji + JMnedict spokes are implemented) | housekeeping |
  > | X5 | (If needed) GIN / `pg_trgm` indexes on `name_entry` arrays via Flyway | Phase 3 |
  > | X6 | (Later) word-level JLPT source ingestion, once O3 is decided | Phase 8 |
  > | X7 | ✅ _Done in the updater (V1: sentence text is `text`; ported, D73). This repo's schema, seed and role script no longer handle large objects._ Map `example_sentence.japanese/english/index_words` to `text`, not `@Lob` (which makes Postgres `oid` large objects), e.g. `@JdbcTypeCode(SqlTypes.LONGVARCHAR)`. Do it as a Flyway migration (X1). Then update this repo's `01-schema.sql` and drop the per-LO grants. Reason: large objects need per-object `GRANT`s (no default privileges in Postgres 16), so the read-only role can't read full-load sentences | Phase 4 |
  > | X8 | _Shipped as updater Flyway **V4** (U3/U4): on an existing DB it drops the unordered rows and forces a JMdict re-import. This repo's `seed/schema.sql` includes V4._ ✅ _Done 2026-11-14 for `sense_gloss`/`sense_pos`/`sense_misc` (`@OrderColumn` in the updater's `Sense`; this repo's `01-schema.sql` regenerated). Still open: X3's tables when they exist, and checking the other spokes' arrays._ **Keep upstream order** for ordered lists. The updater loses it today: `Sense` glosses / POS / misc are `@ElementCollection` lists with no order column, so the order of the JMdict XML (most important gloss first) is not stored. Add `@OrderColumn` (e.g. `gloss_order`) to `sense_gloss`, `sense_pos`, `sense_misc` (and X3's `<field>`/`<dial>` tables) via Flyway (X1), then re-import. **This repo already expects these exact column names** (`gloss_order`, `pos_order`, `misc_order`, 0-based, PK `(sense_id, <x>_order)`); until X8 lands, `validate` fails against a real updater DB. Also check the other spokes for lists whose source order matters (e.g. `name_entry` arrays, kanji `meanings[]`). Readings and senses are fine: identity ids follow insert order. Then update this repo's `01-schema.sql` and add the matching `@OrderColumn` in `vocabulary/models/Sense` | Phase 1 (gloss display order) |
  > | X9 | _Superseded 2026-11-14 by the port (D73): the ported code already had its own fixes (top-level `VocabEsRepository`, `text` columns in V1, ES 9). Kept as a record of what the Docker run found._ ✅ _Done 2026-11-14_ (found by the Docker run). (a) The app could not start: the ES repositories are nested interfaces inside the `*IndexWriter` facades, which Spring Data skips by default, so the fix is `@EnableElasticsearchRepositories(considerNestedRepositories = true)`. (b) The compose ES was 8.15.3, but Boot 4.1's client is 9.x, and ES 8 rejects its `compatible-with=9` header (400), so ES is now 9.4.8 (D57). (c) Full loads failed on `varchar(255)`: one JMdict gloss is 354 chars and KanjiVG stroke paths are up to 377, so `sense_gloss.gloss` is now `text` and `kanji.stroke_paths` is `text[]` (`length = Length.LONG32`). An existing updater DB needs `ALTER ... TYPE text` (no Flyway yet, X1) | Phase 0/1 (full load) |
  > | X10 | _Note (2026-11-14): the updater asserts the expansion on purpose (`JmdictModuleIT`, "DTD entity expanded to its description", U7), and this repo's fixtures now use the expanded text (D77). Changing it is a design decision in both repos._ Store JMdict **entity codes** for POS/misc (`n`, `v1`, `exp`, `sl`), not the expanded DTD text (`noun (common) (futsuumeishi)`). The parser resolves the inline DTD entities today. Codes are short, stable, and what Phase 7 tag search and Phase 8 lists (`exp`, slang) want; the display text can be a lookup table. Needs a re-import | Phases 7, 8 |
  > | X11 | _Mostly resolved by the port: the GitHub API call is gone (KanjiVG's latest release comes from the `releases/latest` redirect), and failures now carry status, rate-limit headers and body (D69, U6). Pinning `updater.kanjivg.url` in production is still an option._ (Optional) KanjiVG's "latest release" lookup calls the GitHub API without a token, so it can get **HTTP 403** (rate limit; seen once 2026-11-14, fine on retry). Pin `updater.kanjivg.url` or send a token in production | Reliability |
  >
  > ### Decision log
  >
  > Decided 2026-10-28 in a grilling session unless noted. Format: decision, then reason.
  >
  > | # | Decision | Reason |
  > |---|---|---|
  > | D0 | **Postgres**, not MySQL (diagram V03 is outdated). The updater is the only writer; ES holds `vocab` + `example-sentence`. Services share only the DBs _(decided during the updater build, 2026-09-19)_ | Single source of truth; spokes decoupled |
  > | D1 | **Dictionary-only** scope. User lists, history, import/export → a future separate service | Clean boundaries, consistent with splitting repos per application |
  > | D2 | **Own read-only copies** of the entities/ES documents (`@Immutable`), not a shared library | Repos stay independently buildable/deployable; read shapes can differ |
  > | D3 | The **updater owns the schema** and moves to Flyway; this service uses `ddl-auto=validate` | One owner; drift fails at startup, not at query time |
  > | D4 | Java versions **independent per repo** (25 here, 26 in the updater) | Repos are independent; user's call |
  > | D5 | **Remove Spring Cloud Config** until a config server exists | No server; it adds startup noise for nothing |
  > | D6 | Package names **unchanged** (`baddee` here, `badee` in the updater) | User's call; harmless |
  > | D7 | **Package-by-feature** with `aop/controller/dto/integration/models/repository/services` per module (`aop/` added 2026-11-02, D30) | Matches the modular monolith in V03; already scaffolded |
  > | D8 | **Public reads + hardening**: `permitAll` on `/api/**`, CORS allow-list, stateless, CSRF off, Actuator health/info only. Rate limiting later at the edge (API Gateway / CloudFront / WAF). **Amended by D25** (2026-11-02): each module's own chain `permitAll`s its `/api/v1/<module>/**` and sets its CORS; the root catch-all chain denies `/api/**` paths no module claims, so no `/api` request succeeds until a module's chain exists (Phase 1) | Public dictionary; no user auth in this service (D1) |
  > | D9 | **Spring Modulith** + `verify()` test | Enforces module boundaries in the build |
  > | D10 | `search` is the **orchestrator**; each module owns its own queries and exposes a service API | Single search bar; no cross-module table access |
  > | D11 | `lists` = **read-only default lists** only | Follows D1 |
  > | D12 | `integration/` = ES docs/clients + cross-module adapters + module plumbing (tracing, the module's security chain + CORS, D25). Logging aspects go in `aop/` (D30) | Keeps controller/services clean |
  > | D13 | ~~**`shared` OPEN module** for app-wide config (security, CORS, errors, tracing)~~ **Superseded by D25** (2026-11-02) | Idiomatic Modulith; `verify()` stays green |
  > | D14 | The updater adds **kuromoji + ICU** analyzers (X2) | The analyzer controls candidate quality; `search` ranks on top |
  > | D16 | **Own compose file** in this repo | Self-contained dev setup |
  > | D17 | `search` ranks with **own tiered rules**, not raw ES scores | Scores are not comparable across indexes and Postgres |
  > | D18 | **Names stay Postgres-only** | Keep the updater's architecture |
  > | D19 | Compose on **5433/9201** + **committed seed data** + optional full load via the updater. **Partly done** (2026-11-02): compose, schema, role and index setup exist; the seed data is deferred (D32) | Fast, repeatable dev data; runs beside the updater's stack |
  > | D20 | **REST `/api/v1`** + springdoc OpenAPI + page/size pagination | Simple for any client; typed contract |
  > | D22 | Testing **now**: controller-level unit tests per module (MockMvc, Mockito, Hamcrest) + Modulith `verify()`. **Later**: other testing (integration/Testcontainers with seed data, slice tests). The user adds these later | User's call |
  > | D23 | **Read-only Postgres role** (and a read-only ES key in production) | Enforces read-only at the DB level |
  > | D24 | Build order as in [Build order](#build-order). Parsing comes before search | User's call |
  > | D25 | _(2026-11-02)_ **No `shared` module.** Pieces that act before any module go in the **root package** (not a module, imported by no module): catch-all `SecurityConfig`, `RequestIdFilter`, `UnexpectedErrorHandler`. Each module owns its `SecurityFilterChain` + CORS in `integration/` (written with its first controller), reading the one key `app.cors.allowed-origins`. Fully per-module was considered: it works, but it loses the deny-all net for paths no module owns, and Boot's default login locks every URL until the first module chain exists | User wants no shared infrastructure that modules rely on; the root pieces are app-level, not module code |
  > | D26 | _Superseded by X7 (done, D73): there are no large objects any more._ _(2026-11-02)_ Mirror the updater's `oid` (large object) sentence columns exactly; fix them in the updater (X7) | `validate` must match the real schema; the read-only role can't use default privileges on LOs |
  > | D27 | _(2026-11-02)_ Connection settings are **env vars with local defaults** (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `ES_URIS`, `CORS_ALLOWED_ORIGINS`). Only local dev credentials are committed | Works out of the box locally; production overrides without code changes |
  > | D28 | _(2026-11-02)_ Pagination: `page` (`@Min(0)`, default 0) + `size` (`@Min(1) @Max(100)`, default 20) on each controller. Over max → **400**, not clamped. Return `Page<Dto>`, serialized `via-dto` | Clear contract; no shared pagination classes |
  > | D29 | _(2026-11-02)_ Errors: **modules own their exceptions** (extend `ErrorResponseException`). `spring.mvc.problemdetails.enabled=true` renders them and Spring's own errors as RFC 9457. A root `UnexpectedErrorHandler` covers unexpected 500s | The root never needs to know any module; one format for the whole API |
  > | D30 | _(2026-11-02)_ Logging: root `RequestIdFilter` (`X-Request-Id`, MDC `requestId`). Each module gets an **`aop/`** folder for its own logging aspects, which read the id via `MDC.get("requestId")` | A request id must exist before any module runs; module logging stays per-module (firmer modular design, accepting repetition) |
  > | D31 | _Amended by D74: the schema now comes from the updater's Flyway migrations, not a Hibernate export._ _(2026-11-02)_ Schema DDL and ES mappings are **generated offline** from the updater's classes (Hibernate schema export; Spring Data ES `MappingBuilder`), not hand-written. Verify against a real DB later | No Docker on the dev machine; hand-written DDL had already missed the `oid` columns |
  > | D32 | _(2026-11-02)_ **Seed dataset deferred** until a machine with Docker is available | Seed data should be checked against a running stack |
  > | D33 | _(2026-11-02)_ **Security is not Cognito's job here.** Cognito authenticates users; this API has none (D1). Cognito belongs to the future user service, the updater's admin API, or an API Gateway in front (O4). Removing Spring Security entirely was considered and rejected; the per-module chains stay | Keep in-app hardening (deny-all net, security headers) |
  > | D34 | _(2026-11-13)_ **Source order is data, not ranking.** The updater must keep upstream order (e.g. gloss order in a sense) (X8). The `search` module ranks *results* (D17); it does not rebuild order inside an entry | The order lives only in the source files, so once the updater drops it, no downstream code can restore it |
  > | D35 | _(2026-11-13)_ **Code as if X8 is done**: `Sense` maps `gloss_order`/`pos_order`/`misc_order` now, and `01-schema.sql` is hand-edited to match (an exception to D31). Vocab collections load lazily, not join-fetched: `@BatchSize` on `readings`/`senses`, `@Fetch(SUBSELECT)` on the `Sense` lists (amended after review, 2026-11-13: a batch size on the `Sense` lists counted senses, not entries) | User's call: assume the updater keeps gloss order. Batch fetch avoids N+1 without `MultipleBagFetchException` and keeps the setting inside the module |
  > | D36 | _(2026-11-13)_ Vocab candidates: **one ES `bool` query with named clauses** (`exact` term, constant score 1000; `prefix`, constant score 100; `partial` gloss `match`, operator AND). The tier comes from `matched_queries` (always correct). The order is by `_score`, then `common`; the boosts keep tiers in order in practice, not by guarantee. Tiers here: `EXACT`, `PREFIX`, `PARTIAL`. `search` adds `DEINFLECTED`. English has no exact tier until X2 adds a keyword subfield on `glosses` | One request per page with correct paging; `search` re-ranks by tier anyway (D17) |
  > | D37 | _(2026-11-13)_ **Module API = facade in the base package.** Each module puts one public `<Module>Api` interface, plus the types it takes and returns, directly in its base package. Sub-packages (`services/`, `models/`, `repository/`, `integration/`, `controller/`, `dto/`) stay internal under Modulith's default rule. Other modules depend only on the interface. Considered: `@NamedInterface` on `services/` + `dto/` (keeps every class in a sub-folder), and an OPEN module (rejected: exposes repositories/entities) | User's call. A small, explicit API per module, with no Modulith annotations needed; template for all modules |
  >
  > Phase 1 smaller choices _(2026-11-13)_. Made by Claude while implementing, unless noted. **Provisional** = not yet confirmed by the user; see the matching open decision.
  >
  > | # | Decision | Reason / impact |
  > |---|---|---|
  > | D38 | Child entities are **one-way**: `@OneToMany @JoinColumn(name="ent_seq")` on `VocabEntry`, with no back-reference on `Reading`/`Sense` | Simpler read model; same DB columns as the updater, so `validate` is unaffected |
  > | D39 | Readings and senses are ordered by **`@OrderBy("id")`** | Gives JMdict order **only because** the updater inserts rows in document order with identity ids. If the updater ever loads in parallel or out of order, this breaks; then readings/senses need order columns too (extend X8) |
  > | D40 | Nullable schema booleans (`vocab_entry.common`, `reading.kanji`) map to **`Boolean`, null reads as false**; `VocabSense` **drops null** glosses/tags _(user's call, code review)_ | One bad row cannot fail a whole page with a 500 |
  > | D41 | `VocabularyApi.findByEntSeq` returns **`Optional`**, not an exception; only the controller raises the 404 | `search` never handles HTTP errors for missing entries |
  > | D42 | `searchEntries`: the **total comes from ES**; ids missing from Postgres are **skipped** | Pages can be short. On the last page `PageImpl` recomputes the total (known limitation, review #7, accepted) |
  > | D43 | **Deep-page guard**: a page ending past 10,000 hits → 400 (`VocabPageTooDeepException`), checked before ES is called. The limit is **hard-coded** to ES's default `index.max_result_window` | No 500 from ES. Results past 10,000 cannot be paged. If the updater changes the index setting, update the constant |
  > | D44 | `q` is limited to **100 characters** (`@Size`) → 400 if longer. **Provisional (O5)** | Not in the original plan. Bounds ES term/prefix work; dictionary queries are short |
  > | D45 | Every module's security chain uses **`@Order(100)`** | Safe because module paths (`/api/v1/<module>/**`) never overlap. A module with an overlapping path would need its own order |
  > | D46 | **CORS per chain, not a bean**: `GET/HEAD/OPTIONS`, request header and exposed header `X-Request-Id`, no credentials, preflight max age 1 h. The header name is a constant in each module, not imported from `RequestIdFilter` (D30) | A `corsConfigurationSource` bean would apply to every chain. Each module repeats the setup (accepted, D25) |
  > | D47 | Logging aspect wraps **`VocabularyApi` methods only** (not internal beans), logs **no arguments**, and does **not** add the request id itself (the log pattern prints it). **Provisional (O6)**: differs from D30's wording ("read via `MDC.get`") | One log line per API call. Queries are user input and are not logged. Success lines are DEBUG, so hidden by default |
  > | D48 | AspectJ is **not declared in the pom**; it comes in through `spring-boot-starter-data-jpa`. **Provisional (O7)** | If that dependency changes, the aspects stop running silently |
  > | D49 | Controller tests **import the real security chains** (`SecurityConfig` + the module's config) instead of mocking security | The tests also cover security and CORS; a change there can break controller tests (intended) |
  > | D50 | `logging.pattern.correlation` ends with **` `**, not a plain space _(bug fix)_ | Editors stripped the trailing space, so log lines had no space after the request id. The escape survives |
  > | D51 | Vocab search uses **`trackTotalHits(true)`** | `totalElements` is exact, also above 10,000. Cost: ES counts every match on every request; fine for `vocab`'s size, heavier for broad queries (`q=あ`). Revisit if search latency matters |
  > | D52 | `VocabCandidate` carries **`entSeq`, `tier`, `common`** | `search` can rank by tier and `common` (D17) without loading entries from Postgres. Ranking on any other field needs a new candidate field or a DB load |
  > | D53 | The exact and prefix clauses run for **every input**, including English and romaji | Simple; harmless (no Latin text in `kanji`/`readings`) but extra work. Once `parsing` (Phase 6) detects the input type, `search` can skip clauses that cannot match |
  > | D54 | `findAllByEntSeq` **drops duplicate ids**, keeping the first position | `search` gets each entry once even if several clauses return the same id |
  > | D55 | `VocabEntry.BATCH_SIZE = 100` **equals the max page size** (D28) | One query each for readings and senses per page. If the max `size` ever goes above 100, raise `BATCH_SIZE` too, or pages take 2+ queries |
  > | D56 | The logging aspect's slow-call threshold is **500 ms, hard-coded** (`SLOW_MS`) | Changing it means a code change, not config. Make it a property if it needs tuning per environment |
  >
  > Docker verification _(2026-11-14)_. Made by Claude while testing; no user decision needed unless noted.
  >
  > | # | Decision | Reason / impact |
  > |---|---|---|
  > | D57 | **Elasticsearch 9.4.8** in both repos' compose files (was 8.15.3) | Boot 4.1 ships the 9.x Java client (`elasticsearch-java` 9.4.x); an 8.x server rejects it. 9.4.8 is this repo's exact client version. Affects O4: hosted ES/OpenSearch must speak the 9.x API |
  > | D58 | Vocab sort ends with **`id.keyword` asc** (`unmapped_type: keyword`); `vocab.json` declares `id` as the updater's dynamic mapping produces it | Unique last key → stable paging. `_id` sorting is off in ES 8+. Relies on the updater writing `id` into `_source` (it does) |
  > | D59 | Seed data is **copied from a full load** by `docker/generate-seed.py` (fixed id lists), not hand-written. Amends D19/D32 | The seed always has the real schema and data shapes. Regenerate after schema changes |
  > | D60 | `.gitattributes`: `*.sh` and `docker/**` are always **LF** | On a Windows checkout, CRLF broke both init scripts (`set: illegal option -`, `cannot execute: required file not found`) |
  > | D61 | _Superseded by updater V4 (U4): the migration itself drops the unordered rows and forces the re-import._ The updater's X8 order columns and X9 `text` columns are **entity changes only, no Flyway** (X1 is not done). Amends X8 ("via Flyway") | `ddl-auto=update` creates them on a **new** database. It does not change an **existing** one: an old updater DB has no order columns, so this service's `validate` fails on it. **Existing DBs: drop and re-import** _(user's call, 2026-11-14)_. All data comes from the upstream feeds, so nothing is lost, and the old rows have no order to keep anyway. No `ALTER` script; write migrations once Flyway exists (X1) |
  > | D62 | _Superseded by D74 (schema = concatenated migrations)._ `01-schema.sql` is **partly hand-edited**, then checked with a `pg_dump` diff against a real updater DB. Amends D31 (generated, not hand-written). D35's "ahead of X8" exception is gone | Hibernate's exported DDL script and what `ddl-auto=update` really builds differ in PK column order (`(gloss_order, sense_id)` vs `(sense_id, gloss_order)`). The file follows the **real** DB. Rule from now on: the `pg_dump` of an updater-built DB is the reference, not the export script |
  > | D63 | This repo's `Sense.glosses` declares `length = Length.LONG32`, the same as the updater | `validate` passes without it (it does not check lengths). Kept so the read-only copy (D2) shows the real column type |
  > | D64 | _Superseded: V1 already makes every free-text and list column `text` / `text[]`, guarded by `UpdaterComponentApplicationIT.freeTextColumnsAreNotLengthLimited`._ Only the columns that overflowed are widened (`gloss`, `stroke_paths`). Other `varchar(255)` columns and arrays (`meanings`, `translations`, `readings`, …) stay as they are | They fit the current data (full load, 2026-11-14). Risk: a future upstream feed can overflow them, and the updater then fails at load time. Widen when that happens, or all at once with Flyway (X1) |
  > | D65 | X8 is **partly done**: `sense_gloss`/`sense_pos`/`sense_misc` only. Not done: check the order of the other spokes' arrays (`name_entry`, kanji `meanings[]`), and X3's tables (which do not exist yet) | The vocab order columns block Phase 1; the others block nothing yet. Check them before Phase 2 (kanji) and Phase 3 (names) |
  > | D66 | _Obsolete since X7: no large objects, no grant loop._ `03-seed.sql` grants `SELECT` on **every** large object, not only the ones it creates | On the fresh DB where init scripts run, the two sets are the same. One loop is simpler than tracking each new oid |
  > | D67 | Schema checks use a **throwaway Postgres** (`docker run --rm`, port 5434, no volume), not the updater's own compose stack | The updater's `updatercomponent_*` volumes may hold data, so they were not touched. Repeat with: `docker run -d --rm --name x8-schema-pg -e POSTGRES_DB=updater -e POSTGRES_USER=updater -e POSTGRES_PASSWORD=updater -p 5434:5432 postgres:16`, start the updater on it, then `pg_dump --schema-only` |
  > | D68 | _Amended after the port: a new full load is saved as snapshot `full` (D71) and the stack currently runs it (restored). Fresh volumes still start in seed mode._ The dev stack is left on **seed data**; the full-load data was removed (`docker compose down -v`) to test the seed on empty volumes | The seed is the committed default (D19). A full load is the documented optional step (CONTEXT.md, "Running locally"); it takes about 25 minutes |
  > | D69 | _Amended after the port: the GitHub API call is gone (KanjiVG's latest release comes from the `releases/latest` redirect); the diagnostics cover the download and the redirect (U6)._ The KanjiVG HTTP 403 is treated as **transient** (likely GitHub's rate limit for requests without a token), not fixed. Tracked as X11. **Amended** _(user's call, 2026-11-14)_: the updater's `KanjiFileFetcher` now puts the status, the rate-limit headers (`x-ratelimit-*`, `retry-after`, `x-github-request-id`) and the first 300 characters of the body into the error, so the next failure shows the cause. Production: pin `updater.kanjivg.url` | It passed on retry, and the same call from Java returned 200. The cause is **not confirmed** |
  > | D70 | **Cross-repo decisions are logged in both repos**: here (PLAN.md) and in the updater's `NEXT_STEPS.md`, section "Decisions" (U-numbers). Repo-only decisions stay in their own repo. **In both repos** (updater `NEXT_STEPS.md` section 9, renumbered after the port): D73 (U1), D57 (U2), X8 (U3), D61 (U4), D69 (U6), X10 (U7), D65 (U8), D75 (U9); U5 is updater-only. Superseded by the port: X9's updater fixes and D64. **This repo only:** D58, D59, D60, D62, D63, D66, D67, D68, D70, D71, D72, D74, D76, D77. Rule for new decisions: if it changes the updater's code, schema, feeds or compose file, log it in both | The repos are independent (D2, D4). A reader of one repo must not need the other repo's docs to know why its code changed |
  > | D71 | **Full load once, then snapshot/restore** (`sh docker/snapshot.sh save|restore [name] | list`) _(user's call, 2026-11-14)_. Saves both data volumes as `.tar.gz` in `docker/snapshots/<name>/` (git-ignored). `restore` deletes the current volumes first and refuses a snapshot made with other images. Single spokes still load via `POST /admin/updates/{id}` | A full load took ~25 min (Tatoeba 11, JMdict 8.5, JMnedict 5, Kanji <1); after the port ~16 min (Tatoeba 1.3: plain `text` instead of large objects, X7). Saving takes ~50 s (228 MB), a restore ~30 s. Raw volume files only work with the same images: take a new snapshot after a schema change or an image upgrade. Rejected for now: speeding up the updater (batch inserts, X7); revisit with Flyway (X1) |
  > | D72 | `init.sh` bulk-loads a seed file **only into an index it has just created**. Before, it loaded the seed on every start | On a full-load or restored index, the seed documents overwrote real ones. The Postgres seed already behaved this way (init scripts run only on an empty volume) |
  > | D73 | **The updater's code lives in `japanese-dictionary-updater-component`, with its full history** _(user's call, 2026-11-14; was O10)_. The repo was created from an older commit (`b6fdd02`, 2026-09-26) of the earlier combined repository, so five later commits (integration tests, Flyway V1–V3, retirement, FK indexes, config profiles) were missing. They were restored onto branch `updater-history-and-sense-order` with their author and dates; then X8 (Flyway V4), the compose stack, the fetch diagnostics and the `dictionary_reader` rename were added (updater U1–U9). Today's duplicate fixes on the older code were dropped. The combined repository is retired: no doc should point to it | The split was meant to move the newest code. Consequences for this repo: X1, X4 and X7 are done in the updater, and `schema.sql`, the seed and the full-load steps follow Flyway (D74) |
  > | D74 | **Two stack modes** _(user's call, 2026-11-14)_. Seed mode (default): `init/01-seed-data.sh` runs `seed/schema.sql` + `seed/seed.sql`. Empty mode (`DICTIONARY_SEED=false docker compose up -d` on empty volumes): no tables, no ES seed; the updater's Flyway builds the schema during a full load. `seed/schema.sql` is the updater's migrations concatenated in version order by `sh docker/generate-schema.sh`. Amends D31; supersedes D62 | Flyway cannot run on tables it did not create: the `local` profile adopts them as V1 and then fails on V2 (`retired_at` exists). Concatenating the migrations is exact and needs no Java. A seed-mode DB must not be given to the updater |
  > | D75 | The read-only login is **`dictionary_reader`** in both stacks and for production _(user's call, 2026-11-14)_; the updater's `api_reader` was renamed (U9) | One name for one job. This repo's `DB_USERNAME` default (D27) already used it |
  > | D76 | **Retired entries are returned unchanged** by `GET /api/v1/vocabulary/{entSeq}` _(user's call, 2026-11-14)_. `VocabEntry` does not map `retired_at`. Search never returns them (the updater deletes their ES documents) | Matches updater ADR-0001: stored ids keep resolving. Clients cannot tell a retired entry from an active one; add a flag later if the user service needs it |
  > | D77 | Controller-test fixtures **copy real JMdict entries** (id, writings, readings, senses, expanded POS/misc text) _(user's call, 2026-11-14)_ | The old fixtures were from memory: `1415370` is 第一歩, not たばこ, and real POS/misc are the expanded DTD text, not codes (X10) |
- **Archived:** `written_reports/HISTORY.md` § 2026-11-16 — Phase 2 (kanji) done → HISTORY.md, text below
- **Archived:** `written_reports/HISTORY.md` § Phase 2 — kanji → HISTORY.md, text below
  > Data (full load; Postgres only, no ES index for kanji):
  > - `kanji`: 13,138 rows. 13,108 from KanjiDic2, plus 30 **bare rows** (radical forms such as ⺉ ⺌,
  >   with no codepoint, readings, meanings or grade). Stroke paths on only 6,447; meanings on 10,384;
  >   grade on 2,999 (1–6, 8–10); jōyō on 2,136; `jlpt` is the **old** 1–4 scale (2,230 rows).
  >   `kunyomi` keeps KanjiDic2 notation (`た.べる`, `-び`). None retired.
  > - `radical`: 253 rows, 1–17 strokes. 6 radicals have no `kanji` row.
  > - `kanji_radical`: 6,355 kanji decomposed, at most 12 radicals each.
  > - Example, 日: on ニチ ジツ, kun ひ -び -か, "day, sun, Japan, counter for days", 4 strokes,
  >   grade 1, jōyō, old JLPT 4, frequency 1, radical 日.
  >
  > Tasks:
  > - [ ] `models/`: `Kanji`, `Radical` as read-only entities; `text[]` as `List<String>` with
  >   `@JdbcTypeCode(SqlTypes.ARRAY)`; nullable numbers/booleans as wrappers. Kanji ↔ radicals lazy,
  >   constant queries per page (D35).
  > - [ ] `repository/`: read methods only. Radical search returns kanji containing **all** selected
  >   radicals (O11).
  > - [ ] `KanjiApi` + records in `kanji/` (D37). Lookup by character returns `Optional`. For `search`:
  >   the kanji of a query's characters, in query order, no duplicates.
  > - [ ] Endpoints: `GET /api/v1/kanji/{character}` (404 if unknown), `GET /api/v1/kanji?radicals=…`,
  >   `GET /api/v1/radicals` (O13, O14). Optional filters: strokes, grade, jōyō. Include stroke paths.
  > - [ ] Security chain claiming **both** `/api/v1/kanji/**` and `/api/v1/radicals/**`; the root chain
  >   denies any `/api` path no module claims (D25).
  > - [ ] Logging aspect and controller tests, copied from vocabulary. Fixtures are real rows (D77):
  >   日, 猫, a bare row (⺉), a kanji without stroke paths.
  > - [ ] Seed: add missing cases to `KANJI` in `docker/generate-seed.py` and regenerate (D59).
  > - [ ] Verify on the stack: `validate` passes, radical search is right (spot-check RADKFILE),
  >   query count per page is constant.
  > - [ ] Check whether the order of `meanings[]` and the reading arrays matters and is kept.
  >
  > Open decisions closed this session (see D79–D89):
  >
  > | # | Question | Advice | When |
  > |---|---|---|---|
  > | O5 | Keep the 100-character limit on `q`? | Keep | Before Phase 2 |
  > | O6 | Logging aspects: rely on the log pattern for the request id, or add it in code? | Rely on the pattern | Before Phase 2 |
  > | O7 | Declare `spring-boot-starter-aspectj` in the pom (today it comes in through JPA)? | Yes | Before Phase 2 |
  > | O8 | API records are the JSON contract; add a `dto/` layer? | Not until the shapes must differ | Before Phase 2 |
  > | O9 | Module chains allow every method (writes get 405). Restrict to GET/HEAD? | Keep as is | Before Phase 2 |
  > | O11 | Radical search: match and order | SQL `GROUP BY kanji HAVING count = n`; order by strokes, frequency, character; paged; no bare rows | Phase 2 |
  > | O12 | Detail for bare rows and retired kanji? | Return both unchanged, like D76 | Phase 2 |
  > | O13 | One kanji record, or a detail + a smaller list record? | Two: `KanjiDetail`, `KanjiSummary` (no stroke paths) | Phase 2 |
  > | O14 | What does `GET /api/v1/radicals` return? | All 253, grouped by stroke count, with kanji counts, not paged | Phase 2 |
  >
  > Verified on a full load: `validate` passes; 化+木 returns 休体侏保…, matching RADKFILE; queries per request: detail 2, radical search ≤ 2, radicals list 1. The 30 bare rows come from KanjiVG (no kanji_radical rows): 21 radical forms or characters KanjiDic2 lacks, 9 CJK compatibility ideographs (U+F9xx).
  >
  > Outcome (2026-11-16). All Phase 2 tasks above are done. O5–O9 were accepted as advised (D79–D83).
  > O11–O14 went as advised (D84–D87). For O14 the user chose the grouped shape, even though the
  > session had advised a flat list by then. The session asked three more questions that had no O id:
  > RADKFILE stand-in radicals are returned as stored (D88); the filters are `strokes` (exact), `grade`
  > and `joyo` (D89); greying out radicals that can't combine was put off and listed under "Later" in
  > PLAN.md (alternatives offered: `/radicals?selected=…`, or compatible radicals inside the search
  > response). The archived data note above calls bare rows "radical forms"; the full load shows they
  > come from KanjiVG (see the verification line, and CONTEXT.md).
- **Archived:** `written_reports/HISTORY.md` § 2026-11-16 — Phase 3 (names) built, search waits on X5 → HISTORY.md, text below
- **Archived:** `written_reports/HISTORY.md` § Phase 3 — names → HISTORY.md, text below
  > - [x] `NameEntry` (`text[]` columns), Postgres only (D18).
  > - [x] `GET /api/v1/names/{entSeq}`, `GET /api/v1/names?q=` (kanji, readings, translations).
  > - [x] Measure on the full ~740k rows. If slow, ask the updater for indexes (X5).
  > - [x] API for `search`, controller tests.
  >
  > Measured on the full load (743,691 names, none retired): unindexed, a tiered search page took
  > ~2 s and its count ~0.9 s. GIN trigram indexes on two space-joined, lower-cased text forms (each
  > value preceded by a space, so `LIKE '% q%'` is a word-start match) bring it to 3–40 ms, including
  > 2-character Japanese like 田中; a lone kana such as た takes ~200 ms (trigrams need 2+ characters).
  > Plain GIN indexes on the `kanji`/`readings` arrays were tried and dropped from the spec: the
  > queries use `= any()`, which they can't serve. `array_to_string` is only STABLE, so the updater
  > must wrap it in IMMUTABLE functions to index it.
  >
  > Decisions:
  > - **D90 (was O15) — name match tiers.** Options offered: tiers with word-start partial
  >   (advised), tiers with substring partial (`li` would match `William`; 1–2 letter queries can't use
  >   the index), or exact + prefix only. Chosen as advised: EXACT = q equals a kanji writing, a reading
  >   or a whole translation (case-insensitive); PREFIX = one of them starts with q; PARTIAL = a later
  >   word of a translation starts with q. Order by tier, then ent_seq (names have no frequency or
  >   common flag). Retired names never appear in search.
  > - **D91 — X5 sequencing.** Options offered: updater first (advised), names now with unindexed
  >   `unnest()` SQL and a rewrite later, or no indexes. Chosen: updater first, but the session was
  >   only allowed to write the X5 spec into the updater's `docs/PLAN.md`, not its code. The names
  >   queries call `name_entry_jp_text` / `name_entry_en_text` by name; this service never creates
  >   database objects. To verify before X5 lands, the user chose to apply the spec SQL by hand to the
  >   dev DB as `dictionary_owner`, test, and then restore the `full` snapshot.
  >
  > Verified on the full load with the spec SQL applied: 田中 → 475 hits, 田中 (5543705) first;
  > `tanaka kakuei` → 2; `kakuei` → 36, exact "Kakuei" names first; `a%b` and `x_y`
  > → 0 (wildcards escaped); paging page 0 + 1 (size 3) equals page 0 (size 6). Detail by id and the
  > 404 work. Then `snapshot.sh restore full`; the dev DB has no X5 objects. X8 for names was also
  > answered by reading the updater's `JmnedictParser`: `keb`/`reb`/`trans_det` are appended in file
  > order and repeated name types keep the first occurrence.
- **Archived:** `written_reports/HISTORY.md` § 2026-11-23 — App-wide requirements written → HISTORY.md, text below
  > `written_reports/REQUIREMENTS.md` was written with `/grill-requirements`, covering all four
  > applications (front-end, this service, updater, user service).
  >
  > Superseded:
  > - | D22 | Tests now: controller tests + Modulith. Integration tests later |
  >
  > Decisions:
  > - **D92 — where app-wide docs live.** Options offered: this repo (advised), the updater, or a new
  >   umbrella docs repo. Chosen: this repo, since `written_reports/` already held the app-wide
  >   diagrams. Per-repo decisions (D/U) stay where they are; the updater's CLAUDE.md should link here.
  > - **D93 (replaces D22) — integration tests required.** Options offered: Stretch (advised, kept
  >   D22), In-Scope NFR, or Out-of-Scope. Chosen: In-Scope NFR (requirement N1.5).
  >
  > Second round (same day), after pulling the updater:
  > - **D94 — lists on the device.** The user asked whether lists could live on the device instead of
  >   in the user service. Options offered: local-first with sync later (advised), local plus accounts
  >   now, or server only. Chosen: local-first. Lists, history, and Anki/CSV/TSV import and export
  >   move to the front-end. The user service and learner Cognito accounts become Stretch (S22).
  > - **O4 deferred.** A budget under $50/month was first chosen, which doesn't fit Elastic Cloud plus
  >   Fargate. Options offered: one EC2 box with Compose (advised), drop ES, or raise the budget. The
  >   user deferred hosting until every app runs in a container, keeping $100–200/month as a
  >   tentative budget.
  > - Other answers, recorded in REQUIREMENTS.md: JmdictFurigana spoke for furigana; tag search as
  >   both `tags=` and `#tag`; search on Enter only; English-only UI; Anki fields configurable per
  >   entry type; lists hold all four entry types; four cross-links; empty results explain the
  >   interpretation; list caps 100 × 5,000; import cap 5 MB / 5,000 rows.
- **Archived:** `written_reports/HISTORY.md` § 2026-11-23 — PLAN.md slimmed (D95) → HISTORY.md, text below
  > The task sections below left PLAN.md: REQUIREMENTS.md rows and their status tags are now the
  > task list, to cut repeated context. Moved here word for word.
- **Archived:** `written_reports/HISTORY.md` § Phase 3 — names → HISTORY.md, text below
  > - [ ] After X5: regenerate `schema.sql`, check name search on seed data, new full-load snapshot.
- **Archived:** `written_reports/HISTORY.md` § Phase 4 — sentences → HISTORY.md, text below
  > - [ ] `ExampleSentence` entity + read-only ES document (index `example-sentence`).
  > - [ ] `GET /api/v1/sentences/{id}`, `?word=` (by index words), `?q=` (Japanese/English text).
  > - [ ] API for `search` and for "example sentences of this word", controller tests.
  > - [ ] After Phase 6: sentence detail returns word segments linked to `ent_seq` (R4.5).
  > - [ ] `vocabulary`: words containing a given kanji, common first (R1.5).
- **Archived:** `written_reports/HISTORY.md` § Phase 5 — normalization → HISTORY.md, text below
  > Decide O2 first.
  > - [ ] Romaji → kana (ん before vowels/y, っ, long vowels, wāpuro vs Hepburn).
  > - [ ] Era years ↔ Gregorian (令和7年 ↔ 2025). Kanji numerals ↔ digits (二千二十五 ↔ 2025, 万/億).
  > - [ ] Public API; endpoints optional.
- **Archived:** `written_reports/HISTORY.md` § Phase 6 — parsing → HISTORY.md, text below
  > Decide O1 first.
  > - [ ] Detect input type: English, romaji, Japanese, likely name.
  > - [ ] Deinflect: 食べられなかった → 食べる (potential + negative + past).
  > - [ ] Split a sentence into words. Public API.
- **Archived:** `written_reports/HISTORY.md` § Phase 7 — search → HISTORY.md, text below
  > - [ ] `GET /api/v1/search?q=&types=vocabulary,kanji,names,sentences&page=&size=`.
  > - [ ] Flow: detect input → normalize → deinflect → call each module → rank (D10).
  > - [ ] One deterministic ranking: tier (exact > deinflected > prefix > partial) → common/frequency
  >   → type, adjusted by input type (D17). Plain unit tests for the comparator.
  > - [ ] Tag search (POS/misc), details when reached. A `tags=` parameter; the front-end turns `#tag` into it (R7.5).
  > - [ ] The response reports input type, normalized form and deinflections tried (R7.6).
- **Archived:** `written_reports/HISTORY.md` § Phase 8 — lists → HISTORY.md, text below
  > - [ ] From current data: common words, POS, expressions, slang, kanji by grade/jōyō/JLPT/frequency.
  > - [ ] Blocked: subject and dialect lists (X3), words by JLPT (O3, X6).
  > - [ ] `GET /api/v1/lists`, `GET /api/v1/lists/{id}`. User-made lists live on the device (D94).
  > - [ ] Word of the day: `GET /api/v1/lists/word-of-the-day` (R10).
- **Archived:** `written_reports/HISTORY.md` § Phase 9 — furigana → HISTORY.md, text below
  > - [ ] Furigana segments on vocab and sentence detail, from the updater's JmdictFurigana spoke (R9, R14.7).
- **Archived:** `written_reports/HISTORY.md` § Testing → HISTORY.md, text below
  > - [ ] An integration test per module against seed data (Testcontainers), run by CI (D93). Needs Docker.
- **Archived:** `written_reports/HISTORY.md` § Waiting on the updater → HISTORY.md, text below
  > Tracked in the updater's `docs/PLAN.md`; listed here for what they block.
  >
  > | # | Task | Blocks |
  > |---|---|---|
  > | X2 | kuromoji + ICU fields on `vocab` and `example-sentence`; English gets an exact tier | match quality, Phases 4, 7 |
  > | X3 | Store JMdict `<field>` and `<dial>` tags | Phase 8 |
  > | X5 | `pg_trgm` + two functions + trigram indexes on `name_entry`, spec in the updater's PLAN (D91) | name search, Phase 3 |
  > | X6 | Word-level JLPT source (after O3) | Phase 8 |
  > | X8 | Keep upstream order for the remaining lists (X3's tables; kanji and names checked, kept) | Phase 8 |
  > | X10 | Store POS/misc as codes (`n`, `v1`), not expanded text — a design change in both repos | Phases 7, 8 |
- **Archived:** `written_reports/HISTORY.md` § Later → HISTORY.md, text below
  > - Radical picker: grey out radicals that can't combine with the selection (`/radicals?selected=…`).
  > - JPA/ES slice tests.
  > - Modules from diagram V03: OCR, slang, kanji mastery map, word of the day, furigana, handwriting search.
  > - Unsourced data ideas (see `written_reports/Archived/`): pitch accent, frequency, grammar points, audio.
  > - Link `example_sentence.index_words` to vocab ids (in the updater).
  >
  > Decision:
  > - **D95 — one task list.** The user, worried about context use, asked whether PLAN.md was
  >   obsolete. Options offered: slim it (advised), delete it (decisions into REQUIREMENTS.md), or
  >   keep it. Chosen: slim. REQUIREMENTS.md is read by section only. Specs go to
  >   `written_reports/specs/`, gitignored.
- **Archived:** `written_reports/HISTORY.md` § 2026-11-23 — Scope of the next two sessions (D96–D99) → HISTORY.md, text below
  > A grilling session on "Next session" and the session after it. No code changed; this session
  > had no Docker.
  >
  > Found: no integration test exists, though D93 and N1.5 require one per module and R1 and R2
  > are ✅. The updater's "Next session" was stale (X8 open, "next phase (kanji)"). In ES,
  > `example-sentence.indexWords` is a single keyword and `example_sentence.index_words` has no
  > index, so R4.2 had nothing efficient to query. There was no CI. "Phase" survived only in the
  > two PLAN.md files (10 mentions); phase N equalled RN except phase 0 (now R11) and phase 8
  > (R8 + R10), so phases were dropped for R-ids.
  >
  > Decisions:
  > - **D96 — updater changes allowed.** Before this, updater work was parked as an `X<n>` spec
  >   and done later, which left `/names?q=` returning 500 for a week. Pros: no blocked rows, both
  >   sides tested together, specs can't drift. Cons: two commits per unit (drift if only one
  >   lands), more snapshot rebuilds, blurred ownership, two rule sets at once. Guardrails chosen:
  >   only when an R row needs it, tracked by `X<n>`, the updater committed first, D3 and D91
  >   still hold.
  > - **D97 — sentence word search.** Options: (a) a Postgres regex over `index_words`, unindexed,
  >   about 150k rows; (b) the updater parses `index_words` into ES keyword arrays (X12). Chosen
  >   (b): parsing the source format is the updater's job, like D14. It matches the headword only;
  >   callers try the entry's writings, then readings. Order: `~` (Tatoeba's checked good example)
  >   first, then shorter sentences (easier for learners), then id.
  > - **D98 — sentence detail and text search.** Retired sentences are returned by id like D76.
  >   Raw `index_words` stays out of the response; R4.5 will add segments. Text search ships on the
  >   default analyzers now, with match quality left to X2.
  > - **D99 — integration tests.** `*IT` under Failsafe keeps `./mvnw test` Docker-free (N1.4).
  >   The containers load the same `docker/` seed files, so seed data has one source (D59), not
  >   test-only fixtures. Single containers, not the compose file. A minimal GitHub Actions
  >   workflow now; deployment stays with O4.
  >
  > Small choices agreed: the X5 migration goes onto the restored `full` snapshot in place (Flyway
  > applies only V5), then it is saved as the new `full`; it is a one-off, so not in README. One new
  > seed sentence marked `~` for 食べる tests D97's order.
- **Archived:** `written_reports/HISTORY.md` § 2026-11-23 — D100: a standing "Docker session" list → HISTORY.md, text below
  > This machine has no Docker, so the name-search and integration-test work stopped at 🔵 with its
  > Docker steps left over. Options were to keep those steps in "Next session" (which blocks the next
  > codeable work behind a machine change), a separate doc (one more file with its own budget), or a
  > standing section in PLAN.md. Chosen: the section. "Next session" moves on to codeable work, and
  > each Docker-only step is added to "Docker session" until a Docker machine clears them in one go.
- **Archived:** `written_reports/HISTORY.md` § 2026-11-23 — D101: five-step build order → HISTORY.md, text below
  > The user set the order: (1) R5 normalization and R6 parsing; (2) R7 search and ranking; (3) R4
  > sentences with R4.5 segments, added to search; (4) R8 lists and R10 word of the day; (5) the
  > Docker leftovers and end-to-end tests on the containerized stack (new N1.8). It replaces the
  > earlier order (R4.1–R4.4 → R1.5 → R5 → R6 → R7 → R8, R10 → R9), so search is built on top of
  > normalization and parsing before sentences join it. Gaps placed by Claude and accepted: R1.5 in
  > step 2, X2 before step 3, R9 after step 4, R15.1 and N1.1–N1.2 in step 5. Implementation
  > decisions (O1, O2, X10, O3, O4) are left to their own sessions. PLAN.md's budget went from 8 KB
  > to 10 KiB.
- **Archived:** `written_reports/HISTORY.md` § 2026-11-23 — D102: docs moved to `written_reports/` → HISTORY.md, text below
  > At the user's request, `docs/PLAN.md`, `docs/CONTEXT.md` and `docs/HISTORY.md` moved into
  > `written_reports/`, so every written doc of this repo is in one folder beside `REQUIREMENTS.md`.
  > References in `CLAUDE.md`, `README.md`, the compose file, `generate-seed.py`, `REQUIREMENTS.md`
  > and the updater's README and PLAN were updated. Older entries in this file keep the old paths.
- **Archived:** `written_reports/PLAN.md` § (intro) → HISTORY.md, text below
  > What's next and the decisions in force. What's left is the ⬜/🟡/🔵 rows of
  > [`REQUIREMENTS.md`](./REQUIREMENTS.md) (D95). How things work: [`CONTEXT.md`](./CONTEXT.md).
  > Done work and old decisions: [`HISTORY.md`](./HISTORY.md) (not read by default).
  >
  > _Last updated: 2026-11-23_
- **Placed:** `written_reports/PLAN.md` § Next session → PLAN.md § 02: Normalization and parsing
- **Placed:** `written_reports/PLAN.md` § Docker session → PLAN.md § 01: Name search and integration tests; phases/01-name-search-and-integration-tests/phase.md § Further Notes
- **Placed:** `written_reports/PLAN.md` § Build order → PLAN.md § Phases; PLAN.md § 02 to § 06
- **Placed:** `written_reports/PLAN.md` § Decisions in force → REQUIREMENTS.md § Decisions; HISTORY.md § this entry
- **Placed:** `written_reports/PLAN.md` § Open decisions → REQUIREMENTS.md § Open Questions (O1–O4)
- **Archived:** `written_reports/REQUIREMENTS.md` § (intro) → HISTORY.md, text below
  > The requirements for the **whole application**: all four applications, not just this repo.
  > This file is the authority for app-wide requirements (D92). Per-repo decisions stay in each repo's
  > `written_reports/PLAN.md` (`D<n>` here, `U<n>` in the updater).
  >
  > _Last updated: 2026-11-23_
- **Placed:** `written_reports/REQUIREMENTS.md` § Summary → REQUIREMENTS.md § Summary; GLOSSARY.md § Terms (the four applications)
- **Placed:** `written_reports/REQUIREMENTS.md` § 1. Dictionary service (`japanese-dictionary-services`) → REQUIREMENTS.md § In-Scope (R1–R11); REQUIREMENTS.md § Stretch (S1–S7, S23); REQUIREMENTS.md § Out-of-Scope (X101–X103); REQUIREMENTS.md § Non-functional (N1)
- **Placed:** `written_reports/REQUIREMENTS.md` § 2. Updater (`japanese-dictionary-updater-component`) → REQUIREMENTS.md § In-Scope (R12–R15); REQUIREMENTS.md § Stretch (S8–S12, S25–S28); REQUIREMENTS.md § Out-of-Scope (X104–X106); REQUIREMENTS.md § Non-functional (N2)
- **Placed:** `written_reports/REQUIREMENTS.md` § 3. User service (_repo not created_): Stretch for the first release → REQUIREMENTS.md § In-Scope (R16, retired); REQUIREMENTS.md § Stretch (S13–S16, S22); REQUIREMENTS.md § Out-of-Scope (X107–X108); REQUIREMENTS.md § Non-functional (N3, retired)
- **Placed:** `written_reports/REQUIREMENTS.md` § 4. Front-end (_repo not created_) → REQUIREMENTS.md § In-Scope (R17–R26); REQUIREMENTS.md § Stretch (S17–S21, S24); REQUIREMENTS.md § Out-of-Scope (X109–X110); REQUIREMENTS.md § Non-functional (N4)
- **Placed:** `written_reports/REQUIREMENTS.md` § 5. Whole application: non-functional → REQUIREMENTS.md § Non-functional (N5, Skipped areas)
- **Placed:** `written_reports/REQUIREMENTS.md` § Open Questions → REQUIREMENTS.md § Open Questions (O4, O16–O19)
- **Archived:** `written_reports/specs/2026-11-24-name-search-and-integration-tests/issues/01-integration-test-setup-vocabulary.md` § (intro) → HISTORY.md, text below
  > **What to build:** `./mvnw verify` starts the whole app against a Postgres 16 container and an ES 9.x container, started once and shared. They are filled from the same `docker/` init, mapping and seed files as the compose stack, and the app connects as the read-only role. `VocabularyModuleIT` calls the vocabulary endpoints over HTTP, through the real security chains, and checks R1.1–R1.3. Vocabulary goes first because it already works, so any failure points at the setup. Integration tests are `*IT`, run by Failsafe in `verify` only; `./mvnw test` stays Docker-free (D99, N1.4).
  >
  > **Blocked by:** None (can start immediately)
  >
  > **Status:** 🔵 built without Docker on spec/name-search-it; ITs not yet run
  >
  > - [ ] `./mvnw test` passes without Docker and runs no `*IT` class
  > - [ ] `./mvnw verify` starts the containers once for all integration tests
  > - [ ] The app in the test connects as the read-only role
  > - [ ] Entry 1358280 returns 食べる with senses in order; an unknown id returns a 404 ProblemDetail
  > - [ ] `q=日本` returns 日本 before longer matches
  > - [ ] `page=600&size=20` returns 400
  > - [ ] N1.5 in REQUIREMENTS.md names vocabulary as covered
- **Archived:** `written_reports/specs/2026-11-24-name-search-and-integration-tests/issues/02-kanji-integration-test.md` § (intro) → HISTORY.md, text below
  > **What to build:** `KanjiModuleIT` uses the shared setup to check the kanji and radical endpoints on seed data, so R2's ✅ is backed by an automated test.
  >
  > **Blocked by:** 01
  >
  > **Status:** 🔵 built without Docker on spec/name-search-it; ITs not yet run
  >
  > - [ ] 猫 returns readings, meanings and stroke paths; ⺉ returns a bare row; an unknown character returns 404
  > - [ ] Radicals 化 + 木 return 休 then 体
  > - [ ] `strokes=11&joyo=true` returns only 11-stroke jōyō kanji
  > - [ ] `GET /api/v1/radicals` has one group per stroke count, and each radical's count equals its kanji in the seed
  > - [ ] N1.5 names kanji as covered
- **Archived:** `written_reports/specs/2026-11-24-name-search-and-integration-tests/issues/03-ci-workflow.md` § (intro) → HISTORY.md, text below
  > **What to build:** Every push and pull request runs `./mvnw verify` on GitHub Actions with JDK 25 on a runner with Docker, so the integration tests run without anyone remembering to run them. Nothing is deployed (O4).
  >
  > **Blocked by:** 01
  >
  > **Status:** 🔵 built without Docker on spec/name-search-it; ITs not yet run
  >
  > - [ ] A push runs the workflow and it goes green with the existing tests
  > - [ ] A pull request runs the same workflow
  > - [ ] A failing integration test fails the workflow
  > - [ ] README "Run it" mentions that CI runs `./mvnw verify`
- **Archived:** `written_reports/specs/2026-11-24-name-search-and-integration-tests/issues/04-x5-name-search-migration.md` § (intro) → HISTORY.md, text below
  > **What to build:** In the updater, a new Flyway migration V5 adds the `pg_trgm` extension, the functions `name_entry_jp_text` and `name_entry_en_text`, and their two GIN trigram indexes on `name_entry`, word for word from the X5 spec in the updater's PLAN.md. `JmnedictModuleIT` shows that, after a JMnedict run, a query through the two functions finds the fixture name. Committed in the updater before any service change (D96, U18).
  >
  > **Blocked by:** None (can start immediately)
  >
  > **Status:** 🔵 built without Docker on spec/name-search-it; ITs not yet run
  >
  > - [ ] V1–V4 are unchanged; V5 is new
  > - [ ] `JmnedictModuleIT` finds a fixture name through `name_entry_jp_text` (writing or reading) and through `name_entry_en_text` (translation, any case)
  > - [ ] The updater's `./mvnw verify` is green
  > - [ ] X5 moves from the updater's PLAN.md to its HISTORY.md, dated; R14.1 is 🔵 (✅ after ticket 07's timing)
  > - [ ] The task report says the services repo runs `sh docker/generate-schema.sh`
- **Archived:** `written_reports/specs/2026-11-24-name-search-and-integration-tests/issues/05-name-search-end-to-end.md` § (intro) → HISTORY.md, text below
  > **What to build:** The service's `schema.sql` is regenerated from the updater's migrations (now with V5) and the seed stack is rebuilt. `GET /api/v1/names?q=田中` returns 200 with 5543705 first instead of 500. `NamesModuleIT` checks R3.1 and R3.2 on seed data with the read-only role.
  >
  > **Blocked by:** 01, 04
  >
  > **Status:** 🔵 NamesModuleIT written; schema.sql regeneration (Docker) left
  >
  > - [ ] `schema.sql` contains the V5 objects and was regenerated, not hand-edited
  > - [ ] The app starts with `ddl-auto=validate` on the rebuilt seed stack
  > - [ ] 5543705 returns 200; an unknown id returns 404
  > - [ ] `q=田中` returns 5543705 first; `q=たなか` and `q=Tanaka` find it
  > - [ ] R3.2 is ✅ and R3 is ✅ in REQUIREMENTS.md; N1.5 names names as covered
  > - [ ] PLAN.md "Next session" no longer says name search returns 500
- **Archived:** `written_reports/specs/2026-11-24-name-search-and-integration-tests/issues/06-x12-sentence-headwords.md` § (intro) → HISTORY.md, text below
  > **What to build:** The updater's tatoeba spoke parses each sentence's index words and writes two keyword arrays to the `example-sentence` document. `headwords` holds each token's headword, with `(reading)`, `[nn]`, `{form}` and `~` removed, in token order with duplicates dropped. `exampleFor` holds the headwords of tokens marked `~`. `indexWords` and the `example_sentence` table stay as they are (D97).
  >
  > **Blocked by:** None (can start immediately)
  >
  > **Status:** 🔵 built without Docker on spec/name-search-it; ITs not yet run
  >
  > - [ ] `TatoebaParserTest`: `其の[01]{その}` → 其の, `猫(ねこ)[01]` → 猫, `食べる{食べない}` → 食べる
  > - [ ] `TatoebaParserTest`: a `~` token puts its headword in `exampleFor`; a repeated word appears once in `headwords`
  > - [ ] `TatoebaModuleIT`: the indexed document has the expected `headwords` and `exampleFor`, and `indexWords` unchanged
  > - [ ] No new Flyway migration
  > - [ ] X12 moves from the updater's PLAN.md to its HISTORY.md, dated; R14.8 is 🔵
- **Archived:** `written_reports/specs/2026-11-24-name-search-and-integration-tests/issues/07-full-load-snapshot-refresh.md` § (intro) → HISTORY.md, text below
  > **What to build:** Restore the `full` snapshot, start the updater against it as the owner so Flyway applies only V5, re-run the `tatoeba` feed, and save the result as `full` again. Measure name search on the full load. No full re-import, and no README change: this is a one-off.
  >
  > **Blocked by:** 04, 06
  >
  > **Status:** open: all Docker steps, see PLAN.md Next session
  >
  > - [ ] `sh docker/snapshot.sh restore full`, then the updater's start applies V5 only
  > - [ ] After the `tatoeba` feed run, a full-load sentence document has `headwords` and `exampleFor`
  > - [ ] Name searches take 3–40 ms (a lone kana about 200 ms) through the running service: R14.1 is ✅
  > - [ ] R14.8 is ✅
  > - [ ] `sh docker/snapshot.sh save` writes the new `full`; `list` shows it
- **Archived:** `written_reports/specs/2026-11-24-name-search-and-integration-tests/issues/08-sentence-headwords-on-seed.md` § (intro) → HISTORY.md, text below
  > **What to build:** The service's hand-kept `example-sentence` mapping gets `headwords` and `exampleFor` as keyword fields. A full-load sentence that marks 食べる with `~`, and that sorts ahead of 170682 and 207310 under D97, joins the seed generator's sentence list. Schema and seed are regenerated from the refreshed full load. On a fresh seed stack, sentence documents carry the arrays, so R4.2 can be built and tested next session.
  >
  > **Blocked by:** 06, 07
  >
  > **Status:** partial: mapping fields done; seed sentence and seed regeneration (Docker) left
  >
  > - [ ] The mapping copy has both fields as keywords
  > - [ ] The seed generator has one more sentence id, with a comment saying why
  > - [ ] Seed files were regenerated by the script, not hand-edited
  > - [ ] On a fresh seed stack, 170682 has `headwords` 最近, 猫, は, 鼠, を, 食べる
  > - [ ] The new seed sentence has 食べる in `exampleFor`
  > - [ ] README's seed counts say 3 sentences; `./mvnw verify` is still green
  > - [ ] PLAN.md "Next session" is rewritten for R4.1–R4.4
- **Placed:** `written_reports/specs/2026-11-24-name-search-and-integration-tests/spec.md` § (intro) → phases/01-name-search-and-integration-tests/phase.md (meta line)
- **Placed:** `written_reports/specs/2026-11-24-name-search-and-integration-tests/spec.md` § Problem Statement → phases/01-name-search-and-integration-tests/phase.md § Problem Statement
- **Placed:** `written_reports/specs/2026-11-24-name-search-and-integration-tests/spec.md` § Solution → phases/01-name-search-and-integration-tests/phase.md § Solution
- **Placed:** `written_reports/specs/2026-11-24-name-search-and-integration-tests/spec.md` § User Stories → phases/01-name-search-and-integration-tests/phase.md § User Stories
- **Placed:** `written_reports/specs/2026-11-24-name-search-and-integration-tests/spec.md` § Implementation Decisions → phases/01-name-search-and-integration-tests/phase.md § Implementation Decisions
- **Placed:** `written_reports/specs/2026-11-24-name-search-and-integration-tests/spec.md` § Testing Decisions → phases/01-name-search-and-integration-tests/phase.md § Testing Decisions
- **Placed:** `written_reports/specs/2026-11-24-name-search-and-integration-tests/spec.md` § Out of Scope → phases/01-name-search-and-integration-tests/phase.md § Out of Scope
- **Placed:** `written_reports/specs/2026-11-24-name-search-and-integration-tests/spec.md` § Further Notes → phases/01-name-search-and-integration-tests/phase.md § Further Notes
- **D0:** Postgres is the source of truth; ES holds search copies. Single source of truth; spokes decoupled. Rejected: MySQL (diagram V03 is outdated).
- **D1:** Dictionary data only; user accounts and lists go to a future user service. Clean boundaries, consistent with splitting repos per application. Rejected: none stated.
- **D2:** Own read-only copies of the updater's entities and ES documents. Repos stay independently buildable/deployable; read shapes can differ. Rejected: a shared library.
- **D3:** The updater owns the schema (Flyway); this service runs `ddl-auto=validate`. One owner; drift fails at startup, not at query time. Rejected: none stated.
- **D4:** Java version differs per repo (25 here, 26 in the updater). Repos are independent; user's call. Rejected: none stated.
- **D6:** Package name differs per repo (`baddee` here, `badee` in the updater). User's call; harmless. Rejected: none stated.
- **D7:** Package by feature with the same sub-package names per module. Matches the modular monolith in V03; already scaffolded. Rejected: none stated.
- **D8:** Public reads, no auth; rate limiting later, at the edge. Public dictionary; no user auth in this service (D1). Rejected: none stated.
- **D9:** Spring Modulith with a `verify()` test. Enforces module boundaries in the build. Rejected: none stated.
- **D10:** `search` is the orchestrator; each module owns its queries and exposes an API. Single search bar; no cross-module table access. Rejected: none stated.
- **D11:** `lists` serves read-only default lists only. Follows D1. Rejected: none stated.
- **D14:** The updater adds kuromoji + ICU analyzers (X2). The analyzer controls candidate quality; `search` ranks on top. Rejected: none stated.
- **D17:** `search` ranks with its own tiered rules. Scores are not comparable across indexes and Postgres. Rejected: raw ES scores.
- **D18:** Names stay Postgres-only. Keep the updater's architecture. Rejected: none stated.
- **D20:** REST `/api/v1` + springdoc OpenAPI + page/size pagination. Simple for any client; typed contract. Rejected: none stated.
- **D23:** Read-only Postgres role (and a read-only ES key in production). Enforces read-only at the DB level. Rejected: none stated.
- **D25:** No shared module; app-level pieces in the root package, each module owns its security chain and CORS. User wants no shared infrastructure that modules rely on; the root pieces are app-level, not module code. Rejected: a `shared` OPEN module (D13); fully per-module (it loses the deny-all net for paths no module owns, and Boot's default login locks every URL until the first module chain exists).
- **D27:** Connection settings are env vars with local defaults. Works out of the box locally; production overrides without code changes. Rejected: none stated.
- **D28:** `page` ≥ 0 (default 0), `size` 1–100 (default 20); over max → 400. Clear contract; no shared pagination classes. Rejected: clamping.
- **D29:** Modules own their exceptions; all errors render as RFC 9457. The root never needs to know any module; one format for the whole API. Rejected: none stated.
- **D30:** Root `RequestIdFilter`; each module logs in its own `aop/`. A request id must exist before any module runs; module logging stays per-module (firmer modular design, accepting repetition). Rejected: none stated.
- **D33:** No Cognito here: this API has no users. Keep in-app hardening (deny-all net, security headers). Rejected: removing Spring Security entirely.
- **D34:** Source order is data, not ranking. The order lives only in the source files, so once the updater drops it, no downstream code can restore it. Rejected: none stated.
- **D35:** Collections load lazily in batches, never join-fetched. User's call: assume the updater keeps gloss order. Batch fetch avoids N+1 without `MultipleBagFetchException` and keeps the setting inside the module. Rejected: join fetch / entity graph (two `List`s in one fetch throw `MultipleBagFetchException` and multiply rows).
- **D36:** Vocab candidates come from one ES `bool` query with named clauses. One request per page with correct paging; `search` re-ranks by tier anyway (D17). Rejected: none stated.
- **D37:** Module API = one `<Module>Api` facade in the base package. User's call. A small, explicit API per module, with no Modulith annotations needed; template for all modules. Rejected: `@NamedInterface` on `services/` + `dto/`; an OPEN module (exposes repositories/entities).
- **D57:** Elasticsearch 9.4.8 in both repos' compose files. Boot 4.1 ships the 9.x Java client; an 8.x server rejects it. Rejected: ES 8.15.3 (the previous version).
- **D59:** Seed data is copied from a full load by `docker/generate-seed.py`. The seed always has the real schema and data shapes. Rejected: hand-written seed data.
- **D71:** Full load once, then snapshot/restore. A full load took ~25 min (~16 min after the port); saving takes ~50 s, a restore ~30 s. Rejected for now: speeding up the updater (batch inserts, X7).
- **D74:** Two stack modes, seed and empty. Flyway cannot run on tables it did not create: the `local` profile adopts them as V1 and then fails on V2 (`retired_at` exists). Concatenating the migrations is exact and needs no Java. Rejected: D62 (a partly hand-edited schema file).
- **D76:** Retired entries are returned unchanged by detail endpoints; search never returns them. Matches updater ADR-0001: stored ids keep resolving. Rejected: none stated (a flag can be added later if the user service needs it).
- **D77:** Controller-test fixtures copy real JMdict entries. The old fixtures were from memory: `1415370` is 第一歩, not たばこ, and real POS/misc are the expanded DTD text, not codes (X10). Rejected: fixtures written from memory.
- **D78:** Docs system with `CLAUDE.md` rules, one purpose per file, budgets and a `HISTORY.md` archive (replaces D70). Why: none stated in the sources. Rejected: D70 (cross-repo decisions logged in both repos).
- **D79:** Query text stays limited to 100 characters (was O5). Bounds ES term/prefix work; dictionary queries are short; accepted as advised. Rejected: none stated.
- **D80:** Logging aspects rely on the log pattern for the request id (was O6). Accepted as advised. Rejected: adding the id in code.
- **D81:** `spring-boot-starter-aspectj` is declared in the pom (was O7). If the JPA dependency changes, the aspects would stop running silently; accepted as advised. Rejected: inheriting it through JPA.
- **D82:** No `dto/` layer until the shapes must differ (was O8). Accepted as advised. Rejected: a `dto/` layer now.
- **D83:** Module chains allow every method; writes get 405 (was O9). Accepted as advised ("keep as is"). Rejected: restricting to GET/HEAD.
- **D84:** Radical search matches all selected radicals; ordered by strokes, frequency, character; paged; no bare rows (was O11). Went as advised (SQL `GROUP BY kanji HAVING count = n`). Rejected: none stated.
- **D85:** Kanji detail returns bare rows and retired kanji unchanged (was O12). Like D76; went as advised. Rejected: none stated.
- **D86:** Two kanji records, `KanjiDetail` and `KanjiSummary` (was O13). Went as advised. Rejected: one kanji record.
- **D87:** `GET /api/v1/radicals` returns all radicals grouped by stroke count, with kanji counts, not paged (was O14). The user chose the grouped shape. Rejected: a flat list (advised by then).
- **D88:** RADKFILE stand-in radicals are returned as stored. Asked in the Phase 2 session without an O id. Rejected: none stated.
- **D89:** Radical search filters `strokes` (exact), `grade`, `joyo`, combined with AND. Asked in the Phase 2 session without an O id. Rejected: none stated.
- **D90:** Name search tiers: exact > prefix > a later translation word starts with q; then by id (was O15). Chosen as advised; names have no frequency or common flag. Rejected: tiers with substring partial (`li` would match `William`; 1–2 letter queries can't use the index); exact + prefix only.
- **D91:** Name search calls the updater's X5 functions; the updater adds them first. This service never creates database objects. Rejected: names now with unindexed `unnest()` SQL and a rewrite later; no indexes.
- **D92:** This repo holds the app-wide docs. `written_reports/` already held the app-wide diagrams. Rejected: the updater; a new umbrella docs repo.
- **D93:** Integration tests required as an In-Scope NFR (N1.5), replacing D22. User's choice. Rejected: Stretch (advised, kept D22); Out-of-Scope.
- **D94:** User lists, history and import/export live in the front-end, on the device; the user service is Stretch. The user asked whether lists could live on the device; local-first was advised. Rejected: local plus accounts now; server only.
- **D95:** REQUIREMENTS.md rows are the task list; PLAN.md slimmed. The user, worried about context use, asked whether PLAN.md was obsolete; slimming was advised. Rejected: delete PLAN.md (decisions into REQUIREMENTS.md); keep it as it was.
- **D96:** Updater code may change when an R row here needs it, tracked by its `X<n>`, updater committed first. Parking updater work as an `X<n>` spec left `/names?q=` returning 500 for a week; pros: no blocked rows, both sides tested together, specs can't drift. Rejected: parking updater work as specs to do later.
- **D97:** `sentences?word=` matches the headword through X12's ES arrays. Parsing the source format is the updater's job, like D14. Rejected: a Postgres regex over `index_words`, unindexed, about 150k rows.
- **D98:** Sentence detail returns retired sentences unchanged and leaves out raw `index_words`; text search on default analyzers until X2. Like D76; R4.5 will add segments; match quality is left to X2. Rejected: none stated.
- **D99:** Integration tests are `*IT` under Failsafe, on single containers loading the `docker/` seed files, with a minimal GitHub Actions workflow. Keeps `./mvnw test` Docker-free (N1.4), and seed data has one source (D59). Rejected: test-only fixtures; the compose file.
- **D100:** Docker-only steps collect in a standing "Docker session" section in PLAN.md. "Next session" moves on to codeable work. Rejected: keeping those steps in "Next session" (blocks the next codeable work behind a machine change); a separate doc (one more file with its own budget).
- **D101:** The five-step build order. Search is built on top of normalization and parsing before sentences join it. Rejected: the earlier order (R4.1–R4.4 → R1.5 → R5 → R6 → R7 → R8, R10 → R9).
- **D102:** `PLAN.md`, `CONTEXT.md` and `HISTORY.md` live in `written_reports/`. At the user's request, so every written doc of this repo is in one folder beside `REQUIREMENTS.md`. Rejected: none stated.
- **ID map:** `OUT1` → X101
- **ID map:** `OUT2` → X102
- **ID map:** `OUT3` → X103
- **ID map:** `OUT4` → X104
- **ID map:** `OUT5` → X105
- **ID map:** `OUT6` → X106
- **ID map:** `OUT7` → X107
- **ID map:** `OUT8` → X108
- **ID map:** `OUT9` → X109
- **ID map:** `OUT10` → X110

## 2026-11-26: Gap-fill after the restructure (D103, D78, D92, D95, D100, D101, D102, N1.3, N1.4, N5.4, R20.4)

- **D103:** Docs follow the standard `docs/` set (REQUIREMENTS, GLOSSARY, PLAN with `phases/`, HISTORY, JUMPPOINT); REQUIREMENTS rows and phase task files are the task list. The restructure moved the docs out of `written_reports/`, so the old docs-system decisions no longer described the repo; advised and accepted. Rejected: leaving D78, D95, D102 as they were and fixing them later with /amend.
- **D78 old text:** Docs system: `CLAUDE.md` rules, one purpose per file, size budgets, `HISTORY.md` archive. A cross-repo decision lives in the repo it changes (replaces D70). Small choices are reported in chat only
- **D95 old text:** REQUIREMENTS.md rows are the task list (status tags track progress); PLAN.md keeps only Next session, build order and decisions. Specs live in `written_reports/specs/`, gitignored
- **D102 old text:** `PLAN.md`, `CONTEXT.md` and `HISTORY.md` live in `written_reports/` with `REQUIREMENTS.md`; there is no `docs/` folder
- **D92 old text:** This repo holds the app-wide docs: `written_reports/REQUIREMENTS.md` and the diagrams, for all four applications. Per-repo decisions stay in each repo; the updater links here
- **D100 old text:** Work without Docker goes on to 🔵; its Docker-only steps collect in PLAN.md "Docker session", done in one sitting on a Docker machine
- **D101 old text:** The five-step build order in "Build order"
- **N1.3, N1.4:** tagged `✅`: `./mvnw test` ran green on 2026-11-26 (57 tests, Modulith `verify()` passes, controller tests import the real security chains). Old tag: `⬜`.
- **N5.4 old text:** Every repo follows the docs system (D78, U10)
- **R20.4 old text:** acceptance criterion "A forced 500 shows an error message, not a blank page"; now adds "A response delayed over 1 s shows a loading indicator", so the slow case is testable.
- **R12, R15:** capability tags set by roll-up of their rows during the restructure (R12 ✅ → `🟡`, R15 ⬜ → `🟡`); confirmed by the user.

## 2026-12-05: Phase 01 Name search and integration tests archived (R3.2, R14.1, R14.8)

- **R-ids closed:** R3.2, R14.1, R14.8
- **Decisions:** D90, D91, D93, D96–D99 (and the updater's U18)
- **Notable choices:** Task 02 did a fresh full load instead of restore-and-migrate, by the user's choice, because this machine had no saved snapshot; Flyway shows V1–V5 applied, and restoring the new full snapshot showed 743,693 name_entry rows, the V5 functions and 147,838 example-sentence docs with exampleFor.; Name search on the full load as dictionary_reader: 田中 1.5–1.8 ms, たなか 1.5–1.6 ms, tanaka 3.2–3.4 ms; 田中 uses a Bitmap Index Scan on name_entry_jp_text_idx. The 3–40 ms range was read as a ceiling.; docker/postgres/init/01-seed-data.sh got its execute bit; without it Postgres on Docker Desktop 29 failed with 'bad interpreter: Permission denied'.; Seed sentence 193344 (もっと果物を食べるべきです。) was added as the ~-marked good example for 食べる; 81964 was the only other candidate, and it is longer.; ReadOnlyRoleIT proves the ITs run as dictionary_reader; its write runs on a raw connection with read-only off and is always rolled back, because the pool's hikari.read-only would otherwise mask the permission error.; CI: GitHub Actions run 47578030395 of ./mvnw verify on phase/01-name-search-and-integration-tests-t04 concluded success.
- **Branch:** phase/01-name-search-and-integration-tests

## 2026-12-05: Amended R14.1 (R14.1)

- **R14.1:** now: X5: `pg_trgm`, two functions and two trigram indexes on `name_entry` (spec in the updater's PLAN), for R3.2 | criterion: A name search takes at most 40 ms on the full load. Faster is never a failure; the 3 ms floor was only the range seen when X5 was specced, and phase 01's full-load run measured 1.5–3.4 ms.
- **R14.1 old text:** X5: `pg_trgm`, two functions and two trigram indexes on `name_entry` (spec in the updater's PLAN), for R3.2 | criterion: A name search takes 3–40 ms on the full load

## 2026-12-05: Grilled the next phases (D104–D115, O1, O2, O3, O17, O18, R2.5, R5.2, R5.3, R6.1, R6.2, R7.1, R7.7, R8.4, R14.4, R14.7, R20.5, R20.7, R21.1, R21.3, R25.1, S2, S3, S20)

- **D104:** Normalization is own table-driven code (closes O2). No dependency, and we control Hepburn/wāpuro edge cases. Rejected: ICU4J transliterator (big, its rules differ from wāpuro input), a Java port of WanaKana.
- **D105:** Kuromoji (IPADIC) splits; own rule table deinflects and names the chain (closes O1). Naming the chain needs rules anyway, and Kuromoji matches the ES analyzer X2 adds, so splits agree. Rejected: Sudachi (ES side would need its plugin), no tokenizer (weak splits for R4.5 and R9.2).
- **D106:** JmdictFurigana is the furigana source (closes O17). Checked 2026-12-05: README says the data is CC BY-SA like JMdict (MIT covers the code), public JSON/text download, a release on the 25th of each month; entries are keyed by writing + reading with no `ent_seq`, so R14.7 now matches on those. Rejected: none considered.
- **D107:** Input language `lang=auto|ja|en`, auto reading ambiguous ASCII as English, plus a toggle. The user wants to choose Japanese or English, with English preferred when ambiguous. Rejected: search both and merge, prefer romaji, toggle only with no auto.
- **D108:** Next.js + React + TypeScript, static export on S3 + CloudFront with rewrites to shell pages (closes O18). The user chose Next.js; static export keeps X109 and the cheap host while keeping clean shareable URLs. Rejected: query-string URLs, Next.js server (SSR) which retires X109 and adds a service; Vue, SvelteKit.
- **D109:** Eras Meiji–Reiwa with 元年 and rejection past an era's end; numerals to 兆 with mixed and 〇 forms. Accepted advice: covers modern dates and everyday numbers. The user noted a converter tool can be an option (S2 widened). Rejected: none.
- **D110:** Deinflection scope (verbs, i/na-adjectives, the listed forms, chains of 5, no lexical keigo). Accepted advice: covers learner input; lexical keigo are separate dictionary words. Rejected: none.
- **D111:** OpenJLPT is the word-level JLPT source (closes O3). The user asked for alternatives to tanos; OpenJLPT is CC BY-SA 4.0, Waller-derived, carries `jmdict_id` (99.7% linked) and ships JSON per level; it's young (14 commits, last 2026-10-02), so pin a release. Rejected: open-anki-jlpt-decks (MIT, no JMdict ids, last commit 2025-08), jlpt-vocab-api (no licence), tanos.co.uk directly (licence unreachable).
- **D112:** No name detection; the learner picks the type, default vocabulary + kanji; type #tags and filter #tags. The user: "it should be togglable between Name, Sentences, Vocabulary, Kanji/Radicals … sentence search … by adding #sentences (just like jisho.org)". Rejected: heuristic name detection, all types by default, vocabulary-only default, type #tags only.
- **D113:** Kanji text search by meaning, readings and characters (new R2.5). The user asked for meaning and kanji, and accepted readings. Rejected: characters only, Stretch.
- **D114:** Handwriting is KanjiCanvas (MIT) in the browser; S3 moves to In-Scope as R21.3. The user asked for jisho's draw tool; client-side needs no backend and costs nothing. Rejected: own matcher on KanjiVG paths in a `handwriting` module, Zinnia/Tomoe via WASM (LGPL-2.1 model, no maintained build).
- **D115:** Drawing pad and radical picker are buttons beside the search box that insert kanji into it. Like jisho; search still runs on Enter (X110). Rejected: a separate kanji-tools page.
- **R6.1 old text:** Detects the input type: English, romaji, Japanese, or likely name | `eat`→English, `taberu`→romaji, `食べる`→Japanese
- **R5.2 old text:** Converts era years to Gregorian years and back | 令和7年 ↔ 2025, 平成元年 → 1989
- **R5.3 old text:** Converts kanji numerals to digits and back, including 万 and 億 | 二千二十五 ↔ 2025, 三億 → 300000000
- **R6.2 old text:** Deinflects a word to its dictionary form and names the chain of inflections | 食べられなかった → 食べる (potential + negative + past)
- **R7.1 old text:** `GET /api/v1/search?q=&types=vocabulary,kanji,names,sentences&page=&size=` returns ranked results across types | `types=kanji` returns only kanji. An unknown type returns 400
- **R8.4 old text:** Words by JLPT level | N5 list is non-empty and every entry has `jlpt=5` | blocked by O3, X6
- **R14.4 old text:** X6 (new spoke): word-level JLPT, for R8.4 | Vocab rows carry a JLPT level from the chosen list | blocked by O3
- **R14.7 old text:** New spoke `furigana`: import JmdictFurigana, keyed by `ent_seq` plus the writing and reading, for R9 | Every common vocab writing that contains kanji has segments | licence check against U12 first, O17
- **R20.5 old text:** `#tag` words in the search box are sent as the `tags=` parameter (R7.5) | `#slang やば` sends `q=やば&tags=slang`
- **R21.1 old text:** A radical picker, grouped by stroke count (R2.4), runs a radical search (R2.2) | Picking 化 and 木 shows 休 and 体
- **R25.1 old text:** criterion listed EDRDG (JMdict, JMnedict, KanjiDic2, RADKFILE), KanjiVG, Tatoeba and JmdictFurigana; now adds OpenJLPT and KanjiCanvas
- **S2 old text:** Normalization and parsing endpoints (`normalization`, `parsing`): public HTTP endpoints for the APIs in R5 and R6. _Why stretch:_ `search` only needs the Java APIs.
- **S3:** retired, moved to In-Scope as R21.3 (D114). Old text: Handwriting kanji search (new module `handwriting`, or recognition in the front-end): draw a kanji and get candidates from its strokes. _Why stretch:_ radical search covers the need.
- **S20 old text:** Handwriting input, OCR and mastery-map UIs (front-end) for S3, S4 and S6.
- **New:** R2.5 (kanji text search), R7.7 (`lang`), R20.7 (type selector, language toggle, tool buttons), R21.3 (drawing pad). PLAN: R2.5 and R7.7 join phase 03; R20.7 and R21.3 join phase 10.
- **Closed:** O1 → D105, O2 → D104, O3 → D111, O17 → D106, O18 → D108.

## 2026-12-05: Decisions for phase 02 (D107, D116, D117, D118, D119, D120, D121, R5.1, R6.1, R7.7, R20.7)

- **D107:** retired, replaced by D116. Old text: Input language is `lang=auto|ja|en`, default `auto`; `auto` reads ambiguous ASCII as English and reports the Japanese reading as an alternative; the search box has an Auto | Japanese | English toggle
- **D116:** Romaji first in `auto`, double quotes force English, English offered as the alternative. Telling `sake` (ambiguous) from `taberu` (romaji) needed an English word list; the user asked how jisho does it. Jisho's docs (jisho.org/docs, checked 2026-12-05) say Latin letters are converted to kana automatically and quotes force English (`"date"`); its beta fixes some romaji-looking English words (tide) without saying how. The user chose jisho's way. Rejected: a bundled SCOWL English word list, JMdict gloss words through VocabularyApi (parsing would need ES), an updater-made gloss list.
- **D117:** Lucene `lucene-analysis-kuromoji`, pinned to the ES server's Lucene major. Maintained, and its splits match the ES kuromoji analyzer X2 adds. Rejected: Atilika kuromoji-ipadic (unmaintained since 2016).
- **D118:** Words merge auxiliaries and て/た endings into the preceding verb or adjective, with surface, dictionary form and reading. R4.5 links words to vocab and R9.2 puts furigana on them; raw morphemes like まし link to nothing. Rejected: raw Kuromoji tokens.
- **D119:** Deinflection returns every candidate chain, shortest first, with its assumed word class; `search` filters by vocabulary + POS. られる is both potential and passive, so one guess loses matches. Rejected: one best chain by fixed preference.
- **D120:** Main kana spelling plus alternatives (zu → ず, alt づ); `search` tries alternatives only on no results, like jisho's beta. Rejected: main spelling only.
- **D121:** Phase 02 tests are plain JUnit table tests through the two APIs plus `ModularityTests`. They catch every acceptance case with no Docker, so rows can reach ✅ here. Rejected: `@ApplicationModuleTest` slices (slower, no extra coverage now).
- **R5.1 old text:** Converts romaji to kana in Hepburn and wāpuro spellings: ん before a vowel or y, っ from doubled consonants, long vowels | `konnichiha`→こんにちは, `kan'i`→かんい, `gakkou`→がっこう, `tōkyō`→とうきょう
- **R6.1 old text:** Detects the input type: English, romaji or Japanese. ASCII that is both valid romaji and an English word is marked ambiguous. There is no name detection: the learner picks the type (D112) | `eat`→English, `taberu`→romaji, `食べる`→Japanese, `sake`→ambiguous
- **R7.7 old text:** `lang=auto|ja|en` (default `auto`) sets the input language. `ja` always converts romaji to kana, `en` never converts, and `auto` uses R6.1, reading ambiguous input as English and reporting the Japanese reading as an alternative (D107) | `q=sake` returns English matches and reports さけ as an alternative. `q=sake&lang=ja` searches さけ. `lang=fr` returns 400
- **R20.7 old criterion:** Picking Names sends `types=names`. Picking Japanese sends `lang=ja`. An ambiguous result offers a one-click "search as Japanese" (cited D107)
- **D122:** Romaji converts to hiragana only. R5.1's examples are hiragana and katakana words match once X2's kana variants land. Rejected: uppercase → katakana (clashes with capitalized romaji like `Taberu`).
- **D123:** An era-change year converts to both era readings. Neither date is lost in search. Rejected: the later era only.

## 2026-12-06: Phase 02 Normalization and parsing archived (R5.1–R5.4, R6.1–R6.4)

- **R-ids closed:** R5.1–R5.4, R6.1–R6.4
- **Decisions:** D7, D9, D10, D37, D101, D104, D105, D109, D110, D112, D116, D117, D118, D119, D120, D121, D122, D123
- **Notable choices:** Romaji: mid-word nya/nyu/nyo reads as ん+や/ゆ/よ with the yōon as alternative; word-initial is always yōon (kanyuu → かんゆう, alt かにゅう); Romaji: classic Hepburn m before b/m/p is ん (shimbun, ammari); ō → とう main with おう alt, oo → おお main with とう-style alt; at most 16 spellings per word; Era input accepts ASCII, full-width and kanji-numeral years (令和七年) via NFKC and the numeral converter; era-change years return both readings, oldest first; Numerals: numberToKanji takes a digit string; 万/億/兆 need a coefficient; output keeps 一 before 万/億/兆 only; max 9999兆9999億9999万9999; zero is 〇; Input type: blank input throws IllegalArgumentException; any kana/kanji makes input Japanese even inside quotes; Deinflection: WordClass enum carries JMdict POS tags; the unchanged input is returned first as UNSPECIFIED; intermediate forms are candidates too; step names are romanized (tai, conditional-ba, progressive); Sentence splitting: Lucene 10.4.0 (ES 9.4.x); readings stay Kuromoji katakana (user choice); auxiliary runs after a noun merge into one word (学生 / でした)
- **Branch:** phase/02-normalization-and-parsing

## 2026-12-06: Amended D101 (D101)

- **D101:** now: The build order: phase 02 (normalization and parsing) first, then phases 03 (search), 04 (sentences) and 05 (lists) in parallel. The one ordering inside them: 04's task that adds sentences to unified search waits until 03's search module is merged. The strict 03 → 04 → 05 order was a sequencing preference, not a code dependency: 04 and 05 need only existing modules and data plus 02's APIs, so running them in parallel windows shortens the path to the front-end (10). Rejected: Keep 03 → 04 → 05 in order (fewest merge conflicts, one phase doc at a time); move only 05 up beside 03.
- **D101 old text:** The five-step build order, now PLAN phases 02–06

## 2026-12-14: Decisions for phase 03 (D124, D125, D126)

- **D124:** POS and misc tags are stored as JMdict codes and returned as codes. Codes make `tags=n` and `tags=sl` short, exact filter values and need no text parsing. Rejected: keeping the expanded text (awkward filter values, X10 retired), codes plus labels in the response (extra API work, changed shape).
- **D125:** Merged search fetches the first (page+1)×size candidates per type, ranks them together and slices the page. R7.3 needs one cross-type order, and this is deterministic and simple. Rejected: grouped per-type paging (breaks cross-type ranking).
- **D126:** `tags=` searches vocabulary only, and `types` naming anything else with `tags=` is 400. Tags exist only on vocabulary senses. Rejected: 400 for any non-vocabulary or missing `types`, filtering every type to nothing.

## 2026-12-14: R7.5 acceptance text amended (D124)

- **R7.5 old text:** `tags=slang` returns only words tagged slang. An unknown tag returns 400
- **R7.5 new text:** `tags=sl` (slang) returns only words tagged slang. An unknown tag returns 400
- **Why:** D124 makes tags JMdict codes, so the filter value is `sl`, not the word `slang`. Id and status unchanged.

## 2026-12-14: Phase 03 Search and ranking archived (R7.1–R7.7, R1.5, R2.5, R14.6, R14.9)

- **R-ids closed:** R7.1–R7.7, R1.5, R2.5, R14.6, R14.9
- **Decisions:** D7, D10, D17, D20, D28, D34, D36, D37, D76, D79, D96, D99, D100, D101, D112, D113, D116, D119, D120, D121, D124, D125, D126
- **Notable choices:** Unified search ranks kanji with a frequency as common (frequency doubles as rank); not in the spec, open for review; Search total is the sum of per-type totals, de-duplicated over collected candidates; a deinflected hit that is also a direct hit beyond the paging window is still counted twice; Search hits are {type, result} with lowercase type; names already searchable, sentences return 400 until phase 04; Input report shows each deinflection candidate's match by its first kanji writing (first reading for kana-only words); lang=ja on non-romaji ASCII searches English, quoted empty q returns 400; tags= takes JMdict codes (sl, not slang); tags with containsKanji returns 400; a tag-only listing is common first then id; blank tag entries are ignored; known codes cached from Postgres; Search requires q or tags (else 400); with tags and no q the input report is empty; Search owns SearchPageTooDeepException and one generic InvalidSearchRequestException for parameter 400s; X13 re-import re-ran only the jmdict feed on the full-x10 stack (vocab index and jmdict hash row dropped); no new snapshot was taken, so full-x10 no longer matches the live index
- **Branch:** phase/03-search-and-ranking

## 2026-12-14 — X120 done (verified with Docker)

X120 is built on branch `x10-tag-codes`: `JmdictParser` keeps the JMdict entity names for `<pos>`
and `<misc>` (`n`, `v1`, `sl`) instead of the expanded text; no migration. `JmdictModuleIT`
passes (9/9, whole suite 36/36). A full load into the service's stack (its snapshot `full-x10`)
holds codes in `sense_pos` and `sense_misc`, and the service's seed files were regenerated from
it, so its R14.6 is ✅. The ES `vocab` document still has no POS or misc; that is X123. Its text,
as it stood in PLAN.md:

- [ ] **X120** — Store POS/misc as JMdict codes (`n`, `v1`, `sl`) instead of the expanded
  text. Built `🔵` on branch `x10-tag-codes` (2026-12-14): `JmdictParser` keeps entity names;
  `JmdictParserTest` passes, `JmdictModuleIT` asserts codes but has not run (no Docker). Still
  to do: run the ITs, re-import `jmdict`, then move this to HISTORY.md. No schema change.

## 2026-12-15: Restructured existing docs into the standard set (no IDs)

- **Archived:** `HELP.md` § (intro) → HISTORY.md, text below
  > The following was discovered as part of building this project:
  >
  > * The original package name 'baddee.japanese-dictionary-services' is invalid and this project uses 'baddee.japanese_dictionary_services' instead.
  >
  > # Getting Started
  >
  > ### Reference Documentation
  > For further reference, please consider the following sections:
  >
  > * [Official Apache Maven documentation](https://maven.apache.org/guides/index.html)
  > * [Spring Boot Maven Plugin Reference Guide](https://docs.spring.io/spring-boot/4.1.2/maven-plugin)
  > * [Create an OCI image](https://docs.spring.io/spring-boot/4.1.2/maven-plugin/build-image.html)
  > * [Spring Web](https://docs.spring.io/spring-boot/4.1.2/reference/web/servlet.html)
  > * [Spring Security](https://docs.spring.io/spring-boot/4.1.2/reference/web/spring-security.html)
  > * [Spring Data JPA](https://docs.spring.io/spring-boot/4.1.2/reference/data/sql.html#data.sql.jpa-and-spring-data)
  > * [Spring Data Elasticsearch](https://docs.spring.io/spring-boot/4.1.2/reference/data/nosql.html#data.nosql.elasticsearch)
  > * [Spring Boot Actuator](https://docs.spring.io/spring-boot/4.1.2/reference/actuator/index.html)
  > * [Config Client](https://docs.spring.io/spring-cloud-config/reference/client.html)
  >
  > ### Guides
  > The following guides illustrate how to use some features concretely:
  >
  > * [Building a RESTful Web Service](https://spring.io/guides/gs/rest-service/)
  > * [Serving Web Content with Spring MVC](https://spring.io/guides/gs/serving-web-content/)
  > * [Building REST services with Spring](https://spring.io/guides/tutorials/rest/)
  > * [Securing a Web Application](https://spring.io/guides/gs/securing-web/)
  > * [Spring Boot and OAuth2](https://spring.io/guides/tutorials/spring-boot-oauth2/)
  > * [Authenticating a User with LDAP](https://spring.io/guides/gs/authenticating-ldap/)
  > * [Accessing Data with JPA](https://spring.io/guides/gs/accessing-data-jpa/)
  > * [Building a RESTful Web Service with Spring Boot Actuator](https://spring.io/guides/gs/actuator-service/)
  >
  > ### Maven Parent overrides
  >
  > Due to Maven's design, elements are inherited from the parent POM to the project POM.
  > While most of the inheritance is fine, it also inherits unwanted elements like `<license>` and `<developers>` from the parent.
  > To prevent this, the project POM contains empty overrides for these elements.
  > If you manually switch to a different parent and actually want the inheritance, you need to remove those overrides.
  >
- **Placed:** `written_reports/specs/2026-11-24-name-search-and-integration-tests/` (spec.md, issues/01..08) → already on the 2026-11-26 entry above; leftover copies moved, not deleted, to `.restructure-leftovers/written_reports/specs/`.

## 2026-12-15: Restructured existing docs into the standard set (R27-R29, S29, D127-D138)

Sections of `docs/HISTORY.md` itself (already at a standard path) and `docs/PLAN.md`'s own rewrite stay as they were; every other source section is listed. `docs/CONTEXT.md`, `docs/configuration.md` and `HELP.md` are removed; configuration.md is archived whole because it fits no template section (it was a reference doc; `README.md` and the code remain the place to look).

- **Archived:** `HELP.md` § (intro) → HISTORY.md, text below
  > ### Reference Documentation
  > For further reference, please consider the following sections:
  >
  > * [Official Apache Maven documentation](https://maven.apache.org/guides/index.html)
  > * [Spring Boot Maven Plugin Reference Guide](https://docs.spring.io/spring-boot/4.1.1/maven-plugin)
  > * [Create an OCI image](https://docs.spring.io/spring-boot/4.1.1/maven-plugin/build-image.html)
  > * [Spring Data Elasticsearch](https://docs.spring.io/spring-boot/4.1.1/reference/data/nosql.html#data.nosql.elasticsearch)
  > * [Spring Data JPA](https://docs.spring.io/spring-boot/4.1.1/reference/data/sql.html#data.sql.jpa-and-spring-data)
  >
  > ### Guides
  > The following guides illustrate how to use some features concretely:
  >
  > * [Accessing Data with JPA](https://spring.io/guides/gs/accessing-data-jpa/)
  >
  > ### Maven Parent overrides
  >
  > Due to Maven's design, elements are inherited from the parent POM to the project POM.
  > While most of the inheritance is fine, it also inherits unwanted elements like `<license>` and `<developers>` from the parent.
  > To prevent this, the project POM contains empty overrides for these elements.
  > If you manually switch to a different parent and actually want the inheritance, you need to remove those overrides.
- **Archived:** `docs/CONTEXT.md` § (intro) → HISTORY.md, text below
  > How the updater works and the rules it follows: only what the code can't tell you.
  > Tasks and decisions: [`PLAN.md`](./PLAN.md). Profiles and properties:
  > [`configuration.md`](./configuration.md). Running it: [`README.md`](../README.md).
  >
  > _Last updated: 2026-12-14_
- **Placed:** `docs/CONTEXT.md` § What it is → REQUIREMENTS.md § Summary
- **Archived:** `docs/CONTEXT.md` § Shape: hub and spokes → HISTORY.md, text below
  > - `hub/`: shared machinery. The scheduler and admin API, feed version tracking
  >   (`source_version`, one content hash per feed), retirement, security, streaming XML.
  > - `spokes/<source>/`: one module per source. Each has `fetch/` (download), `parse/`
  >   (stream the file), `domain/` (entities + repositories) and, where searched, `search/`
  >   (the ES document and index writer).
  >
  > | Spoke id | Feeds | Writes |
  > |---|---|---|
  > | `jmdict` | `jmdict` (JMdict_e) | `vocab_entry`, `reading`, `sense`, `sense_*`; ES `vocab` |
  > | `jmnedict` | `jmnedict` | `name_entry` |
  > | `kanji` | `kanji.kanjidic2`, `kanji.radkfile`, `kanji.kanjivg` | `kanji`, `radical`, `kanji_radical` |
  > | `tatoeba` | `tatoeba` | `example_sentence`; ES `example-sentence` |
  >
  > Schema: `src/main/resources/db/migration/V*.sql`. ES documents: `spokes/*/search/`.
- **Placed:** `docs/CONTEXT.md` § How a run works → REQUIREMENTS.md § In-Scope (R28)
- **Placed:** `docs/CONTEXT.md` § Retirement (U11) → REQUIREMENTS.md § In-Scope (R27)
- **Archived:** `docs/CONTEXT.md` § Data caveats → HISTORY.md, text below
  > - Gloss, POS and misc lists keep JMdict order through `*_order` columns (U3).
  > - POS and misc are stored as JMdict entity codes (`n`, `v1`, `sl`), not the expanded DTD text:
  >   the parser reads entity references unexpanded (X120). `<field>` and `<dial>` aren't stored (X113).
  > - `example_sentence` is keyed by the Japanese Tatoeba sentence id.
  > - Free text and lists are `text` / `text[]` with no length limit
  >   (`UpdaterComponentApplicationIT.freeTextColumnsAreNotLengthLimited`).
- **Placed:** `docs/CONTEXT.md` § Stack → REQUIREMENTS.md § Summary
- **Archived:** `docs/CONTEXT.md` § Glossary → GLOSSARY.md § Terms; HISTORY.md, text below
  > | Term | Meaning | Avoid |
  > |---|---|---|
  > | Feed | One upstream file tracked by content hash (`jmdict`, `kanji.radkfile`) | source file, dataset |
  > | Spoke | The module that fetches, parses and stores one source; may own several feeds | plugin, connector |
  > | Sub-source | One of the three kanji feeds; each owns its own fields of a kanji row | |
  > | Entry | One top-level record under its stable upstream key (ent_seq, Tatoeba id, kanji character) | item, record, word |
  > | Active entry | An entry the latest processed file of its feed still contains | |
  > | Retired entry | An entry whose key left upstream; row kept, gone from search | deleted, archived |
  > | Retire guard | The smallest share of active entries one run may leave active | |
  > - **`example-sentence` mapping on an existing index (X122).** Spring Data creates the index and
  >   its mapping only when the index is missing, so a snapshot index made before X122 keeps dynamic
  >   mapping and `headwords` / `exampleFor` become `text`. Before re-running the `tatoeba` feed on
  >   it, run `PUT /example-sentence/_mapping` with
  >   `{"properties":{"headwords":{"type":"keyword"},"exampleFor":{"type":"keyword"}}}`.
  >   Headwords are each B-line token with `(reading)`, `[nn]`, `{form}` and `~` stripped.
- **Archived:** `docs/PLAN.md` § (intro) → HISTORY.md, text below
  > Ordered phases of R-ids from [REQUIREMENTS.md](REQUIREMENTS.md). No task text here; tasks live in `phases/NN-slug/tasks/`.
  >
  > _Last updated: 2026-12-15_
- **Archived:** `docs/PLAN.md` § Phases → HISTORY.md, text below
  > | # | Phase | R-ids | N-ids checked here | Blocked by | Status |
  > |---|---|---|---|---|---|
  > | 01 | Dictionary service data needs | R29.1, R29.2, R29.3 | none | none | `🟡` |
  >
  > **Parallel:** Not stated.
- **Archived:** `docs/PLAN.md` § 01: Dictionary service data needs → HISTORY.md, text below
  > - **Closes:** R29.1 (ES multi-fields), R29.2 (JMdict field and dial tags), R29.3 (POS and misc codes on `vocab`, done)
  > - **Why here:** Committed specs the dictionary service depends on; its REQUIREMENTS marks each blocked row.
  > - **Done when:** R29.1, R29.2 and R29.3 are `✅`.
  > - **Phase doc:** not written yet
- **Archived:** `docs/PLAN.md` § Not planned → HISTORY.md, text below
  > S29 (word-level JLPT source) waits on the dictionary service choosing a list (its O3); it gets a phase then.
- **Archived:** `docs/configuration.md` § (intro) → HISTORY.md, text below
  > The updater is configured with Spring profiles. There is **no default profile**:
  > `application.properties` holds only settings shared by every profile, and has no
  > datasource URL or auth settings. Starting without a profile fails fast
  > ("Failed to configure a DataSource").
  >
  > | Profile | Where the updater runs | Databases | Admin auth | Runs feeds on start-up |
  > |---|---|---|---|---|
  > | `local` | On the host: IDE or `./mvnw spring-boot:run -Dspring-boot.run.profiles=local` | compose DBs on `localhost:5432` / `localhost:9200` | stub: `Bearer dev-token` | no |
  > | `docker` | As the `updater` service of `docker-compose.yml` | compose service names `postgres` / `elasticsearch` | stub: `Bearer dev-token` | yes |
  > | `prod` | AWS (not deployed yet) | env vars (RDS + Elastic Cloud) | Cognito | no |
  >
  > `local` and `docker` are standalone, so their dev settings are duplicated. Change
  > both files together. A config server may replace this later (see `docs/PLAN.md`).
  >
  > Integration tests activate `local` (`support/IntegrationTest`); Testcontainers'
  > `@ServiceConnection` replaces its localhost URLs.
- **Archived:** `docs/configuration.md` § Files → HISTORY.md, text below
  > - `application.properties`: shared settings. JPA/Flyway (`ddl-auto=validate`), cron
  >   `0 0 3 * * *`, `updater.run-on-startup=false`, `updater.admin.stub-auth=false`,
  >   required group `updater-admin`, and only the `health` Actuator endpoint exposed.
  > - `application-local.properties` / `application-docker.properties`: user and password
  >   `updater`/`updater`, `baseline-on-migrate=true` (adopts pre-Flyway databases as V1),
  >   stub auth with `dev-token`.
  > - `application-prod.properties`: every connection setting and secret comes from an env
  >   var with no default (see below). `baseline-on-migrate=false`.
- **Archived:** `docs/configuration.md` § Updater properties → HISTORY.md, text below
  > | Property | Default | Meaning |
  > |---|---|---|
  > | `updater.schedule.cron` | `0 0 3 * * *` | When every feed runs. `-` disables it (tests). |
  > | `updater.run-on-startup` | `false` (`true` in `docker`) | Queue a run of every feed when the app is ready. |
  > | `updater.<feedId>.retire-guard` | `0.98` | See ADR 0001. |
  > | `updater.<feed>.url` | built in | Upstream mirror override (see `application.properties`). |
  > | `updater.admin.stub-auth` | `false` | `true` accepts only `updater.admin.dev-token`. Never in prod. |
  > | `updater.admin.required-group` | `updater-admin` | Cognito group needed for `/admin/**`. |
  > | `updater.admin.cognito.client-ids` | none | Allowed Cognito app clients (when stub auth is off). |
  >
  > Runs from the admin API and start-up share one background thread, so they queue
  > instead of overlapping. The cron run uses the scheduler thread.
- **Archived:** `docs/configuration.md` § `prod` env vars (all required) → HISTORY.md, text below
  > | Env var | Property |
  > |---|---|
  > | `SPRING_PROFILES_ACTIVE=prod` | |
  > | `DB_URL` | `spring.datasource.url` (e.g. `jdbc:postgresql://<rds-endpoint>:5432/updater`) |
  > | `DB_USERNAME`, `DB_PASSWORD` | datasource login (the schema owner: Flyway runs as this user) |
  > | `ELASTICSEARCH_URIS` | Elastic Cloud endpoint (`https://...:443`) |
  > | `ELASTICSEARCH_API_KEY` | `spring.elasticsearch.api-key` (encoded API key) |
  > | `COGNITO_ISSUER_URI` | `https://cognito-idp.<region>.amazonaws.com/<userPoolId>` |
  > | `COGNITO_CLIENT_IDS` | comma-separated app client ids |
- **Archived:** `docs/configuration.md` § Endpoints → HISTORY.md, text below
  > - `GET /actuator/health`: open, UP/DOWN only. Used by the Docker healthcheck.
  > - `GET /admin/updates`, `POST /admin/updates[/{id}]`: Bearer token plus group (see
  >   `hub/SecurityConfig`).
- **Archived:** `docs/configuration.md` § Local logins (`docker-compose.yml`) → HISTORY.md, text below
  > | What | Where | Login |
  > |---|---|---|
  > | Postgres, read-only (for other apps) | `localhost:5432/updater` | `dictionary_reader` / `dictionary_reader` |
  > | Postgres, owner (the updater) | `localhost:5432/updater` | `updater` / `updater` |
  > | Elasticsearch | `http://localhost:9200` | none (security off) |
  > | Updater admin API | `http://localhost:8081` | `Authorization: Bearer dev-token` |
  >
  > `dictionary_reader` is created by the `db-init` service (`docker/postgres/dictionary_reader.sql`). It
  > has `SELECT` on every table, including tables Flyway adds later (default privileges).

- **D127:** was U2. Compose stack in this repo. Why and rejected: see the earlier entries under U2 in this file.
- **D128:** was U3. Why and rejected: see the earlier entries under U3 in this file.
- **D129:** was U9. Why and rejected: see the earlier entries under U9 in this file.
- **D130:** was U10. Why and rejected: see the 2026-11-14 entry (Docs restructure, U10) in this file.
- **D131:** was U11. Why and rejected: see the earlier entries under U11 in this file.
- **D132:** was U12. Why and rejected: see the earlier entries under U12 in this file.
- **D133:** was U13. Why and rejected: see the earlier entries under U13 in this file.
- **D134:** was U14. Why and rejected: see the earlier entries under U14 in this file.
- **D135:** was U15. Why and rejected: see the earlier entries under U15 in this file.
- **D136:** was U16. Why and rejected: see the earlier entries under U16 in this file.
- **D137:** was U17. Why and rejected: see the 2026-11-23 entry (Task lists moved to REQUIREMENTS.md, U17) in this file.
- **D138:** was U18. Why and rejected: see the 2026-11-23 entry (X118 done, X122 added, U18) in this file.
- **ID map:** `U2` → D127
- **ID map:** `U3` → D128
- **ID map:** `U9` → D129
- **ID map:** `U10` → D130
- **ID map:** `U11` → D131
- **ID map:** `U12` → D132
- **ID map:** `U13` → D133
- **ID map:** `U14` → D134
- **ID map:** `U15` → D135
- **ID map:** `U16` → D136
- **ID map:** `U17` → D137
- **ID map:** `U18` → D138
- **ID map:** `X112` → R29.1
- **ID map:** `X113` → R29.2
- **ID map:** `X123` → R29.3
- **ID map:** `X116` → S29
- **ID map:** old `X115`, `X118`, `X120`, `X122` (finished specs, text above in this file) keep their old ids; they are not In-Scope or Out-of-Scope rows.

## 2026-12-15: merge-docs merged ../japanese-dictionary-updater-component/docs into docs/ with ../japanese-dictionary-services/docs, IDs renumbered (R27–R34, S29–S36, X111–X123, D127–D154, O20–O21, phases 15–16)

- **Kept IDs:** ../japanese-dictionary-services/docs kept its IDs; ../japanese-dictionary-updater-component/docs's IDs and phase numbers moved to the next free numbers above them, so the merged set has no clashing ID.
- **R27:** was R1 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R27.1:** was R1.1 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R27.2:** was R1.2 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R27.3:** was R1.3 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R27.4:** was R1.4 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R27.5:** was R1.5 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R27.6:** was R1.6 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R27.7:** was R1.7 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R27.8:** was R1.8 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R28:** was R2 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R28.1:** was R2.1 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R28.2:** was R2.2 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R28.3:** was R2.3 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R28.4:** was R2.4 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R29:** was R3 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R29.1:** was R3.1 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R29.2:** was R3.2 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R29.3:** was R3.3 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R30.2:** was R4.2 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R31.1:** was R12.1 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R31.6:** was R12.6 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R31.7:** was R12.7 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R32.2:** was R13.2 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R32.3:** was R13.3 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R33.6:** was R14.6 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R33.8:** was R14.8 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R34.1:** was R15.1 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R34.2:** was R15.2 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R34.3:** was R15.3 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R34.4:** was R15.4 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R34.5:** was R15.5 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **R34.6:** was R15.6 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **S29:** was S1 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **S30:** was S8 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **S31:** was S10 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **S32:** was S12 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **S33:** was S25 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **S34:** was S26 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **S35:** was S27 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **S36:** was S28 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **X111:** was X1 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **X112:** was X2 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **X113:** was X3 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **X114:** was X4 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **X115:** was X5 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **X116:** was X6 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **X117:** was X7 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **X118:** was X8 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **X119:** was X9 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **X120:** was X10 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **X121:** was X11 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **X122:** was X12 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **X123:** was X13 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D127:** was D1 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D128:** was D2 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D129:** was D3 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D130:** was D4 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D131:** was D5 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D132:** was D6 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D133:** was D7 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D134:** was D8 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D135:** was D9 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D136:** was D10 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D137:** was D11 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D138:** was D12 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D139:** was D14 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D140:** was D57 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D141:** was D61 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D142:** was D65 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D143:** was D69 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D144:** was D70 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D145:** was D73 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D146:** was D74 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D147:** was D75 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D148:** was D76 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D149:** was D77 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D150:** was D90 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D151:** was D91 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D152:** was D95 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D153:** was D96 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **D154:** was D97 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **O20:** was O3 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **O21:** was O10 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **Phase 15:** was phase 01 in ../japanese-dictionary-updater-component/docs, moved to the next free number.
- **Phase 16:** was phase 03 in ../japanese-dictionary-updater-component/docs, moved to the next free number.

## 2026-12-15: merge-docs correction: cross-set references mapped back

- The updater's references to the services' IDs (written "its …" or "the service's …") were renumbered by the merge as if they were the updater's own IDs.
- On the user's decision they were mapped back to the services' original IDs in every file except the merge-map entry above.
- Reverse table: R30.2→R4.2, R31.1→R12.1, R31.6→R12.6, R31.7→R12.7, R32.2→R13.2, R32.3→R13.3, R33.6→R14.6, R33.8→R14.8, R34.1→R15.1, R34.2→R15.2, R34.3→R15.3, R34.4→R15.4, R34.5→R15.5, R34.6→R15.6, S30→S8, S31→S10, S32→S12, S33→S25, S34→S26, S35→S27, S36→S28, D139→D14, D140→D57, D141→D61, D142→D65, D143→D69, D144→D70, D145→D73, D146→D74, D147→D75, D148→D76, D149→D77, D150→D90, D151→D91, D152→D95, D153→D96, D154→D97, O20→O3, O21→O10, phase 16→phase 03.
- The merge-map entry above is left unchanged, so those 48 of its lines don't hold.

## 2026-12-15: Amended D108 (D108)

- **D108:** now: Front-end is a temporary React + TypeScript web app in a separate repo, `japanese-dictionary-webapp`, that uses the services API; a stopgap front-end to use all the features (was O18). The user chose it on 2026-12-15 while re-planning phase 17, which now carries the basic front-end (R20, R21, R24, R26); it is a stopgap front-end to use all the features. Rejected: Next.js static export on S3 + CloudFront.
- **D108 old text:** Front-end is Next.js + React + TypeScript as a static export on S3 + CloudFront; CloudFront rewrites `/word/*`, `/kanji/*`, `/name/*` and `/sentence/*` to client-rendered shells (X109 holds) (was O18)

## 2026-12-15: Amended X109, D108 (X109, D108)

- **X109:** now: Hosting the web app: deferred. Phase 17 runs the temporary web app locally only; deployment stays with phase 13, and no host (S3 + CloudFront or other) is settled. D108 now makes the front-end a temporary React + TypeScript app, so X109's S3 + CloudFront host no longer holds (user, 2026-12-15). The user chose a sibling folder in the monorepo over a separate repo. Rejected: Separate repo for the web app; keeping S3 + CloudFront as the chosen host.
- **X109 old text:** a static SPA on S3 + CloudFront is the chosen host.
- **D108:** now: Front-end is a temporary React + TypeScript web app in its own folder, `japanese-dictionary-webapp/`, in this monorepo next to the services and the updater, with its own CLAUDE.md and README (N5.4); it uses the services API; a stopgap front-end to use all the features (was O18). D108 now makes the front-end a temporary React + TypeScript app, so X109's S3 + CloudFront host no longer holds (user, 2026-12-15). The user chose a sibling folder in the monorepo over a separate repo. Rejected: Separate repo for the web app; keeping S3 + CloudFront as the chosen host.
- **D108 old text:** Front-end is a temporary React + TypeScript web app in a separate repo, `japanese-dictionary-webapp`, that uses the services API; a stopgap front-end to use all the features (was O18)

## 2026-12-15: Decisions for phase 17 (D155-D163)

- **D155:** Settled by the user while writing the phase 17 doc. Rejected: Stored table of picks (needs a write); seeded random.
- **D156:** Settled by the user while writing the phase 17 doc. Rejected: A JSON column; storing sentence furigana.
- **D157:** Settled by the user while writing the phase 17 doc. Rejected: A separate JLPT table.
- **D158:** Settled by the user while writing the phase 17 doc. Rejected: Install plugins at container start; different images for compose and tests.
- **D159:** Settled by the user while writing the phase 17 doc. Rejected: Include sentences in the default search.
- **D160:** Settled by the user while writing the phase 17 doc. Rejected: Numeric list ids; new list-entry records.
- **D161:** Settled by the user while writing the phase 17 doc. Rejected: Next.js; a Vite dev proxy.
- **D162:** Settled by the user while writing the phase 17 doc. Rejected: Playwright for everything; component tests only.
- **D163:** Settled by the user while writing the phase 17 doc. Rejected: A new test layer; verifying everything by hand.

## 2026-12-15: Why for D155-D163 (D155-D163)

- The entry above gave no reasons; these are the user's, from the phase 17 questions.
- **D155:** stateless and fits the read-only DB login (D23); a picks table would need a writer and a job.
- **D156:** a keyed table is queryable and matches D106's (writing, reading) key; sentence furigana follows from the R4.5 segments, so storing it would duplicate data.
- **D157:** R14.4 asks that vocab rows carry a level; one column is the smallest change.
- **D158:** one image keeps compose and Testcontainers alike; installing plugins at start slows every boot and IT.
- **D159:** keeps the default results (D112) free of sentence noise; sentences are a deliberate search.
- **D160:** readable, stable ids, and reusing existing shapes adds no new records.
- **D161:** the app is temporary, so the lightest SPA stack; services CORS already allows :5173.
- **D162:** most R20/R24/R26 criteria are request-and-render checks, cheap with a mocked API; one smoke test covers the PLAN's Done when.
- **D163:** existing retirement ITs already verify most of R27; only the untested rows need new ITs, the rest a Docker run (D100).

## 2026-12-15: Amended R14.7 (R14.7)

- **R14.7:** now: New spoke `furigana`: import JmdictFurigana (CC BY-SA, monthly release). Its entries have no `ent_seq`, so they are matched to vocab by writing + reading, for R9 (D106) | criterion: Every common vocab writing with kanji that JmdictFurigana lists has segments. On the full load (JMdict 219,524 entries; JmdictFurigana 2.3.1+2026-11-25), 472 of 26,494 common kanji writings (1.8%) are absent from JmdictFurigana itself, e.g. 御終い, 安母尼亜, 執拗い, 彼処/アソコ: an upstream gap, not a matching bug. User decision 2026-12-15.
- **R14.7 old text:** New spoke `furigana`: import JmdictFurigana (CC BY-SA, monthly release). Its entries have no `ent_seq`, so they are matched to vocab by writing + reading, for R9 (D106) | criterion: Every common vocab writing that contains kanji has segments

## 2026-12-15: Amended R4.3 (R4.3)

- **R4.3:** now: `GET /api/v1/sentences?q=` searches the Japanese or English text in ES, paged, with no retired sentences, on the kuromoji and English-stemmed multi-fields (D158)
- **R4.3 old text:** `GET /api/v1/sentences?q=` searches the Japanese or English text in ES, paged, with no retired sentences. Until X2 it uses the default analyzers (D98)
- **Why:** D158 ends D98's "default analyzers until X2" clause now that R14.2 has landed; the search queries `japanese.tokenized` and `english.tokenized`.

## 2026-12-15: Phase 17 Sentences, lists, furigana, JLPT and basic web app archived (R4.1–R4.5, R8.1–R8.4, R9.1–R9.2, R10.1, R1.4, R14.2–R14.4, R14.7, R14.9, R20.1–R20.7, R21.1–R21.3, R24.1–R24.2, R26.1–R26.4, R27.1–R27.8, R28.1–R28.4, R29.1–R29.3)

- **R-ids closed:** R4.1–R4.5, R8.1–R8.4, R9.1–R9.2, R10.1, R1.4, R14.2–R14.4, R14.7, R14.9, R20.1–R20.7, R21.1–R21.3, R24.1–R24.2, R26.1–R26.4, R27.1–R27.8, R28.1–R28.4, R29.1–R29.3
- **Decisions:** D3, D9, D10, D11, D14, D23, D25, D28, D59, D76, D77, D93, D94, D96, D97, D98, D99, D100, D106, D108, D111, D112, D114, D115, D116, D117, D118, D124, D125, D126, D131, D133, D138, D155, D156, D157, D158, D159, D160, D161, D162, D163
- **Notable choices:** Kana-variant matching lives in the analyzer: an ICU Katakana-Hiragana kana_fold filter in ja_tokenized plus a readings.kana keyword subfield (user, 2026-12-15; needs a D-id); The English exact tier matches a normalized glosses.exact keyword that drops a trailing parenthetical and a leading 'to ', so cat ranks 猫 and eat ranks 食べる first (user, 2026-12-15; needs a D-id); Furigana readings are shown by default on word and sentence pages; the toggle hides them; rt/rp are aria-hidden so accessible names stay plain (user, 2026-12-15; needs a D-id); The Playwright smoke test (npm run test:smoke) runs unmocked against the services over a full-load stack and checks only that a word of the day shows (user, 2026-12-15; needs a D-id); Subject, dialect and JLPT lists read from Postgres through VocabularyApi, because the ES vocab doc carries no field, dial or jlpt codes; The seed gained 今日 (1579110) and 最近 (1293780) for the R9.1 and R9.2 checks; it now has 15 words, 12 of them common; jmdict runs first in POST /admin/updates (@Order), and the furigana spoke removes pairs dropped upstream through RetirementGuard; OpenJLPT is pinned to commit 0d1d341, since no release has jmdict_id (needs a D-id); the drawing pad is pointer-only and the radical picker is the keyboard path (N4.1; needs a D-id)
- **Branch:** phase/17-sentences-lists-furigana-web-app

## 2026-12-15: Amended D36, D111, D115, D156, D157, D158, D162 (D36, D111, D115, D156, D157, D158, D162)

- **D36:** now: Vocab search is one ES query with named exact / prefix / partial clauses; the English exact clause matches a normalized `glosses.exact` keyword that drops one trailing parenthetical and a leading 'to ', so `cat` ranks 猫 first and `eat` ranks 食べる first. Record the phase 17 build decisions (user calls, 2026-12-15) that the phase 17 archive marks as needing a D-id.
- **D36 old text:** Vocab search is one ES query with named exact / prefix / partial clauses
- **D111:** now: Word-level JLPT comes from OpenJLPT (CC BY-SA 4.0, Waller-derived), pinned to commit `0d1d341` because no tagged release has `jmdict_id`, and joined on its `jmdict_id` (was O3). Record the phase 17 build decisions (user calls, 2026-12-15) that the phase 17 archive marks as needing a D-id.
- **D111 old text:** Word-level JLPT comes from OpenJLPT (CC BY-SA 4.0, Waller-derived), pinned to a release and joined on its `jmdict_id` (was O3)
- **D115:** now: The drawing pad and the radical picker open from buttons beside the search box and insert the chosen kanji into it; search still runs on Enter; the drawing pad is pointer-only and the radical picker is the keyboard path (N4.1). Record the phase 17 build decisions (user calls, 2026-12-15) that the phase 17 archive marks as needing a D-id.
- **D115 old text:** The drawing pad and the radical picker open from buttons beside the search box and insert the chosen kanji into it; search still runs on Enter
- **D156:** now: Furigana is stored in a table keyed by (writing, reading) with ordered segment rows and served as `[{text, reading|null}]`; sentence furigana (R9.2) is computed from the R4.5 segments by lookup, not stored; JmdictFurigana is pinned to a release, like D111; the web app shows furigana by default on word and sentence pages, a toggle hides it, and `rt`/`rp` are `aria-hidden` so accessible names stay plain (extends D106). Record the phase 17 build decisions (user calls, 2026-12-15) that the phase 17 archive marks as needing a D-id.
- **D156 old text:** Furigana is stored in a table keyed by (writing, reading) with ordered segment rows and served as `[{text, reading|null}]`; sentence furigana (R9.2) is computed from the R4.5 segments by lookup, not stored; JmdictFurigana is pinned to a release, like D111 (extends D106)
- **D157:** now: Word-level JLPT is a `jlpt` column on vocab (one new Flyway migration) filled by the `jlpt` spoke, with OpenJLPT pinned to commit `0d1d341` (extends D111). Record the phase 17 build decisions (user calls, 2026-12-15) that the phase 17 archive marks as needing a D-id.
- **D157 old text:** Word-level JLPT is a `jlpt` column on vocab (one new Flyway migration) filled by the `jlpt` spoke, with the OpenJLPT release pinned (extends D111)
- **D158:** now: ES analyzers (R14.2): a custom Elasticsearch image, a Dockerfile adding `analysis-kuromoji` and `analysis-icu` to 9.4.8, shared by the compose stack and Testcontainers; D98's "default analyzers until X2" clause ends when R14.2 lands; kana-variant matching lives in the analyzer: an ICU Katakana-Hiragana `kana_fold` filter in `ja_tokenized` plus a `readings.kana` keyword subfield (extends D14, D117). Record the phase 17 build decisions (user calls, 2026-12-15) that the phase 17 archive marks as needing a D-id.
- **D158 old text:** ES analyzers (R14.2): a custom Elasticsearch image, a Dockerfile adding `analysis-kuromoji` and `analysis-icu` to 9.4.8, shared by the compose stack and Testcontainers; D98's "default analyzers until X2" clause ends when R14.2 lands (extends D14, D117)
- **D162:** now: Web app tests: component tests with Vitest + React Testing Library + MSW, axe for N4.1, plus one Playwright smoke test (`npm run test:smoke`) that runs unmocked against the services over a full-load stack and checks only that a word of the day shows; N4.2 and N4.3 are manual checks. Record the phase 17 build decisions (user calls, 2026-12-15) that the phase 17 archive marks as needing a D-id.
- **D162 old text:** Web app tests: component tests with Vitest + React Testing Library + MSW, axe for N4.1, plus one Playwright smoke test against the compose stack (search `taberu`, open 食べる, see sentences and furigana); N4.2 and N4.3 are manual checks

## 2026-12-16: Prototype visual-identity settled D164 (D164)

- **D164:** The user picked the Focus variant, with the Ink variant's hanko seal and serif font, as the web app's visual identity after two rounds of UI prototypes on live data. It keeps the search page empty and calm until a query, then shows dictionary-dense results, which matches how the dictionary is used. Rejected: Liquid glass and Maximalist (dropped in round 1); Jisho-style and Minimalist on their own, Ink (Minimalist with crimson details) and Ledger (Jisho density with minimal chrome) in round 2. Round 1 also found a bug to avoid: the Enter that confirms a Japanese IME composition must not fire the search. Prototype: `japanese-dictionary-webapp/prototypes/visual-identity/` (gitignored; variant `focus`).

## 2026-12-16: Phase 10 scope: sentence breakdown, premade list pages, visual identity rows (R35, R36, R37, N4.6, R17.5, R19.3, S2, S37, D165–D169)

- **R35, R36, R37, N4.6:** added for phase 10. The user wants phase 10 to deliver sentence parsing and a fully working front-end defined by the visual identity (D164); premade lists existed in the API with no page.
- **D165:** Sentence breakdown is In-Scope in phase 10. Why: the user wants jisho.org-style sentence parsing in phase 10, with virtually unlimited length like jisho.org. Rejected: a separate breakdown page, both; caps of 200, 500 or 1,000 characters.
- **D166:** Premade lists get a catalogue page, paged list pages and "Copy to my lists". Why: premade lists can then become device lists and go to Anki. Rejected: browse only; leave as Stretch.
- **D167:** Theme: system-following dark mode, Crimson and Burgundy presets, one token file. Why: the user picked only crimson and burgundy and wants the values editable after implementation (modularity, editability in the designs); contrast checks showed crimson, tag and Plum fail 4.5:1 on dark paper and Vermilion and the quiet grey on light paper. Rejected: always start light; not remembering choices; large-text exemption.
- **D168:** Device lists hold 50,000 entries; import accepts 50 MB or 50,000 rows. Why: the user wants no cap a normal list would reach. Rejected: refusing to copy lists over 5,000, splitting them, copying the first 5,000; keeping import at 5,000.
- **D169:** Merge mode: push + PR. Why: the user picked it when asked for the project's merge mode. Rejected: by hand; push + watch CI + merge.
- **S2:** retired; parsing moved to R35, converter to S37 (new).
- **S2 old text:** Normalization and parsing endpoints, and a converter page (`normalization`, `parsing`, front-end): public HTTP endpoints for the APIs in R5 and R6, and a front-end page that converts era years, kanji numerals and romaji with them. _Why stretch:_ `search` only needs the Java APIs and already applies the conversions.
- **R17.5 old text:** "At most 100 lists of 5,000 entries each" / "Adding the 5,001st entry shows a message, and the list is unchanged"
- **R19.3 old text:** "Files over 5 MB or 5,000 rows, or of the wrong format, are rejected before any lookups" / "A 6 MB file shows a reason and makes no API calls"

## 2026-12-16: Amended R17.3, R18.1, R18.2, R19.1, D94, D11, N4.4 (R17.3, R18.1, R18.2, R19.1, D94, D11, N4.4)

- **R17.3:** now: Lists are kept only on the device. The services receive a list's entry ids and field choices only to build or read an export file, and store none of them (D171) | criterion: Only export and import requests carry list contents, and the services keep no copy of them. The user wants Anki file generation handled by the lists module in the services, with CSV and TSV server-side too, building and reading files without storing anything. Rejected: Building .apkg in the browser with sql.js and fflate or jszip; genanki-js; building on the server but reading .apkg in the browser; hand-rolled or papaparse CSV in the browser.
- **R17.3 old text:** Lists never leave the device, except as the learner's own export or backup file | criterion: No network request carries list contents. Lookups send only dictionary ids
- **R18.1:** now: Export a list as an Anki deck (`.apkg`), built by the services' `lists` module from the list's ids and chosen fields, storing nothing (D171). For each entry type, the learner picks which fields go on the front and the back. The choice is remembered on the device. The user wants Anki file generation handled by the lists module in the services, with CSV and TSV server-side too, building and reading files without storing anything. Rejected: Building .apkg in the browser with sql.js and fflate or jszip; genanki-js; building on the server but reading .apkg in the browser; hand-rolled or papaparse CSV in the browser.
- **R18.1 old text:** Export a list as an Anki deck (`.apkg`), built in the browser. For each entry type, the learner picks which fields go on the front and the back. The choice is remembered on the device
- **R18.2:** now: Export a list as CSV or TSV (UTF-8 with a BOM, header row), built by the services' `lists` module the same way, with the same field picker (D171). The user wants Anki file generation handled by the lists module in the services, with CSV and TSV server-side too, building and reading files without storing anything. Rejected: Building .apkg in the browser with sql.js and fflate or jszip; genanki-js; building on the server but reading .apkg in the browser; hand-rolled or papaparse CSV in the browser.
- **R18.2 old text:** Export a list as CSV or TSV (UTF-8, header row), with the same field picker
- **R19.1:** now: Import CSV, TSV or an Anki deck into a new list: the services' `lists` module reads the file and returns its rows, storing nothing, and the rows are matched to dictionary entries through the dictionary API (D171, D176). The user wants Anki file generation handled by the lists module in the services, with CSV and TSV server-side too, building and reading files without storing anything. Rejected: Building .apkg in the browser with sql.js and fflate or jszip; genanki-js; building on the server but reading .apkg in the browser; hand-rolled or papaparse CSV in the browser.
- **R19.1 old text:** Import CSV, TSV or an Anki deck into a new list, in the browser, matching rows to dictionary entries through the dictionary API
- **D94:** now: User lists and search history live in the front-end, on the device; Anki, CSV and TSV files are built and read by stateless `lists` endpoints from the ids the device sends (D171). The user service (accounts, sync) is Stretch. The user wants Anki file generation handled by the lists module in the services, with CSV and TSV server-side too, building and reading files without storing anything. Rejected: Building .apkg in the browser with sql.js and fflate or jszip; genanki-js; building on the server but reading .apkg in the browser; hand-rolled or papaparse CSV in the browser.
- **D94 old text:** User lists, search history and Anki/CSV/TSV import and export live in the front-end, on the device. The user service (accounts, sync) is Stretch
- **D11:** now: `lists` serves premade read-only lists, and stateless export and import file conversion that stores nothing (D171). The user wants Anki file generation handled by the lists module in the services, with CSV and TSV server-side too, building and reading files without storing anything. Rejected: Building .apkg in the browser with sql.js and fflate or jszip; genanki-js; building on the server but reading .apkg in the browser; hand-rolled or papaparse CSV in the browser.
- **D11 old text:** `lists` serves premade read-only lists only
- **N4.4:** now: Exporting is quick (was N3.3) | criterion: A 1,000-entry list exports in < 10 s, from the click to the downloaded file. The user wants Anki file generation handled by the lists module in the services, with CSV and TSV server-side too, building and reading files without storing anything. Rejected: Building .apkg in the browser with sql.js and fflate or jszip; genanki-js; building on the server but reading .apkg in the browser; hand-rolled or papaparse CSV in the browser.
- **N4.4 old text:** Exporting is quick (was N3.3) | criterion: A 1,000-entry list exports in < 10 s in the browser

## 2026-12-16: Decisions for phase 10 (D170, D171, D172, D173, D174, D175, D176, D177, D178, D179)

- **D170:** Phase 10's test seams as proposed. The user accepted them: they catch page behaviour, storage, the endpoint contracts and one real path; real Anki parsing stays manual. Rejected: no smoke change; an automated sql.js check of the .apkg.
- **D171:** Export and import files are built and read by the services' lists module, statelessly. The user wants Anki generation in the lists module, and CSV and TSV server-side too. Rejected: sql.js + fflate or jszip in the browser; genanki-js; server build with browser read; hand-rolled or papaparse CSV in the browser.
- **D172:** /parse lives in the parsing module, with dedupe and batch linking. The user said the parsing module already exists and should own it, and chose dedupe + batch. Rejected: the sentences module; a new parse module; one lookup per word as in R4.5.
- **D173:** Layout route plus the query in the URL. Recommended so R37.2's single input never remounts and reload, back and shared links work. Rejected: layout route with the query in memory.
- **D174:** Breakdown row below the query, /parse after search reports Japanese. The user wants the parsed sentence shown below the query; sequencing avoids wasted calls on single words. Rejected: calling /parse in parallel for any non-ASCII input.
- **D175:** History in localStorage, newest 50. Recommended: small, simple, on the device (D94). Rejected: IndexedDB with 500 entries.
- **D176:** Import matching by ids first, then the first column. Recommended: this app's own files round-trip exactly and other files still match. Rejected: a column-mapping step.
- **D177:** Batch id-read endpoints. The user chose batch endpoints for now. Rejected: per-entry detail calls, 4 at a time.
- **D178:** Restore offers Replace all or Merge after a confirm. The user asked for replace or merge after confirm. Rejected: replace only; merge only.
- **D179:** idb for IndexedDB; tokens.css with an inline pre-paint script. Recommended: tiny wrapper, the list model stays ours; one editable token file (D167). Rejected: Dexie; hand-rolled IndexedDB; a TypeScript tokens object injected at runtime.

## 2026-12-16: Amended R37.1 (R37.1)

- **R37.1:** now: The home page shows the seal, one large centred search, the word of the day below it and an About link, and nothing else | criterion: At 1280 px the home page shows the seal, the search, the word of the day and an About link, and nothing else. The phase 10 review found R37.1 conflicts with task 05 and the phase doc, which ask for an About link on home; the user chose to keep the link, which also keeps R25.1's About page easy to reach.
- **R37.1 old text:** The home page shows only the seal, one large centred search and the word of the day below it | criterion: At 1280 px the home page shows nothing else

## 2026-12-16: Phase 10 Front-end: history, about, lists, import, export archived (R22.1, R25.1, R17.1–R17.6, R18.1–R18.2, R19.1–R19.3, R23.2–R23.3, R35.1–R35.2, R36.1–R36.3, R37.1–R37.8)

- **R-ids closed:** R22.1, R25.1, R17.1–R17.6, R18.1–R18.2, R19.1–R19.3, R23.2–R23.3, R35.1–R35.2, R36.1–R36.3, R37.1–R37.8
- **Decisions:** D11, D28, D76, D94, D112, D116, D118, D156, D160, D161, D162, D164, D165, D166, D167, D168, D170, D171, D172, D173, D174, D175, D176, D177, D178, D179
- **Notable choices:** Homograph linking (user decision, to record as a D-id): a parsed word links to the vocab entry whose reading matches, then a common one, then the lowest ent_seq; exact candidates capped at 50 per form; Search URL: page is 0-based and omitted at 0; #tag choices ride in tags= so they survive a reload; Premade pages live at /premade and /premade/:slug, grouped client-side by slug family; the catalogue is linked from the Lists page, not the top bar; Breakdown row: a parse slower than 3 s is aborted and the row hidden (user kept it); Seal accessible name is 'Dictionary home'; home Search button and options hidden; R37.1 amended to allow the home About link; About: contact is https://budhilthijm.com; licence links go to the licence texts (EDRDG CC BY-SA 4.0, KanjiCanvas MIT with KanjiVG-derived patterns); Backup Merge gives a clashing list id a fresh id and refuses a merge past 100 lists; backup and restore keep each list's import report; Export files start with type and id columns so they round-trip into import; furigana written as 食[た]べる; unknown ids keep an empty row; types with no front field (or all Off) are left out of the request; Import: a file with no matching row makes no list; the new list is named after the file; the report is saved on the list record until dismissed; .apkg read from collection.anki21b (zstd-jni 1.5.7-6), anki21 or anki2; Seed gained 学生 (1206900); ListsImportUploadLimitIT uses RANDOM_PORT because MockMvc does not enforce multipart limits; Open issue (later phase): KanjiPage.css stroke animation moves stroke-dashoffset, not only transform/opacity (R37.8); predates phase 10; Open issue (later phase): the N4.6 px/rem lint checks only .css, skips whole @media lines, exempts 1px everywhere and never checks em/vw/vh/%; DrawingPad.tsx has an inline 1px border; Open issue (later phase): src/lists/entries.ts still switches on bare type strings in several places (one per-type table would hold route, fetch and key); VocabRow and NameRow in ResultRows.tsx repeat markup; Open issue (later phase): DrawingPad.test.tsx uses a fixed 150 ms sleep to show no search ran; could still flake; Open issue (later phase): zstd-jni 1.5.7-6 release date not checked against the two-week rule on Maven Central
- **Branch:** phase/10-front-end-history-about-lists-import-export

## 2026-12-16: Phase 18 front-end refinement scoped (R37.1, R37.8, R38–R42, S1, S38, X124, X125, D180–D188)

- **D180:** Tool popovers anchored below the search input, overlaying the page, one at a time, closed by an outside click, Esc or the icon. The search options `<details>` and the inline drawing pad pushed into the page and overlapped its text; the user wants jisho's behaviour. Rejected: a centred modal with a backdrop.
- **D181:** Type selector and language toggle move into an options popover. Keeps the input row to one line of icons. Rejected: an inline row under the top bar; dropping them for `#tags` only.
- **D182:** Colours and surfaces follow the focus prototype; paper back to `#fffafa`, reverting commit b1de0f6's neutral `#fafafa`. The user liked the prototype's colours; buttons were browser defaults and `--tag` was unused. Popovers get the prototype's shadow as the one exception to "no shadows" (VISUAL-IDENTITY to be updated in phase 18). Rejected: keeping the neutral paper.
- **D183:** Radical picker: matches 100 at a time with More (the client sent no `size`, so only the first 20 ever showed), grouped by stroke-count headings that filter through R2.3's `strokes=`, and grey-out through `/radicals?selected=`, as jisho does. Rejected: loading every page up front (口 matches over a thousand kanji); a stroke-count number field; leaving grey-out in Stretch.
- **D184:** Tool icons on home too, so a learner can draw or pick radicals before the first search. Rejected: tools in the top bar only.
- **D185:** A picked kanji is appended and the popover stays open, so a word can be built kanji by kanji. Rejected: closing after each pick.
- **D186:** Stroke-order drawing may move `stroke-dashoffset`; drawing a stroke needs it and R21.2 asks for it. Rejected: fading strokes in with opacity only.
- **D187:** Phosphor (MIT) icons inline. The user first asked for SF Symbols, but Apple's licence limits them to Apple-platform apps and mockups. Rejected: SF Symbols, Lucide, Heroicons.
- **D188:** Phase 10's open issues land in phase 18 as R42, so the front-end is clean before containerizing (phase 06). Rejected: moving them to Stretch.
- **S1:** Retired, moved to In-Scope as R40 (D183).
- **S1 old text:** **S1: Radical picker grey-out** (`kanji`): `GET /api/v1/radicals?selected=…` marks radicals that can't combine with the selection. _Why stretch:_ the picker works without it.
- **R37.1 old text:** | R37.1 | The home page shows the seal, one large centred search, the word of the day below it and an About link, and nothing else | At 1280 px the home page shows the seal, the search, the word of the day and an About link, and nothing else | `✅` |
- **R37.8 old text:** | R37.8 | Motion moves only `transform` and `opacity` and is off under `prefers-reduced-motion`; an Enter that confirms an IME composition never searches | With reduced motion on, no animation runs. Enter during IME composition makes no request | `✅` |

## 2026-12-16: Decisions for phase 18 (D189, D190, D191, D192, D193)

- **D189:** Phase 18 seams: component tests, backend controller test and module IT, and the lint test; no Playwright. The user checks the UI by hand as it changes and will ask for behaviour changes then. Rejected: a Playwright layout spec in `e2e/` for R38.1 at 1280 and 360 px.
- **D190:** One React `ToolPopover` with an outside-pointerdown listener that ignores the search form. Testable in jsdom, and typing in the input keeps the popover open. Rejected: the native HTML `popover` attribute (light dismiss closes it on an input click, positioning still needs JS, jsdom lacks it).
- **D191:** An `available` boolean beside the unchanged `kanjiCount`. Enough to grey out radicals with one cheap query. Rejected: per-radical combined match counts (heavier query, not needed to grey out).
- **D192:** Phosphor Light `PencilSimple`, `SquaresFour`, `SlidersHorizontal`. Light suits the serif type. Rejected: Thin (faint in the quiet colour at 18 px, contrast risk for N4.1), Regular (heavier than the type).
- **D193:** A base button reset plus `.btn`, `.btn-text` and `.btn-icon` classes. Least churn; R41.1's test checks every button has one of the classes. Rejected: a `<Button variant>` component with a lint rule banning raw `<button>`.

## 2026-12-16: Amended D182, R41.2 (D182, R41.2)

- **D182:** now: Colours, buttons, tags and popover surfaces follow the focus prototype: paper `#fffcfb` (the prototype's `#fffafa` read too pink on screen; replaces the neutral `#fafafa`), `--tag` on tags and POS, crimson kanji, and a shadow on tool popovers as the one exception to "no shadows". The user found #fffafa too pink on screen when checking phase 18 on 2026-12-16. Rejected: keeping #fffafa.
- **D182 old text:** Colours, buttons, tags and popover surfaces follow the focus prototype: paper back to `#fffafa` (reverts the neutral `#fafafa`), `--tag` on tags and POS, crimson kanji, and a shadow on tool popovers as the one exception to "no shadows"
- **R41.2:** now: Colour tokens equal the focus prototype's, with paper `#fffcfb` (D182). The user found #fffafa too pink on screen when checking phase 18 on 2026-12-16. Rejected: keeping #fffafa.
- **R41.2 old text:** Colour tokens equal the focus prototype's, with paper `#fffafa` (D182)

## 2026-12-16: Amended R41.3 (R41.3)

- **R41.3:** now: Tags (the common tag) and part-of-speech labels use `--tag`, as in the prototype (D182). The user deferred JLPT to Stretch on 2026-12-16, because the API has no JLPT field to show. Rejected: keeping a JLPT tag in scope.
- **R41.3 old text:** Tags (common, JLPT) and part-of-speech labels use `--tag`, as in the prototype (D182)
- **S39:** New Stretch item, JLPT tag on results (front-end), carrying the JLPT tag dropped from R41.3. Why stretch: the vocab API carries no JLPT field to show.

## 2026-12-16: Phase 18 additions after the preview: top bar, type filter chips, picker spacing (R37.3, R38.7, R43, R44, D194, D195, D196, D197, D198, D199, D200)

- **R37.3:** reworded to point at the R43 layout and set to `🟡` because it isn't built yet. The user checked the phase 18 preview and wanted the search centred with the links and toggles beside it.
- **R37.3 old text:** Every page but home has the top bar: the seal (goes home), the compact search, and History, Lists, About, Dark and Palette links
- **R37.3 old acceptance:** Each link opens its page or toggle. The seal opens the home page
- **R43:** New capability, Top bar and navigation (R43.1-R43.4). The preview's top bar had no centred search and no small-screen navigation.
- **R44:** New capability, Results type filter (R44.1-R44.2). The preview showed no way to see kanji or names on their own from the results, and the kanji column sat below the vocabulary on small screens.
- **R38.7:** New row under R38: spaced candidate and match buttons, and a wrapping candidate grid in the drawing pad. The preview showed kanji buttons touching.
- **D194:** The top bar on inner pages is seal | centred search | links and toggles. Why: links stay one click away on desktop; the menu is for small screens. Rejected: search centred with every link behind a menu icon at all widths.
- **D195:** Dark and Palette are Phosphor icon toggle buttons with `aria-pressed`. Why: they match the tool icons and fit the bar on every width. Rejected: labelled switches (too wide), a settings popover (one click more).
- **D196:** The top bar's links and toggles collapse into the menu below 960 px, not 760 px. Why: the seal, a 560 px search and five links don't fit between 760 and 960 px. Page layout still switches at 760 px. Rejected: collapsing at 760 px.
- **D197:** On mobile browsers, navigation is a menu icon with a collapsible panel. Why: search stays the main element in one row. This is the mobile web only, not a native mobile front end. Rejected: an icon row under the search, a bottom tab bar.
- **D198:** The menu panel behaves like a tool popover (one open at a time, Esc and outside click close, focus returns). Why: one interaction model for every overlay. Rejected: a panel that stays open until toggled.
- **D199:** The results filter chips are the type selector's state: they set `types=` and rerun the search. Why: shareable URLs and correct paging. Rejected: a client-side filter of loaded groups (Names and Sentences would never appear, and paging breaks); one merged vocabulary-and-kanji list; treating it as a missing-kanji bug.
- **D200:** The four changes and the drawing-pad and picker spacing land in phase 18 as new tasks, not as a new phase. Why: the user's choice; the phase is the front-end's finishing pass before it is containerized (06). Rejected: a new phase.

## 2026-12-16: Decisions for phase 18 tasks (D201, D202, D203)

- **D201:** Filter chips are multi-select toggles; an active chip clicked turns off; none on means vocabulary + kanji. Why: same model as the type selector they share state with. Rejected: single-select.
- **D202:** The chips show on a search with no results, above the empty-state message. Why: widening to Names or Sentences is most useful when nothing matched. Rejected: hiding them.
- **D203:** The mobile kanji strip is one row of kanji characters, each a link, scrolling sideways inside the strip. Why: compact; the meanings are on the kanji page. Rejected: wrapping rows, and wrapping with meanings.

## 2026-12-16: Amended R37.7, R43.2, R25.1 (R37.7, R43.2, R25.1)

- **R37.7:** now: The palette offers six combinations, each an accent and tag pair: Crimson (the default, current values) plus five from Sanzo Wada's A Dictionary of Color Combinations: Diamine Green #1a7444 / Deep Lyons Blue #1c4286; Rosolanc Purple #b73f74 / Helvetia Blue #005b8d; Antwarp Blue #007190 / Red Violet #59256a; Ochre Red #ab544d / Deep Lyons Blue #1c4286; Carmine Red #a62c37 / Violet #4f4086. Burgundy is retired. The choice is kept on the device (D167, D205, D208) | criterion: Picking Antwarp Blue / Red Violet recolours the seal, links and kanji to #007190 and tags to #59256a, and survives a reload. Every combination's accent and tag meet 4.5:1 on paper in both themes. The About page credits the Wada colour data (mattdesl/dictionary-of-colour-combinations, MIT) and Sanzo Wada's book. The user picked five Wada accent/tag pairs from the sample page to replace Burgundy and wants the palette as a menu (D205, D208); the Wada data needs its credit. Rejected: Cycling the palette on each press; full schemes that tint the paper; keeping Burgundy.
- **R37.7 old text:** Palette presets Crimson and Burgundy; the choice is kept on the device (D167) | criterion: Picking Burgundy recolours the seal, links and tags, and survives a reload
- **R43.2:** now: Dark stays a Phosphor icon toggle button with aria-pressed and an accessible name from strings.ts. Palette is a Phosphor icon button with aria-expanded that opens the palette menu, a tool popover (R38.2 rules: one open at a time, Esc, outside click) listing the six combinations (R37.7) as swatches, the current one marked aria-pressed; the choice is kept on the device (R37.6, R37.7) (D195, D205) | criterion: Pressing Dark flips its aria-pressed and the theme, and the choice survives a reload. Pressing Palette opens the palette menu with six swatches and aria-expanded true; picking one recolours the seal and links, marks it aria-pressed, and closes with Esc or an outside click. The user picked five Wada accent/tag pairs from the sample page to replace Burgundy and wants the palette as a menu (D205, D208); the Wada data needs its credit. Rejected: Cycling the palette on each press; full schemes that tint the paper; keeping Burgundy.
- **R43.2 old text:** Dark and Palette are Phosphor icon toggle buttons, each with `aria-pressed` and an accessible name from `strings.ts`: Dark switches light and dark, Palette switches Crimson and Burgundy; the choice is kept on the device (R37.6, R37.7) (D195) | criterion: Pressing Dark flips its `aria-pressed` and the theme, and the choice survives a reload; pressing Palette recolours the seal and links to Burgundy
- **R25.1:** now: An about page credits every data source with its licence, plus contact information; the Wada colour data (D205) is credited next to Phosphor | criterion: It lists EDRDG (JMdict, JMnedict, KanjiDic2, RADKFILE), KanjiVG, Tatoeba, JmdictFurigana, OpenJLPT and KanjiCanvas, with licence links, and credits the Wada colour data (mattdesl/dictionary-of-colour-combinations, MIT) and Sanzo Wada's book. The user picked five Wada accent/tag pairs from the sample page to replace Burgundy and wants the palette as a menu (D205, D208); the Wada data needs its credit. Rejected: Cycling the palette on each press; full schemes that tint the paper; keeping Burgundy.
- **R25.1 old text:** An about page credits every data source with its licence, plus contact information | criterion: It lists EDRDG (JMdict, JMnedict, KanjiDic2, RADKFILE), KanjiVG, Tatoeba, JmdictFurigana, OpenJLPT and KanjiCanvas, with licence links

## 2026-12-16: Phase 18 round 2: R39.4, R43.5, R44.3, R45 added; R37.7, R43.2, R25.1 amended (D204-D209)

- **R39.4, R43.5, R44.3, R45.1, R45.2:** new rows from the user's second review of the preview and sample page (proto-18). R43, R44 and R25 roll up to `🟡`; R37.7 reset to `⬜`, R43.2 and R25.1 to `🟡` because their new wording is unbuilt.
- **D204:** Nav links are `.btn-text` in ink with accent fading in on hover, and the current page in accent (sample option A). Why: quietest; matches the toolbar. Rejected: a 2 px lift (B); a tinted pill (C); underlines.
- **D205:** The palette is a menu of six Wada accent and tag pairs opened from the Palette icon. Why: the user's pick from the sample; the paper stays neutral, so contrast holds. Rejected: cycling on each press; full schemes that tint the paper; keeping Burgundy.
- **D206:** The radical picker is a wider popover (about 670 px) with matches above and one radical row per stroke count. Why: no hunting for matches; each stroke count gets its own row, which the user liked. Rejected: same-width split panes; a full content-width popover (the user asked for two-thirds of it).
- **D207:** History and lists rows are a simpler form of the search rows. Why: matches the results page; no page uses cards. Rejected: cards.
- **D208:** Each palette pair gets a lighter dark-theme accent and tag that reach 4.5:1 on the dark paper (`#1b1617`), derived per pair in the token file. Why: no Wada accent reaches 4.5:1 on dark paper unchanged (N4.1). Rejected: using the light values in dark.
- **D209:** This second round of feedback lands in phase 18 as new tasks. Why: same front-end files, like D200. Rejected: a new phase.
- **D167 note:** its presets (Crimson, Burgundy) are superseded by R37.7 and D205; Burgundy is retired.

## 2026-12-16: Amended D208, R37.7, N4.1 (D208, R37.7, N4.1)

- **D208:** now: The palette colours are the same in both themes; there are no lighter dark-theme variants. Only in dark mode, tags render their text in --ink with the palette's tag colour as the border, so small text stays readable. Accent links in dark mode get a recorded N4.1 exception: 3:1, not 4.5:1. The user prefers how the picked colours look on dark, and wants tags kept readable. Rejected: Per-pair lighter dark variants; keeping everything as picked with tags at 1.6-2.6:1 (unreadable); checking contrast in light mode only.
- **D208 old text:** Each palette pair gets a lighter dark-theme accent and tag that reach 4.5:1 on the dark paper (`#1b1617`), derived per pair in the token file
- **R37.7:** now: The palette offers six combinations, each an accent and tag pair, the same in both themes: Crimson (the default, current values) plus five from Sanzo Wada's A Dictionary of Color Combinations: Diamine Green #1a7444 / Deep Lyons Blue #1c4286; Rosolanc Purple #b73f74 / Helvetia Blue #005b8d; Antwarp Blue #007190 / Red Violet #59256a; Ochre Red #ab544d / Deep Lyons Blue #1c4286; Carmine Red #a62c37 / Violet #4f4086. Burgundy is retired. In dark mode tags show their text in --ink with the tag colour as the border. The choice is kept on the device (D167, D205, D208) | criterion: Picking Antwarp Blue / Red Violet recolours the seal, links and kanji to #007190 and tags to #59256a, and survives a reload. Every combination's accent and tag meet 4.5:1 on the light paper; in dark mode the tag text is --ink (at least 4.5:1) and the accent is at least 3:1. The About page credits the Wada colour data (mattdesl/dictionary-of-colour-combinations, MIT) and Sanzo Wada's book. The user prefers how the picked colours look on dark, and wants tags kept readable. Rejected: Per-pair lighter dark variants; keeping everything as picked with tags at 1.6-2.6:1 (unreadable); checking contrast in light mode only.
- **R37.7 old text:** The palette offers six combinations, each an accent and tag pair: Crimson (the default, current values) plus five from Sanzo Wada's A Dictionary of Color Combinations: Diamine Green #1a7444 / Deep Lyons Blue #1c4286; Rosolanc Purple #b73f74 / Helvetia Blue #005b8d; Antwarp Blue #007190 / Red Violet #59256a; Ochre Red #ab544d / Deep Lyons Blue #1c4286; Carmine Red #a62c37 / Violet #4f4086. Burgundy is retired. The choice is kept on the device (D167, D205, D208) | criterion: Picking Antwarp Blue / Red Violet recolours the seal, links and kanji to #007190 and tags to #59256a, and survives a reload. Every combination's accent and tag meet 4.5:1 on paper in both themes. The About page credits the Wada colour data (mattdesl/dictionary-of-colour-combinations, MIT) and Sanzo Wada's book
- **N4.1:** now: WCAG 2.1 AA, with one exception: in dark mode, palette accent links need 3:1, not 4.5:1 (D208) | criterion: Search, results and lists work keyboard-only. Contrast is at least 4.5:1, except dark-mode accent links at least 3:1 (D208). Japanese text has lang="ja". No axe violations at AA. The user prefers how the picked colours look on dark, and wants tags kept readable. Rejected: Per-pair lighter dark variants; keeping everything as picked with tags at 1.6-2.6:1 (unreadable); checking contrast in light mode only.
- **N4.1 old text:** WCAG 2.1 AA | criterion: Search, results and lists work keyboard-only. Contrast is ≥ 4.5:1. Japanese text has `lang="ja"`. No axe violations at AA

## 2026-12-16: Amended D208, R37.7 (D208, R37.7)

- **D208:** now: The palette colours are the same in both themes, with one exception: Carmine Red's accent is #b8343f in dark mode (3.07:1 on #1b1617; light stays #a62c37), its tag unchanged. Only in dark mode, tags render their text in --ink with the palette's tag colour as the border, so small text stays readable. Accent links in dark mode get a recorded N4.1 exception: 3:1, not 4.5:1. Carmine Red alone would fall under the 3:1 dark accent floor (2.59:1); the user gave it a lighter dark accent as the single exception. Rejected: Dropping Carmine Red; lowering the floor to 2.5:1.
- **D208 old text:** The palette colours are the same in both themes; there are no lighter dark-theme variants. Only in dark mode, tags render their text in --ink with the palette's tag colour as the border, so small text stays readable. Accent links in dark mode get a recorded N4.1 exception: 3:1, not 4.5:1
- **R37.7:** now: The palette offers six combinations, each an accent and tag pair, the same in both themes except Carmine Red's dark-mode accent #b8343f (D208): Crimson (the default, current values) plus five from Sanzo Wada's A Dictionary of Color Combinations: Diamine Green #1a7444 / Deep Lyons Blue #1c4286; Rosolanc Purple #b73f74 / Helvetia Blue #005b8d; Antwarp Blue #007190 / Red Violet #59256a; Ochre Red #ab544d / Deep Lyons Blue #1c4286; Carmine Red #a62c37 / Violet #4f4086. Burgundy is retired. In dark mode tags show their text in --ink with the tag colour as the border. The choice is kept on the device (D167, D205, D208). Carmine Red alone would fall under the 3:1 dark accent floor (2.59:1); the user gave it a lighter dark accent as the single exception. Rejected: Dropping Carmine Red; lowering the floor to 2.5:1.
- **R37.7 old text:** The palette offers six combinations, each an accent and tag pair, the same in both themes: Crimson (the default, current values) plus five from Sanzo Wada's A Dictionary of Color Combinations: Diamine Green #1a7444 / Deep Lyons Blue #1c4286; Rosolanc Purple #b73f74 / Helvetia Blue #005b8d; Antwarp Blue #007190 / Red Violet #59256a; Ochre Red #ab544d / Deep Lyons Blue #1c4286; Carmine Red #a62c37 / Violet #4f4086. Burgundy is retired. In dark mode tags show their text in --ink with the tag colour as the border. The choice is kept on the device (D167, D205, D208)

## 2026-12-16: Phase 18 R44.4, D210 added (R44.4, D210)

- **R44.4:** added under R44 (`⬜`): the results page requests its columns separately; the kanji column makes its own `types=kanji` request for the first 20 kanji with a 'more kanji' link, and doesn't change with the main column's page.
- **D210:** The results page fetches the kanji column with its own `types=kanji` request; the paged main column covers the other selected types; D125's mixed ranking stays for the API. Why: the page's layout splits kanji into their own column, so a mixed page left vocabulary on page 2 for kanji-heavy queries like "af" (20 kanji on page 1). Bug found by the user on 2026-12-16. Rejected: per-type paging in the API (amends D125 and R7.1, bigger); ranking vocabulary above kanji (long vocabulary lists would still push kanji off the page).
- **Task 20:** written for phase 18, covers R44.4 and R41.1 (results pager buttons).

## 2026-12-16: Phase 18 R39.5, D211, task 21 (R39.5, D211)

- **R39.5:** added under R39 (`⬜`): the radical picker shows radkfile's stand-in characters as their real radical forms (亻 for 化, 氵 for 汁, 扌 for 扎, …), each with an accessible name giving the form and its meaning; the stand-in is still the value sent to the API and kept in the URL (D211).
- **D211:** The radical picker maps radkfile stand-ins to their real radical forms for display only, through one table in the front end; the API and stored data keep radkfile's characters. Why: the user looked for 亻 in the picker and couldn't find it (2026-12-16). Rejected: keeping the stand-ins (learners look for 亻, not 化); changing the API or data (the updater imports radkfile as is, and the change is display-only).
- **Task 21:** written for phase 18, covers R39.5; task 09 is now blocked by 21 too. The map lists the 19 stand-ins confirmed from RADKFILE's own coded element lines; 乞, 禹 and 滴 are left out.

## 2026-12-16: Amended R44.4, D210 (R44.4, D210)

- **R44.4:** now: The results page requests its columns separately: the main column searches the selected types other than kanji; when kanji is selected (or by default), the kanji column makes its own `types=kanji` request. One pager drives both: page N shows the main column's page N and the kanji column's page N (20 kanji a page), the page count is the larger of the two, and a column with no entries on that page shows a short 'no more' line. There is no 'More kanji' link (D210) | criterion: Searching `af` shows its vocabulary and its first 20 kanji on page 1 and 'Page 1 of 2'; page 2 shows the remaining kanji and a 'no more vocabulary' line; with only Kanji selected, the main column shows the kanji, paged. the user found a separate 'More kanji' link with a fixed kanji column awkward on 2026-12-16 and wants one page change for both. Rejected: a fixed kanji column with a 'More kanji' link (the previous D210).
- **R44.4 old text:** The results page requests its columns separately: the main column searches the selected types other than kanji and is paged; when kanji is selected (or no chip, the default vocabulary + kanji), the kanji side column or strip makes its own `types=kanji` request for the first 20 kanji, with a 'more kanji' link to the kanji-only search, and doesn't change with the main column's page (D210) | criterion: Searching `af` shows its vocabulary on page 1 beside its kanji; going to page 2 keeps the same kanji column; the 'more kanji' link opens `types=kanji` for the same query; with only Kanji selected, the main column shows the kanji, paged
- **D210:** now: The results page fetches the kanji column with its own `types=kanji` request, and one pager drives both columns (page count = the larger); D125's mixed ranking stays for the API. the user found a separate 'More kanji' link with a fixed kanji column awkward on 2026-12-16 and wants one page change for both. Rejected: a fixed kanji column with a 'More kanji' link (the previous D210).
- **D210 old text:** The results page fetches the kanji column with its own `types=kanji` request; the paged main column covers the other selected types; D125's mixed ranking stays for the API

## 2026-12-16: Amended R38.4, added D212 (R38.4, D212)

- **R38.4:** now: on a results page, changing a type or the language in the options popover reruns the search at once from page 1 (as the chips do, D199) and the popover stays open; on any other page the choice applies to the next search (D212). Criterion: on /search?q=sake, picking English sends `lang=en` at once; picking Names sends `types=names` and the Names chip shows selected; on home, Names then Enter sends `types=names`. The user found the popover did nothing on a results page, 2026-12-16. Rejected: keeping "then Enter" with a hint (it still looked dead next to the chips). Status back to `🔵`.
- **R38.4 old text:** The options popover holds the type selector and the Auto \| Japanese \| English toggle (R20.7); the `<details>` in the search form is gone (D181) | Picking Names in the options popover then pressing Enter sends `types=names`. The search form has no `<details>` | `✅` |
- **D212:** Options popover changes apply at once on a results page and on the next search elsewhere. The user found it did nothing on a results page, 2026-12-16. Rejected: keeping "then Enter" with a hint (it still looked dead next to the chips).

## 2026-12-16: User's preview check: inputs, About link, spacing, grey-out (R41.6, D213, R39.3, R38.4)

- **R41.6:** added under R41 (`⬜`): text inputs outside the search box use the search's underline style, the home About link is a `.btn-text`, and the pager and the alternative-search and furigana links are spaced with tokens. The user's 2026-12-16 check found inputs and the About link looked default and the pager and links touched. Task 25.
- **D213:** Text inputs take the search box's underline style; disabled radicals drop to 25% opacity with no border and a not-allowed cursor. The user's 2026-12-16 check: inputs and the About link looked default, and the grey-out was too faint to notice. Rejected: boxed inputs (no other field is boxed), and keeping the faint grey-out.
- **R39.3, R38.4:** criteria unchanged; task 24 fixes the faint grey-out and the empty options popover on home (large-search CSS collapsed the checkboxes and radios).

## 2026-12-16: User's check: options popover and input focus (R38.8, R41.7, D214)

- **R38.8:** added under R38 (`⬜`): the options popover matches the filter chips, with `.btn` toggle buttons for types, a segmented control for the input language, and no fieldset boxes. The user's 2026-12-16 check: the popover looked like a raw form next to the chips.
- **R41.7:** added under R41 (`⬜`): text inputs show focus as an accent bottom rule of `--rule-strong` width instead of the browser's focus box. The blue box clashed with the underline inputs.
- **D214:** The options popover reuses the chips' toggle style for types and a segmented control for language; text inputs show focus as a thicker accent rule. The user's 2026-12-16 check (the popover looked like a raw form next to the chips; the blue box clashed with the underline inputs). Rejected: keeping native controls.

## 2026-12-16 — Phase 18 review fixes: styles and tokens

- **D215:** added. Light `--quiet` went from `#8a7c7c` to `#7a6d6d` in task 26 for 4.5:1 contrast on the paper, with no decision recorded. Rejected: keeping `#8a7c7c` and exempting quiet text.
- **D216:** added. Dark `--popover` goes from `#252021` to `#151011` so every palette's dark accent is at least 3:1 on it (they measured Crimson 2.85, Diamine 2.77, Antwarp 2.88, Carmine 2.32). Now Crimson 3.35, Diamine 3.25, Rosolanc 3.57, Antwarp 3.38, Ochre 3.69, Carmine 3.23; `--ink` 14.0, `--quiet` 5.9. Rejected: changing the accent colours.
- **R39.4:** Behaviour reworded, status unchanged.
  - Old: "Below 960 px the popover spans the width as now, and the radicals area scrolls inside itself while the matches stay above (D206)".
  - New: "Below 760 px the popover spans the width, and ...".
  - Why: the code and the shared ToolPopover breakpoint are 760 px; "as now" meant that rule.
- **VISUAL-IDENTITY:** the line "Crimson is the only colour, used for the seal, tags, links and kanji" was retired by the palette presets (R37.7); it now says the accent is the chosen palette, Crimson by default.

## 2026-12-16: Phase 18 Front-end refinement archived (R37.3, R38–R45, N4.1, N4.2, N4.6)

- **R-ids closed:** R37.3, R38–R45; checks N4.1, N4.2, N4.6
- **Decisions:** D180–D216
- **Built (26 tasks):** button styles; tags and crimson kanji; token lint and drawing-pad cleanup; per-type entries table and shared row; `selected` radical availability endpoint (R40); tool popover and options; tools in popovers; picker paging and stroke groups; radical grey-out; top bar layout and icon toggles; menu icon below 960 px; results filter chips; mobile kanji strip; nav links and menu panel; palette menu of six Wada combinations; active chip marking; wide radical picker; history and lists rows; premade and restore buttons; separate kanji request; real radical forms; one pager for both columns; options apply at once; visible grey-out and home options; inputs, About link and spacing; options popover restyle.
- **Review and fix pass:** a two-axis review found 12 spec and 11 standards findings; all were fixed on `phase/18-review-fixes`. Tests: stable DrawingPad and ImportMatch tests (R42.3, 50/50 runs under load). Tokens: D215 light `--quiet` `#7a6d6d`; D216 dark `--popover` `#151011` (darker than the page, so every dark accent is at least 3:1); R39.4 reworded to 760 px. Styling: centred top-bar grid, no `.pos` border, swatch outline instead of shadow, `.visually-hidden` global, no "No results" flash, sentence breakdown row reads as one line (R35.2 styling). Refactors: `useToolPopover`, `Palette.tsx`, `TypeChips`, `useSearchColumns` and `useBreakdown`, `VocabRow` and `NameRow`, one radicals table, `useRadicalSearch`, `KanjiService` single query with `Predicate`.
- **Visual sign-off:** the user ticked all visual checks on the preview.
- **Branch:** phase/18-front-end-refinement, then phase/18-review-fixes

## 2026-12-25: Grill: next phase's additions and the reader (R20.8–R20.10, R21.3–R21.7, R35.2, R37.1, R44.4, R46, S4, S21, S22, S40, D217–D222, O22–O24)

- **D217:** The next phase holds the small additions and the reader, before phase 06. The user picked these as definitely in scope. Rejected: phase 06 first; OCR, accounts and the user profile in the same phase (queued as S4, S22 and S21 until the user has thought them through).
- **D218:** Breakdown row words select what is searched; the first is selected by default. The user wants clicking 学生 to act like searching 学生; today's word page link sometimes opens the wrong word. Amends D165 and D174. Rejected: result rows for all the sentence's words at once; vocabulary results beside the Sentences type.
- **D219:** The results-per-page control is on the results page, in the URL and remembered. Easier to find, and shared links show the same page. Rejected: the options popover; URL only.
- **D220:** Reader conversion is stateless and books stay in the browser. It needs no accounts and holds no copyrighted files. Rejected: storing books on the server; keeping nothing at all.
- **D221:** One intake module with decoupled PDF and EPUB logic. The user's choice, so either can change alone. Rejected: EPUB only; EPUB first and PDF later.
- **D222:** Menu, sentence word picker and reader are prototyped before the next phase. Their look is still up for debate. Rejected: writing the menu requirement without a prototype.
- **R21.3:** tag ✅ to 🟡: the user reports that complex kanji fail. A simulation found about 99% top-10 on clean input but 0% with two extra strokes, recognition blocking for 0.3–0.4 s a stroke at 10–13 strokes, and wrong reference stroke counts (臨 6 instead of 18); hence R21.4–R21.7. The user's own failing kanji aren't identified yet.
- **R20.9:** new: the Sentences type fetches hits but the results page never draws them.
- **S40:** new: scanned PDFs need OCR (S4), which is queued, so the reader's first version refuses them (R46.6).
- **R35.2 old text:** | R35.2 | When the search input is Japanese and splits into more than one word, the results open with a breakdown row: each word with furigana, linked to its word page (D165) | Searching 私は学生です shows the row, and clicking 学生 opens its word page. Searching 食べる shows no row | `✅` |
- **R37.1 old text:** | R37.1 | The home page shows the seal, one large centred search with its three tool icons (R38.1), the word of the day below it and an About link, and nothing else (D184) | At 1280 px the home page shows the seal, the search with its tool icons, the word of the day and an About link, and nothing else | `🟡` the tool icons aren't on home yet (R38.1) |
- **R44.4 old text:** | R44.4 | The results page requests its columns separately: the main column searches the selected types other than kanji; when kanji is selected (or by default), the kanji column makes its own `types=kanji` request. One pager drives both: page N shows the main column's page N and the kanji column's page N (20 kanji a page), the page count is the larger of the two, and a column with no entries on that page shows a short 'no more' line. There is no 'More kanji' link (D210) | Searching `af` shows its vocabulary and its first 20 kanji on page 1 and 'Page 1 of 2'; page 2 shows the remaining kanji and a 'no more vocabulary' line; with only Kanji selected, the main column shows the kanji, paged | `✅` |
- **S4 old text:** - **S4: OCR from image** (new module `ocr`): photo → text → `search`. _Why stretch:_ it needs an OCR engine or a paid service.
- **S21 old text:** - **S21: Immersion resource recommendations** by level (front-end). _Why stretch:_ there is no source yet.
- **S22 old text:** - **S22: Accounts and list sync** (user service, was R16): learners sign in with Cognito (email + password) and their device lists sync to the user service. Spring Boot + Postgres, in its own database and login, never touching dictionary tables. When it's built, these come with it: every endpoint requires a valid access token; a user can delete their account and all its data; a user sees only their own lists; data is encrypted in transit and at rest (was N3.1); daily backups are kept 7 days (was N3.2); it has integration tests (was N3.4). Sign-in screens come with it (was R23.1). _Why stretch:_ local lists cover one device.

## 2026-12-25: Grill review: EPUB-only reader, examples on an empty search (R20.10, R26.4, R35.2, R37.1, R46.2, R46.6, R46.7, S40, S41, D218, D223, D224, O24)

- **D218:** extended: the whole sentence stays in the search box, and words on sentence pages open results too. The user: the wrong words came from picking a single entry instead of showing the list of results. Rejected: an empty search box, or the selected word in it.
- **D223:** Examples open from an empty search, on neither the home page nor a results page. The user's choice; it keeps the home page near-empty (D164). Rejected: a row on the home page; a "Search tips" link there.
- **D224:** The reader starts with EPUB only. EPUB text is reliable; PDF text order, furigana and line breaks aren't. Rejected: horizontal text PDFs as a second step in the same phase.
- **R46.7:** new: list, add and remove books; adding and removing are part of the reader prototype (D222).
- **R37.1:** back to its text from before today; the home page doesn't change.
- **R46.2:** retired, now S41.
- **R20.10 old text:** | R20.10 | The home page shows example search patterns, like jisho, each saying what it demonstrates; clicking one runs that search. They cover at least English, romaji, an inflected form, a whole sentence and a `#tag` | Clicking the inflected-form example opens its results, with the example text in the search box | `⬜` |
- **R37.1 old text:** | R37.1 | The home page shows the seal, one large centred search with its three tool icons (R38.1), the example search patterns (R20.10), the word of the day and an About link, and nothing else (D184) | At 1280 px the home page shows the seal, the search with its tool icons, the example search patterns, the word of the day and an About link, and nothing else | `🟡` the example search patterns aren't built (R20.10) |
- **R35.2 old text:** | R35.2 | When the search input is Japanese and splits into more than one word, the results open with a breakdown row: each word with furigana, the first one selected. The results below are those of the selected word, as if its dictionary form had been searched; clicking another word selects it. The sentence stays in the search box (D218) | Searching 私は学生です selects 私 and shows its results. Clicking 学生 shows the same results as searching 学生, without opening a word page. Searching 食べる shows no row | `🟡` the row shows, but its words link to word pages and are never searched |
- **R26.4 old text:** | R26.4 | A sentence page links each of its words to the word page (R4.5) | Clicking 食べ in seed sentence 170682 opens 食べる | `✅` |
- **R46.2 old text:** | R46.2 | Open a PDF that has a text layer and read its text in the app | A horizontal Japanese PDF with a text layer opens with its text in reading order | `⬜` |
- **R46.6 old text:** | R46.6 | A file that can't be read is refused with a reason: a scanned PDF (no text layer), a copy-protected file or another format | Opening a scanned PDF says that it has no text, and no empty book is added | `⬜` |
- **S40 old text:** - **S40: Scanned PDFs in the reader** (reader, `ocr`): pages with no text layer go through OCR, so lookup works on them. _Why stretch:_ it needs S4 first.
- **D218 old text:** - **D218:** Breakdown row words select what is searched instead of linking to word pages; the first word is selected by default (amends D165, D174)
- **O24 old text:** - **O24:** Reader: its look, its exact functions, the file size limit, vertical text, and the module name (`fileio` or `fileintake`). The user decides from a prototype; it blocks the final wording of R46.

## 2026-12-25: Sentence search wording from a jisho screenshot (R35.2, R35.3)

- **R35.2:** now only the breakdown row's look and place; selecting a word moved to the new R35.3. The user's screenshot of jisho (昨日すき焼きを食べました) shows the sentence above the results, each word underlined, and the word and kanji results of one word only.
- **R35.2 old text:** | R35.2 | When the search input is Japanese and splits into more than one word, the results open with a breakdown row: each word underlined, with furigana, the first one selected. The results below are those of the selected word, as if its dictionary form had been searched; clicking another word selects it. The whole sentence stays in the search box (D218) | Searching 私は学生です selects 私 and shows its results. Clicking 学生 shows the same results as searching 学生, without opening a word page, and the search box still holds 私は学生です. Searching 食べる shows no row | `🟡` the row shows, but its words link to word pages and are never searched |
