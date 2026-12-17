# 21: Real radical forms in the picker

**What to build:** The radical picker shows radkfile's stand-in characters as their real radical forms (R39.5, D211). One front-end module holds the display map; `RadicalPicker`'s radical cells and every place a selected radical is shown use it, and each cell's accessible name gives the form and its meaning ('亻 (person)'). The value sent to the API and kept in the URL stays the stand-in, so requests, results and stored data are unchanged. A radical not in the map shows as it is. Built before task 09, which greys out these cells.

The map, 19 entries confirmed as stand-ins by RADKFILE itself (each is an element line in `radkfile` carrying a JIS X 0212 code or image name, per the file's header (b); the real forms and meanings are the user's list). Stand-in, display form, meaning:

| Stand-in | Display | Meaning |
|---|---|---|
| 化 | 亻 | person |
| 个 | 𠆢 | roof (top of 人) |
| 并 | 丷 | horns |
| 刈 | 刂 | knife (right side) |
| 込 | 辶 | road |
| 尚 | ⺌ | small (top) |
| 忙 | 忄 | heart (left side) |
| 扎 | 扌 | hand |
| 汁 | 氵 | water |
| 犯 | 犭 | dog |
| 艾 | 艹 | grass |
| 邦 | ⻏ | village (right side) |
| 阡 | ⻖ | hill (left side) |
| 老 | 耂 | old |
| 杰 | 灬 | fire (bottom) |
| 礼 | 礻 | altar |
| 疔 | 疒 | sickness |
| 初 | 衤 | clothes |
| 買 | 罒 | net |

Left out: radkfile's other coded elements 乞, 禹 and 滴 (no display form given), which show as they are.

**Blocked by:** None (can start immediately)

**Covers:** R39.5

**Status:** `🟡` in progress (branch `phase/18-front-end-refinement-t21`)

- [x] R39.5's criterion holds: the 2-stroke row shows 亻, not 化 (RTL test over the MSW radical fixtures).
- [x] Picking 亻 and 木 shows 休 under 6 and 体 under 7, and the MSW handler sees the request with `化` (not 亻) in its radicals.
- [x] The 亻 button's accessible name is '亻 (person)', and a selected radical is shown in its real form wherever the picker shows one; a radical not in the map renders unchanged.
- [x] Existing picker tests, axe on the open picker and the token lint stay green.
