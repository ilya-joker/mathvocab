# Lesson JSON format (MathVocab English course)

One file per lesson: `wNNx.json` (NN = week 01–40, x = a | b | c), `diag.json` for the diagnostic.
UTF-8 JSON, no comments. Russian for explanations/instructions, English for content.

```json
{
  "id": "w01a",
  "week": 1,
  "kind": "grammar",            // grammar (A) | vocab (B) | review (C) | test | diag
  "title": "Present Simple vs Present Continuous",
  "minutes": 35,
  "topic": "G:present-simple-cont", // default topic id for scored items (see topic ids below)
  "steps": [ ...step objects... ],
  "cards": [ ...cards added to the English spaced-repetition deck when the lesson is finished... ],
  "extra": ["Destination B2, Unit 1, ex. A–E, p. 8–10 (ключи p. 228)", "..."]
}
```

## Step types
Every step may have `"title"` (shown as heading), `"instruction"` (Russian, one line) and `"topic"` (overrides lesson topic for its items). Every item may also have `"topic"` and `"explain"` (Russian, 1–2 lines, shown after checking: why this answer).

1. **theory** — `{"type":"theory","title":"…","html":"<p>…</p>","examples":[{"en":"…","ru":"…"}],"traps":[{"wrong":"I am agree.","right":"I agree.","why":"…"}]}`
   `html` may use only `<p> <b> <i> <ul> <li> <table> <tr> <th> <td> <br>`. Explanations in Russian, short (≤ 200 words), with a form table where useful. 6–8 examples, at least 2 about teaching maths. 2–4 traps typical for Russian speakers.
2. **choose** — `{"type":"choose","items":[{"q":"She usually ___ the bus.","options":["takes","is taking"],"answer":0,"explain":"…"}]}` (`answer` = index). 6–10 items.
3. **gap** — `{"type":"gap","items":[{"q":"I ___ (live) here since 2019.","answers":["have lived","'ve lived"],"explain":"…"}]}`
   One `___` per item preferred. If an item has several `___`, `answers` is a list of lists, one per gap: `[["has been"],["is"]]`. List ALL acceptable answers (contractions are matched automatically: "have lived" also accepts "'ve lived", so either is enough). Base verb in brackets after the gap. 8–12 items.
4. **transform** (B2 First Part 4 style) — `{"type":"transform","items":[{"pre":"I started teaching here five years ago.","key":"BEEN","q":"I ___ five years.","answers":["have been teaching here for"],"explain":"…"}]}` 2–5 words incl. the key word. 5–6 items.
5. **translate** (RU→EN) — `{"type":"translate","items":[{"ru":"Я преподаю здесь уже пять лет.","answers":["I have been teaching here for five years.","I have taught here for five years."]}]}` Give 2–4 natural variants. Optional words in round brackets: `"I have been teaching (here) for five years."`. Numbers may be digits or words (both accepted). 6–8 items.
6. **order** — `{"type":"order","items":[{"answer":"How long have you been teaching maths?","ru":"Как долго вы преподаёте математику?"}]}` words are shuffled by the app. 4–6 items.
7. **vocab** — `{"type":"vocab","items":[{"term":"make progress","translation":"делать успехи","definition":"to improve or develop","examples":[{"en":"…","ru":"…"}],"note":"collocation: make (NOT do) progress"}]}` new words shown as cards with audio. 12–15 items. These are automatically also added to the deck (do not repeat them in `cards`).
8. **text** — `{"type":"text","title":"…","text":"paragraph\n\nparagraph","questions":[{"q":"…","options":["…","…","…"],"answer":1}]}` 250–350 words, B2, original text. Listen first (TTS), then read. 5 questions.
9. **dictation** — `{"type":"dictation","items":[{"en":"…"}]}` 2–4 sentences, 8–16 words each.
10. **speak** — `{"type":"speak","prompt":"…","plan":["…"],"phrases":["…"],"seconds":90}` not scored; the user records himself.
11. **write** — `{"type":"write","prompt":"…","min":140,"max":190,"checklist":["…"],"model":"model answer text"}` not scored.

