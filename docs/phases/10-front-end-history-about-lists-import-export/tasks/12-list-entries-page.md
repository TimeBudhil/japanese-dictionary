# 12: List entries and list page

**What to build:** The store adds and removes entries by text id, with no duplicates, in the order added, and one list can mix the four types. The list page shows 50 entries a page through batch reads (D177), with retired entries opening their detail and unknown ones shown as unavailable.

**Blocked by:** 02, 11

**Covers:** R17.2, R17.4, [R17.5: the 50,000-entry cap]

**Status:** `🟡` in progress (branch `phase/10-front-end-history-about-lists-import-export-t12`)

- [x] R17.2's criterion holds: a list shows each added entry once, in the order added, and a mixed list shows all four types.
- [x] Removing an entry removes it, and re-adding an entry changes nothing.
- [x] R17.5's criterion holds: adding the 50,001st entry shows a message and leaves the list unchanged.
- [x] A 120-entry list shows 50 per page and the next page continues in order.
- [x] R17.4's criterion holds: a retired entry still opens its detail.
- [x] A 404 entry shows as unavailable and the rest of the page renders.
