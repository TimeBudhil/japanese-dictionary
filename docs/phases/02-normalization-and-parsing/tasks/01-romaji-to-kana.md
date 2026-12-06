# 01: Romaji to kana and NormalizationApi

**What to build:** Create the `normalization` module with its public API, `NormalizationApi`, following the `vocabulary` template (D37). Romaji in Hepburn or wāpuro spelling, with macrons, `n'`, doubled consonants and long vowels, in any letter case, converts to hiragana (D122). The result is a main kana spelling plus kana alternatives (D120). Text that isn't valid romaji is reported as not convertible, never partly converted. The romaji table is our own data with a table test (D104).

**Blocked by:** None (can start immediately)

**Covers:** R5.1, R5.4 [API + romaji table]

**Status:** `🟡` in progress (branch `phase/02-normalization-and-parsing-t01`)

- [x] R5.1's criterion holds: `konnichiha`→こんにちは, `kan'i`→かんい, `gakkou`→がっこう, `tōkyō`→とうきょう, `zu`→ず with alternative づ
- [x] `kani`→かに, `nyuu`→にゅう, `konya`→こんや, and `Taberu`→たべる (the same as lowercase)
- [x] `ji`→じ with alternative ぢ, and `toukyou` and `tookyoo` give とうきょう or list it as an alternative
- [x] `eat` and `xyz` are reported as not convertible
- [x] A table test runs through `NormalizationApi` only, with no Spring context
- [x] `ModularityTests` passes
