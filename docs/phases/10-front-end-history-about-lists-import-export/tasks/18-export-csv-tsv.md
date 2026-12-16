# 18: Export CSV and TSV

**What to build:** A stateless lists export endpoint builds CSV and TSV files (UTF-8 with a BOM, header row) from entry ids and field choices and stores nothing (D171). The list page downloads the file. The lists module's security chain gains POST and Content-Type.

**Blocked by:** 13

**Covers:** R18.2, R17.3, N4.4, [R23.3: export from a list page]

**Status:** `🟡` in progress (branch `phase/10-front-end-history-about-lists-import-export-t18`)

- [ ] R18.2's criterion holds: the CSV has a BOM, a header row, Japanese text intact and one column per chosen field; the TSV matches.
- [ ] An invalid request (unknown field, over 50,000 ids) returns a 400 problem detail.
- [ ] A browser POST from the app origin passes CORS, and CSRF is off.
- [ ] The list page has an Export button that downloads the file.
- [ ] N4.4's criterion holds: a 1,000-entry list exports in under 10 seconds, from the click to the downloaded file.
