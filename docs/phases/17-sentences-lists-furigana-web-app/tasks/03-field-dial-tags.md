# 03: JMdict field and dial tags

**What to build:** The updater parses and stores JMdict field (subject) and dial (dialect) tags on senses, with order columns, through a new migration.

**Blocked by:** None (can start immediately)

**Covers:** R14.3, R29.2

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t03`)

- [x] A new migration adds the tables; no existing migration is edited
- [x] Both tags are stored on a sense, like misc
- [x] Rows exist after a re-import, in JMdict order (R14.3's criterion holds)
- [x] The updater module integration test passes
