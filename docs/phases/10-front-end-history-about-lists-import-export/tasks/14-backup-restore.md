# 14: Backup and restore

**What to build:** One click writes all lists to a versioned JSON file. Restore shows how many lists the device and the file each hold, then offers Replace all or Merge (D178).

**Blocked by:** 12

**Covers:** [R17.6: backup and restore]

**Status:** `🟡` in progress (branch `phase/10-front-end-history-about-lists-import-export-t14`)

- [ ] R17.6's criterion holds: back up, clear site data, restore, and the lists are identical (order included).
- [ ] The restore dialog shows the list count of the device and of the file.
- [ ] Replace all leaves exactly the file's lists.
- [ ] Merge keeps a clashing name as a copy marked " (restored)" and overwrites nothing.
- [ ] A wrong-format or newer-version file is refused with a reason, and the lists are unchanged.
