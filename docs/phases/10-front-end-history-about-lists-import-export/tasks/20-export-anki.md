# 20: Export to Anki

**What to build:** The export endpoint builds an Anki deck file with front and back fields chosen per entry type. The export dialog gains an Anki format choice.

**Blocked by:** 19

**Covers:** R18.1, N4.4

**Status:** `🟡` in progress (branch `phase/10-front-end-history-about-lists-import-export-t20`)

- [ ] R18.1's criterion holds: a mixed list imports into Anki desktop with one note per entry carrying exactly the chosen fields (manual check).
- [x] The deck file opens as a valid deck, tested in the services against the file structure.
- [x] The Anki option is in the format choice and downloads the deck file.
- [x] N4.4's criterion holds for a 1,000-entry Anki export.
- [x] An invalid request returns a 400 problem detail.

_Unverified:_ the first item (import into Anki desktop) is a manual check that couldn't run here; a ready deck of a mixed four-type list is at `/private/tmp/claude-501/-Users-budhilscomputer-repos-japanese-dictionary/cdf4577d-591d-453f-944d-30017e8a720e/scratchpad/phase10-mixed.apkg`.
