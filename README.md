# Uplore English

English for the whole family, part of [Uplore](https://getuplore.github.io/). Pip is the mascot.

**Live site:** https://getuplore.github.io/english/ (GitHub Pages from `main`).

## How it fits with Uplore

- **Sign-in and learners** come from the Uplore home page (same web address, shared storage `pipmaths.v1` and `pipmaths.session`). English opens straight into the learner chosen on Uplore; with no sign-in or no chosen learner it goes back to Uplore.
- **English progress** is kept per learner in `uplore.english.v1` on the device and backed up to the Supabase table `English_schema.progress` (one row per learner).
- **Grown-ups** (learners, country, sound, family account) are on the Uplore home page, with an Admin button beside them for admin accounts. English settings (behind the grown-ups sum) has Progress, Reset English progress and a link to Grown-ups.

## Supabase (once)

1. SQL Editor → paste `supabase/setup.sql` → Run.
2. Project Settings → Data API → Exposed schemas: add `English_schema` (next to `Math_schema`).

Until then English still works, and progress stays on the device.

## Building

The page loads one packed file, `js/app.js` (older iPads too). After changing anything in `js/` or `css/app.css`:

```
./build.sh
```

## How it's organised

- `content/skills.json`: the lessons (track, level, question maker, settings, "Learn first" intro).
- `js/content/words.js`: word bank with pictures, sound groups, tricky words, rhymes, picture words, stories (all original).
- `js/content/generators.js`: question makers (fresh questions every time, each with a hint and the answer), and `paper` for practice tests.
- `js/content/explainers.js`: Little Learners' phonics "Learn first" introductions.
- `js/content/learn.js`: "Learn first" for every lesson from Grade 2 up (`learn_explore.js` for Grades 2–8, `learn_advanced.js` for Grades 5–12, Adults and tests, helpers in `learn_kit.js`). Each one teaches the rule, shows examples, and ends with a question to try before practice.
- `js/content/explore.js` + `explore_data.js`: Grades 2–8 question makers and data.
- `js/content/advanced.js` + `advanced_data.js`: multiple-choice sets (each answer comes with the reason), harder reading passages and extra hands-on data for Grades 5–12 and Adults.
- `js/engine/`: lesson player (hints, worked answers, mastery, stickers) and activity templates (choose, blend, spell, story, sort, pairs, fix, punctuate).
- `js/core/`: storage, account and sync, country spelling (British for India, UK and Canada; American for the USA), sounds and voice, drawings (Pip, mouth pictures for letter sounds).

## Lessons (150)

**Little Learners, JK to Grade 1 (33):** letter sounds in six groups (s a t p · i n m d · g o c k · e u r h ck · b f l j · v w x y z qu) with mouth pictures, first sounds, blending, spelling, tricky words, rhymes, picture words (animals, food, colours, body, clothes, home, travel) and six short stories with questions.

**Explorers, Grades 2 to 8 (63):** spelling (vowel teams, silent letters, plurals, endings, sound-alike and commonly confused words, tricky spellings), grammar and punctuation (nouns to colons and semicolons, tenses, apostrophes, speech marks, passive, reported speech, conditionals), vocabulary (opposites, synonyms, prefixes, words in context, idioms, word families, formal and informal), reading passages, building and joining sentences, figurative language (similes, metaphors, alliteration, onomatopoeia, personification, hyperbole) and writing (paragraphs, linking words, persuasive techniques, formal letters).

**Achievers, Grades 9 to 12 (34):** clauses, relative clauses, tricky agreement, comma splices, dashes and hyphens, modal verbs, parallel structure, dangling modifiers, the subjunctive, I/me and who/whom, advanced proofreading; Latin and Greek roots, connotation, commonly confused words, academic and advanced vocabulary, tone words; tone and mood, poetry terms, irony and symbolism, rhetoric (ethos, pathos, logos); bias and reliable sources and four longer passages; concise writing, thesis statements, summarising, essay structure; -able/-ible spellings; combining and varying sentences.

**Adults (14):** workplace emails, polite requests, clear English for global teams, phrasal verbs, make/do/take/have, meetings and calls, job interviews, fewer/less and lie/lay, articles, present perfect or past simple, words and their prepositions, business vocabulary, a workplace notice and an IELTS-style passage.

**Practice tests (6):** mixed papers for Grades 2–3, 4–5, 6–8, 9–10, 11–12 and a Workplace English check (20–25 questions each).

**Hands-on activities** are mixed into many lessons: sort words into boxes (drag, or tap then tap a box), match pairs, spot and fix a mistake, and punctuate a sentence.

Little Learners see phonics first; older learners see their own tracks first and start at their own grade (Adults see Workplace English first), with phonics still available.

The device voice says whole words only; letter sounds are taught with the letter, a mouth picture and example words.

## Tests

`python3 tests/flows_english.py` (needs Python Playwright, Chrome, and clones of `getuplore.github.io` and `maths` next to this repo). It uses a stand-in for Supabase.