## Cards (`cards`)
`{"term":"has been working","translation":"работает (уже какое-то время)","definition":"present perfect continuous: action from the past continuing now","examples":[{"en":"She has been working here since 2020.","ru":"Она работает здесь с 2020 года."}],"tags":["EN W01","Grammar"]}`
**The `term` must appear literally in every example** (the app's cloze mode cuts it out). Grammar cards: 6–10 per grammar lesson, a short real chunk (not a rule name). Every example needs `ru`. Tags: `"EN Wnn"` + `"Grammar"` | `"Vocab"` | `"Phrasal verbs"` | `"Teacher talk"`.

## Topic ids
Grammar B2: `G:present-simple-cont`, `G:present-perfect`, `G:narrative-tenses`, `G:used-to-would`, `G:future`, `G:future-perf-cont`, `G:questions`, `G:prepositions`, `G:articles`, `G:quantifiers`, `G:comparison`, `G:modals`, `G:modals-deduction`, `G:modal-perfect`, `G:conditionals`, `G:mixed-conditionals`, `G:wish`, `G:passive`, `G:causative`, `G:gerund-infinitive`, `G:reported-speech`, `G:reporting-verbs`, `G:relative-clauses`, `G:participle-clauses`, `G:linkers`, `G:inversion`, `G:emphasis`.
B1 flashbacks: `B1:questions`, `B1:past-simple`, `B1:present-perfect`, `B1:past-cont`, `B1:pres-cont-future`, `B1:first-cond`, `B1:articles`, `B1:quantity`, `B1:comparatives`, `B1:modals`, `B1:second-cond`, `B1:past-perfect`, `B1:passive`, `B1:reported-speech`, `B1:relative-clauses`, `B1:verb-patterns`, `B1:prepositions`, `B1:pronouns`.
Vocabulary: `V:<topic>` e.g. `V:education`, `V:science-tech`, `V:travel`, `V:phrasal-verbs`. Reading/listening: `R:reading`, `L:dictation`.

## Rules
- All exercises and texts are ORIGINAL (do not copy book exercises); reference book pages only in `extra`.
- Natural, correct British-or-American-neutral English. Every answer must be unambiguous; if two forms are both correct, list both.
- Roughly 40% of example/exercise sentences about school, maths lessons, students, explaining, homework; the rest general life.
- Explanations target typical Russian-speaker errors.
- Lesson must fit 30–40 minutes.

## Audio (live voice) and index
- After adding lessons: `python3 -I make_index.py <static>/course/index.json <static>/course` (regenerates the 40-week index; ready = file exists).
- Audio: Kokoro TTS (kokoro-onnx, voice af_heart; model files from github.com/thewh1teagle/kokoro-onnx releases "model-files-v1.0") → `python -I gen_audio.py <static>/course <static>/audio` creates `<sha1(norm text)[:16]>.ogg` (opus 32k) for every sentence/term/paragraph the lesson can speak + `audio/index.json`. Only new texts are generated. The app falls back to Windows TTS when no file exists.

## 1.9.0 additions
- **transform** steps may have `"example": {"pre","key","q","answer","full","note"}` — a worked example shown above the items in «Как делать — пример» (otherwise a generic FOR example is shown).
- **translate** items: always write `"explain"` (why this tense/word; typical trap). If the learner has a Gemini/Claude key, the app also asks the AI to check translations that don't match the reference (one request per step) and shows its corrections + «why».
- **write** steps: the checklist is sent to the AI checker as criteria («Проверить текст» button).
- **«Работа над ошибками»**: wrong items (choose/gap/transform/translate/order, not diag) are kept in localStorage `mv_course_mistakes`; practice mixes up to 8 of them with items from `static/course/practice.json` (bank by topic, built by `practice_bank.py`) and, if still short, items from other lessons with the same topic. When adding new grammar topics, add 10–14 bank items for them in `practice_bank.py`.
- `"extra"` (book references) is now only a collapsed note at the end of the lesson.
- 1.9.1 audio: `gen_audio.py` also voices `practice.json` and step `example.full`; extra sentences shown in code (voice test, generic transform example) live in `tools/course/extra_texts.txt` — pass it as the 3rd argument. Translate answers are spoken without optional brackets (`plainAns` = first variant of expandOptional), and gen_audio records all variants.
