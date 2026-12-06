# 06: Deinflection: the rest of D110

**What to build:** Extend the deinflection rule table to the rest of D110. The remaining verb classes are する and 来る, plus i- and na-adjectives. The remaining forms are volitional, imperative, the ば and たら conditionals, and ている/てる. Lexical keigo stays out.

**Blocked by:** 05

**Covers:** R6.2 [する, 来る, i/na-adjectives, volitional, imperative, ば/たら, ている/てる]

**Status:** `🟡` in progress (branch `phase/02-normalization-and-parsing-t06`)

- [x] しなかった → する, and こなかった and 来なかった → 来る, each with negative + past
- [x] 高くなかった → 高い (negative + past), and 静かだった → 静か (past)
- [x] 食べよう, 食べろ, 食べれば, 食べたら and 食べている / 食べてる each give 食べる with the right step name
- [x] 行けば and 行こう give 行く (godan forms of the same steps)
- [x] A table test covers every D110 form through `ParsingApi` only
