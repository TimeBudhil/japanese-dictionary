# 04: Input type and ParsingApi

**What to build:** Create the `parsing` module with its public API, `ParsingApi`, following the `vocabulary` template (D37). It reports input as English, romaji or Japanese (D116). Any kana or kanji makes input Japanese. ASCII in double quotes is English. Other ASCII is romaji when `NormalizationApi` can convert it, else English. Blank input is rejected. There is no name detection (D112).

**Blocked by:** 01

**Covers:** R6.1, R6.4 [API + detection]

**Status:** `🟡` in progress (branch `phase/02-normalization-and-parsing-t04`)

- [x] R6.1's criterion holds: `eat`→English, `taberu`→romaji, `sake`→romaji, `"sake"`→English, `食べる`→Japanese
- [x] `食べるto`→Japanese, and blank or whitespace-only input is rejected
- [x] Romaji validity comes from `NormalizationApi`; `parsing` holds no romaji table of its own
- [x] A table test runs through `ParsingApi` only, with no Spring context
- [x] `ModularityTests` passes
