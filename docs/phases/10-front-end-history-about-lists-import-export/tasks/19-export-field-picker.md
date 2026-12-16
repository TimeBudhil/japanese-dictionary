# 19: Export field picker

**What to build:** The field picker offers the R18 fields for each entry type and remembers the choice on the device. With no field picked, export is disabled with a hint, and an empty list says there is nothing to export.

**Blocked by:** 18

**Covers:** R18.1, R18.2, [R17.3]

**Status:** `🟡` in progress (branch `phase/10-front-end-history-about-lists-import-export-t19`)

- [x] The picker shows the fields per entry type for a mixed list.
- [x] The choice survives a reload.
- [x] R18.2's criterion holds: the file has one column per chosen field.
- [x] With no field picked, export is disabled and a hint explains why.
- [x] An empty list says there is nothing to export and downloads nothing.
