# 03: Kanji numerals

**What to build:** `NormalizationApi` converts kanji numerals to digits and back, up to 兆, including mixed digit-and-kanji forms and 〇-style digits, from our own numeral table (D104, D109). Digits convert to the standard positional kanji form. Decimals, fractions and malformed numerals are rejected.

**Blocked by:** 01

**Covers:** R5.3, R5.4 [numeral table]

**Status:** `🟡` in progress (branch `phase/02-normalization-and-parsing-t03`)

- [x] R5.3's criterion holds: 二千二十五 ↔ 2025, 三億 → 300000000, 2万5千 → 25000, 二〇二五 → 2025
- [x] 一兆 → 1000000000000, and 十万 → 100000
- [x] `1.5`, 千千 and 三分の一 are rejected
- [x] A table test for the numeral table runs through `NormalizationApi` only
- [x] `ModularityTests` passes
