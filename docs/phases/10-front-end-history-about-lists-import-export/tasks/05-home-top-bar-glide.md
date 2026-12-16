# 05: Home and top bar glide

**Stale:** R37.1 changed, see HISTORY entry "2026-12-16: Amended R37.1 (R37.1)". Reconcile this doc with it, then delete this line.

**What to build:** The home page shows only the seal, one large centred search and the word of the day. Every other page has the top bar: the seal (goes home), a compact search, and History, Lists, About, Dark and Palette links. The one input glides between the two places by FLIP, moving only transform and opacity.

**Blocked by:** 03, 04

**Covers:** R37.1, R37.2, R37.3, R37.8

**Status:** `✅` verified (branch `phase/10-front-end-history-about-lists-import-export`)

- [x] R37.1's criterion holds: at 1280 px home shows only the seal, the search and the word of the day.
- [x] R37.2's criterion holds: text typed on home is still in the top-bar input after searching, in the same DOM node.
- [x] R37.3's criterion holds: each top-bar link opens its page or toggle, and the seal opens home.
- [x] R37.8's criterion holds: with reduced motion on no animation runs, and the glide uses only transform and opacity.
- [x] R37.8's criterion holds: Enter during IME composition makes no request.
- [x] Home links to About, and the History, Lists and About routes exist as placeholders.
