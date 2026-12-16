# 02: Batch id reads

**What to build:** Vocabulary, kanji, names and sentences each gain a read by ids, up to 100 per call, which returns retired entries. List pages, copy and export use these reads (D177, D76, D28).

**Blocked by:** None (can start immediately)

**Covers:** [R17.4: batch reads that return retired entries]

**Status:** `🟡` in progress (branch `phase/10-front-end-history-about-lists-import-export-t02`)

- [ ] Each of the four modules returns its entries for up to 100 ids, in the requested order.
- [ ] R17.4's criterion holds at the API: a retired id is returned.
- [ ] An unknown id is omitted or flagged, not a 500; 101 ids gives a 400 problem detail.
- [ ] The modularity verification passes, and MSW handlers and fixtures exist for all four reads.
