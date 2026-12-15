# 35: Web app quality pass

**What to build:** The cross-page quality bars that need a manual or whole-app check, plus attribution data.

**Blocked by:** 24, 28, 30, 31, 32, 34

**Covers:** N4.1 [Japanese text language mark], N4.2, N4.3, N5.3

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t35`)

- [x] Japanese text on every page is marked lang ja
- [x] A manual check at 360 px shows no horizontal scroll on the search, word, kanji, name, sentence and home pages
- [x] The search page is interactive in under 3 s on a throttled 4G profile
- [x] The attribution data lists each source with its licence

_Note:_ Measured with Playwright (Chromium 159, headless, `npm run test:e2e` in `japanese-dictionary-webapp`) against `npm run build && npm run preview`, API mocked by route interception with fixtures from `src/test/fixtures.ts`. At a 360 px viewport `document.documentElement.scrollWidth` was at most 360 on the home, word, kanji, name and sentence pages and on the search results. The search page took 886 ms from navigation to the search input enabled and accepting typing, on DevTools Slow 4G (1.6 Mbit/s down, 750 kbit/s up, 150 ms RTT) with 4x CPU slowdown. The lang test is `src/langJa.test.tsx`; it found Japanese readings unmarked in search results, now fixed. Sources and licences are in `japanese-dictionary-updater-component/SOURCES.md` (JMdict, JMnedict, KANJIDIC2, RADKFILE, KanjiVG, Tatoeba, JmdictFurigana, OpenJLPT, KanjiCanvas); it is a doc, not served by code, so it has no test. Licence names were written from the project's records (D111 for OpenJLPT) and general knowledge of each source, not re-checked against each upstream site.
