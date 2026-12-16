# 03: Layout route and search URL

**What to build:** One layout route holds the single search input for every page, so the input is never remounted. Results live at the search route with the query, types, input language and page in the URL, so reload, back and shared links work (D173, D112, D116). This is a web prefactor.

**Blocked by:** None (can start immediately)

**Covers:** [R37.2: one search input in a layout route, URL-held state]

**Status:** `🟡` in progress (branch `phase/10-front-end-history-about-lists-import-export-t03`)

- [ ] A reload of a search results URL shows the same results.
- [ ] Browser back and forward restore the earlier search.
- [ ] Search runs on Enter only, not while typing.
- [ ] The input node survives navigation between home, results and a detail page (same DOM node).
- [ ] The page-level tests for the existing pages still pass.
