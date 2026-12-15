# 21: R28 gap tests

**What to build:** Updater integration tests for the run starts, queueing and the hash skip.

**Blocked by:** None (can start immediately)

**Covers:** R28.1, R28.2, R28.3

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t21`)

- [ ] A run starts from the cron, the admin API and, in the docker profile, at startup
- [ ] An admin run and a startup run queue on one background thread
- [ ] An unchanged hash skips the feed
- [ ] A changed hash parses, upserts and indexes
