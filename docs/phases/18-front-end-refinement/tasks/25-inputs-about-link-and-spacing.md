# 25: Inputs, About link and spacing

**What to build:** Four visual fixes from the user's preview check (R41.6, D213). Text inputs outside the search box, such as "New list name" on /lists, take the search's underline style (a bottom rule, no box, ink text, accent rule on focus) with a token gap from their label. The home About link becomes a `.btn-text` (ink, accent on hover, no underline, R43.5). The results pager's buttons and its "Page X of Y" text are spaced apart. The "Search as English" and "Furigana" links on the results page get a gap between them. All spacing uses tokens.

**Blocked by:** None (can start immediately)

**Covers:** R41.6

**Status:** `🟡` in progress (branch `phase/18-front-end-refinement-t25`)

- [ ] On /lists, a headless browser check finds the New list name input with no box border, a bottom rule, ink text, an accent rule on focus, and a non-zero gap from its label.
- [ ] On home, a headless browser check finds the About link with no text-decoration and `--ink` colour at rest, and `--accent` on hover.
- [ ] On a results page with several pages, a headless browser check finds a non-zero gap between each pager button and the "Page X of Y" text, and between the "Search as English" and "Furigana" links.
- [ ] The lint passes (tokens only, no raw lengths or colours) and axe reports no violations on /lists, home and a results page.
