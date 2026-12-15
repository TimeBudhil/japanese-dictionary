# 22: Docker verification sitting

**What to build:** One Docker sitting re-runs the existing retirement tests and checks the rest of R27 and R28.

**Blocked by:** 20, 21

**Covers:** R27.1, R27.2, R27.4, R27.7, R27.8, R28.4, N5.5

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t22`)

- [x] The existing retirement tests for R27.1, R27.2, R27.7 and R27.8 are re-run and pass
- [x] The same file run twice gives the same rows (R28.4's criterion holds)
- [x] Each row is marked verified or built-not-verified honestly, and Docker-less work stays built-not-verified (N5.5)

