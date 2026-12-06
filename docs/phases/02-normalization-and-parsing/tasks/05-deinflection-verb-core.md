# 05: Deinflection: verb core

**What to build:** `ParsingApi` deinflects a word with our own rule table (D105). Each rule maps an ending to an earlier ending, names its step, and states the word class it applies to. Applying rules repeatedly gives every candidate dictionary form, each with its deinflection chain and assumed word class, shortest chain first, at most 5 steps (D119). This slice covers godan and ichidan verbs through negative, past, te, ます, potential, passive, causative, causative-passive and たい (D110). It works on kana-only input too.

**Blocked by:** 04

**Covers:** R6.2 [godan + ichidan core forms]

**Status:** `🟡` in progress (branch `phase/02-normalization-and-parsing-t05`)

- [ ] R6.2's criterion holds: 食べられなかった → 食べる with potential + negative + past among the candidates, and 行かせられたくない → 行く with causative-passive + たい + negative
- [ ] 食べられなかった also lists 食べる with passive + negative + past, and the candidates are shortest chain first
- [ ] 食べる returns itself with an empty chain, and たべなかった → たべる (negative + past)
- [ ] No chain is longer than 5 steps
- [ ] A table test runs through `ParsingApi` only
