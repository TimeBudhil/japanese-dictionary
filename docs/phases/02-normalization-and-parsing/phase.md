# Phase 02: Normalization and parsing

_Written 2026-12-05 · closes R5.1–R5.4, R6.1–R6.4 · checks none · decisions D7, D9, D10, D37, D101, D104, D105, D109, D110, D112, D116, D117, D118, D119, D120, D121, D122, D123 · blocked by: none · runs beside 07 · status `✅`_

## Problem Statement

A learner can only find a word today by typing exactly what the index holds. `taberu`, `食べられなかった`, `令和7年` or `二千二十五` find nothing useful, because no part of the service turns romaji into kana, reads era years or kanji numerals, recognizes what kind of input it got, or traces an inflected form back to its dictionary form. Unified search (phase 03) and sentence segments (phase 04) can't be built until something does.

## Solution

Two new Spring Modulith modules, `normalization` and `parsing`, each with one public Java API and no HTTP endpoint. `normalization` converts romaji to kana (with kana alternatives), era years to and from Gregorian years, and kanji numerals to and from digits, all from its own tables. `parsing` says whether input is English, romaji or Japanese (romaji first, quoted input is English), deinflects a word into every candidate dictionary form with its named deinflection chain, and splits a sentence into words with Kuromoji. `search` uses both in phase 03; nothing calls them over HTTP yet.

## User Stories

1. As a learner, I want `konnichiha` to be read as こんにちは, so that wāpuro spelling (particle は written `ha`) finds the word (R5.1).
2. As a learner, I want `kan'i` to become かんい and `kani` かに, so that the apostrophe separates ん from a following vowel (R5.1).
3. As a learner, I want `nyuu` and `konya` to give にゅう and こんや, so that ん before y and yōon both convert correctly (R5.1).
4. As a learner, I want `gakkou` to become がっこう, so that a doubled consonant gives っ (R5.1).
5. As a learner, I want `tōkyō`, `toukyou` and `tookyoo` to give とうきょう or a kana alternative of it, so that macrons and wāpuro long vowels both work (R5.1, D120).
6. As a learner, I want `zu` to give ず with づ as a kana alternative, and `ji` じ with ぢ, so that search can fall back when the main spelling finds nothing (R5.1, D120).
7. As a learner, I want uppercase or mixed-case romaji (`Taberu`) to convert like lowercase, so that capitalization doesn't change the result (R5.1, D122).
8. As `search`, I want text that isn't valid romaji (`eat`, `xyz`) to be reported as not convertible, not half-converted, so that I never search garbage kana (R5.1, R6.1).
9. As a learner, I want 令和7年 to give 2025 and 2025 to give 令和7年, so that I can look up dates either way (R5.2).
10. As a learner, I want 平成元年 to give 1989, so that 元年 counts as year 1 (R5.2).
11. As a learner, I want a year in the overlap of two eras (1989) to give both 昭和64年 and 平成元年, so that neither reading is lost (R5.2, D123).
12. As `search`, I want 平成40年, an era before Meiji or a year before 1868 to be rejected, so that impossible dates aren't searched (R5.2, D109).
13. As a learner, I want 二千二十五 to give 2025 and 2025 to give 二千二十五, so that kanji numerals and digits find each other (R5.3).
14. As a learner, I want 三億 to give 300000000 and 一兆 1000000000000, so that 万, 億 and 兆 scale correctly (R5.3, D109).
15. As a learner, I want mixed forms (2万5千 → 25000) and 〇-style digits (二〇二五 → 2025) to convert, so that numbers written either way work (R5.3, D109).
16. As `search`, I want decimals, fractions and malformed numerals (千千) to be rejected, so that nothing guesses at them (R5.3, D109).
17. As a developer, I want every other module to reach `normalization` only through `NormalizationApi`, so that its tables can change without breaking callers (R5.4, D37).
18. As `search`, I want `eat` reported as English, `taberu` as romaji and `食べる` as Japanese, so that I know which path to run (R6.1).
19. As `search`, I want `sake` reported as romaji and `"sake"` (in double quotes) as English, so that romaji comes first and quoted input forces English, like jisho (R6.1, D116).
20. As `search`, I want text mixing kana or kanji with ASCII (`食べるto`) reported as Japanese, so that any Japanese character wins (R6.1).
21. As `search`, I want blank or whitespace-only input rejected before detection, so that I never search nothing (R6.1).
22. As `search`, I want no name detection in parsing, so that the learner's type choice decides names (R6.1, D112).
23. As a learner, I want 食べられなかった deinflected to 食べる with the chain potential + negative + past, so that inflected input finds its dictionary form (R6.2).
24. As `search`, I want every candidate chain returned (食べられなかった also as passive + negative + past), each with the word class it assumes, shortest chain first, so that I can keep only forms that exist in vocabulary with a matching POS (R6.2, D119).
25. As a learner, I want godan, ichidan, する and 来る verbs and i- and na-adjectives to deinflect through every form in D110, so that common learner input is covered (R6.2, D110).
26. As a learner, I want 行かせられたくない to give 行く with causative-passive + たい + negative, so that chains of several steps work (R6.2, D110).
27. As `search`, I want chains capped at 5 steps and a dictionary form returned unchanged with an empty chain, so that deinflection always ends and a plain word still matches (R6.2, D110).
28. As `search`, I want kana-only inflected input (たべなかった) deinflected too, so that converted romaji goes through the same rules (R6.2).
29. As a learner, I want 私は学生です split into 私 / は / 学生 / です, so that each word can be looked up (R6.3).
30. As `sentences` (phase 04), I want 食べました returned as one word with dictionary form 食べる and its reading, so that I can link it to vocab and put furigana on it (R6.3, D118).
31. As `sentences`, I want punctuation and whitespace left out of the words and an empty sentence to give no words, so that segments are only real words (R6.3).
32. As a developer, I want every other module to reach `parsing` only through `ParsingApi`, so that the Kuromoji dependency stays inside it (R6.4, D37).

