# 02: Era years

**What to build:** `NormalizationApi` converts an era year to its Gregorian year and back, for the Meiji to Reiwa eras, from our own era table (D104, D109). 元年 is year 1. A Gregorian year in an era change returns both era readings (D123). A year past its era's end, an era before Meiji or a year before 1868 is rejected.

**Blocked by:** 01

**Covers:** R5.2, R5.4 [era table]

**Status:** `🟡` in progress (branch `phase/02-normalization-and-parsing-t02`)

- [x] R5.2's criterion holds: 令和7年 ↔ 2025, 平成元年 → 1989, 平成40年 rejected
- [x] 1989 → 昭和64年 and 平成元年, and 2019 → 平成31年 and 令和元年
- [x] 明治元年 → 1868, and 1867 is rejected
- [x] A table test for the era table runs through `NormalizationApi` only
- [x] `ModularityTests` passes
