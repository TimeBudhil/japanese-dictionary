# 15: Backup safeguards

**What to build:** The app asks the browser for persistent storage and reminds the learner when 30 days pass with no backup.

**Blocked by:** 14

**Covers:** [R17.6: persistence request and 30-day reminder]

**Status:** `🟡` in progress (branch `phase/10-front-end-history-about-lists-import-export-t15`)

- [ ] The app requests persistent storage once, and a refusal does not break it.
- [ ] R17.6's criterion holds: the reminder appears after 30 days without a backup (clock-faked test).
- [ ] No reminder appears before 30 days, and making a backup clears it.