## Implementation Decisions

- **Two modules, two APIs:** `normalization` and `parsing` follow the `vocabulary` template: one public interface plus its records in the module's base package, internals in the standard sub-packages (D7, D37). Neither has a controller or a repository in this phase. `ModularityTests` enforces the boundary (D9).
- **Who calls whom:** `parsing` uses `NormalizationApi` to test whether ASCII is valid romaji (R5.4 makes it the only entry point to the romaji tables). `normalization` depends on nothing. `search` composes the two in phase 03 (D10); neither module calls `search` or any data module.
- **Normalization is table-driven:** romaji, era and numeral rules are data tables in our own code, each with its own table test (D104). Romaji conversion produces a main kana spelling plus kana alternatives (D120) and reports input that isn't valid romaji as not convertible instead of partly converting it. Output is always hiragana, whatever the input's case (D122).
- **Era range:** Meiji to Reiwa, 元年 as year 1, years past an era's last year rejected (D109). A Gregorian year in an era change returns both era readings (D123).
- **Numeral range:** up to 兆, with mixed digit-kanji forms and 〇-style digits, no decimals (D109). Digits to kanji gives the standard positional form (2025 → 二千二十五).
- **Input type:** English, romaji or Japanese. Any kana or kanji makes input Japanese. ASCII in double quotes is English. Other ASCII is romaji when `NormalizationApi` can convert it, else English (D116). No name detection (D112).
- **Deinflection:** our own rule table: each rule maps an ending to an earlier ending, names its step and states the word class it applies to. Applying rules repeatedly gives every candidate dictionary form with its deinflection chain and assumed word class, shortest first, at most 5 steps (D105, D110, D119). The forms covered are exactly D110's list. Lexical keigo is out. Deinflection doesn't check the dictionary; `search` does that.
- **Sentence splitting:** Lucene's `lucene-analysis-kuromoji` with its bundled IPADIC, pinned to the Lucene line the ES 9.4 image uses (D117). Kuromoji's morphemes are merged into words: auxiliaries and て/た endings join the verb or adjective before them, and each word carries its surface, dictionary form and reading (D118). The tokenizer is built once and reused.
- **Build order:** step 1 of D101, so `search` (phase 03) is built on these two APIs.

## Testing Decisions

- **Seam:** `NormalizationApi` and `ParsingApi`, called directly from plain JUnit tests with no Spring context and no Docker, plus the existing `ModularityTests` for the module boundaries (D121). A good test is a table of input → expected output through the public API, never a test of a private table or rule. It misses Spring wiring, which the existing application-context test covers.
- **Fixtures:** inline parameterized tables (one per R row) of inputs and expected outputs, including each example in this doc's user stories. Kuromoji's bundled IPADIC; no seed data, Postgres or ES.
- **Checks:**
  - R5.1: `konnichiha`→こんにちは, `kan'i`→かんい, `gakkou`→がっこう, `tōkyō`→とうきょう, `zu`→ず with alternative づ, and `eat` not convertible.
  - R5.2: 令和7年 ↔ 2025, 平成元年 → 1989, 1989 → 昭和64年 and 平成元年, 平成40年 rejected.
  - R5.3: 二千二十五 ↔ 2025, 三億 → 300000000, 2万5千 → 25000, 二〇二五 → 2025, a decimal rejected.
  - R5.4: `ModularityTests` passes, and a table test exists for each normalization table.
  - R6.1: `eat`→English, `taberu`→romaji, `sake`→romaji, `"sake"`→English, `食べる`→Japanese.
  - R6.2: 食べられなかった → 食べる with potential + negative + past among the chains. 行かせられたくない → 行く with causative-passive + たい + negative. 食べる returns itself with an empty chain.
  - R6.3: 私は学生です → 私 / は / 学生 / です. 食べました → one word, dictionary form 食べる.
  - R6.4: `ModularityTests` passes, and only `ParsingApi` and its records are public.
- **Acceptance for the phase:** every R5 and R6 acceptance criterion passes in `./mvnw test`, and `ModularityTests` is green. These run without Docker, so passing rows go straight to `✅`.
- **Prior art:** `ModularityTests`. `NamesServiceTests` for a plain unit test of one module's logic.

## Out of Scope

- Public HTTP endpoints for normalization and parsing, and a converter page: S2.
- Running the search flow (detect → normalize → deinflect → modules), the `lang` parameter and kana-alternative fallback in search: phase 03 (R7.2, R7.7).
- Checking deinflection candidates against vocabulary and POS: phase 03 (R7.2, D119).
- Linking sentence words to vocab: phase 04 (R4.5). Furigana: phase 08 (R9).
- Japanese ES analyzers in the updater: phase 07 (R14.2, X2).
- Name detection: dropped (D112).
- Lexical keigo (召し上がる and the like) and decimals: outside D110 and D109.

## Further Notes

- The pom gains `lucene-analysis-kuromoji`. Check that its Lucene version doesn't clash with anything the Elasticsearch client pulls in.
- No Docker step in this phase.
