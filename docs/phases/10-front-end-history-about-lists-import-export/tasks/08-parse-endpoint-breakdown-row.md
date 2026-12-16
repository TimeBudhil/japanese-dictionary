# 08: Parse endpoint and breakdown row

**What to build:** The parse endpoint takes Japanese text in the request body with no length limit. After a Japanese search the app calls it and shows a breakdown row under the search input, above the results (2 or more words only), each word with furigana linked to its word page (D165, D174, D118).

**Blocked by:** 01, 03

**Covers:** R35.1, R35.2

**Status:** `🟡` in progress (branch `phase/10-front-end-history-about-lists-import-export-t08`)

- [ ] R35.1's criterion holds: 私は学生です returns 私 / は / 学生 / です, and 学生 carries an entry id.
- [ ] R35.1's criterion holds: a 2,000-character text returns 200, and a failure returns a problem detail.
- [ ] The parsing module's security chain allows POST and Content-Type.
- [ ] R35.2's criterion holds: searching 私は学生です shows the row, and clicking 学生 opens its word page.
- [ ] R35.2's criterion holds: searching 食べる shows no row.
- [ ] A slow or failed parse hides the row, and the results still appear.
