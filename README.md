# IAS Arena – UPSC CSE 2028

Syllabus-based learning, practice and test site for the UPSC Civil Services Examination.
React + Vite, deployed on Vercel, English + Tamil, optional Supabase login.

## What is inside

| Section | What it does |
|---|---|
| Learn | Full syllabus map: Prelims GS I, CSAT, Mains GS 1 to 4, Essay, optional subject slot. Each topic has what to study, sources, quick-revision tables and a "studied" tick. |
| Practice | Topic or subject practice with an explanation after every answer. Wrong answers go to "my mistakes" until answered correctly. |
| Tests | Prelims GS I mocks (100 / 50 / 20 questions) and CSAT mocks with timer, question palette and UPSC negative marking (one-third). |
| Previous papers | Link to the official UPSC papers, a year-wise score tracker (2013 to 2026) for GS Paper I and CSAT, and an importer that turns a JSON file of questions into a timed test (template: `public/pyq-template.json`). |
| Mains | Answer writing with word counter and stopwatch, then key points for self-evaluation. Six essay topics. |
| Plan 2028 | Daily planner from today to the Prelims date: what to study, what to re-read (3, 14 and 45 days later), daily test, mistakes re-test, CSAT, Mains writing and a Sunday mock, each with a tick box. Countdown and four study phases calculated from today to your Prelims date. |
| Analysis | Subject-wise accuracy, weakest subject, test history. |

## Run locally

```
npm install
npm run dev
npm test      # checks every generated question
```

## Deploy on Vercel

1. Push this folder to a GitHub repository (or run `vercel` inside it).
2. In Vercel choose "Add New Project" and import the repository. Framework: Vite (detected automatically).
3. Deploy. The site works at once in guest mode.

## Turn on Supabase login

1. Create a Supabase project (you can reuse the TNPSC Arena project).
2. Open SQL Editor and run `supabase/schema.sql`.
3. In Vercel > Project > Settings > Environment Variables add
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Supabase > Project Settings > API).
4. Redeploy. The Account page now shows sign in / create account, and progress follows the user across devices.

## Adding content

- `src/data/facts.js`: add a row to a table, or a new table. Every row automatically becomes a direct question, a reverse question and a UPSC-style statement question, in both languages.
- `src/data/notes.js`: lessons shown inside a Learn topic (Polity is complete: 15 lessons).
- `src/data/syllabus.js`: syllabus topics, study points and sources.
- `src/data/mains.js`: Mains questions with key points, and essay topics.
- `src/engine/csat.js`: CSAT question generators.

## Known limits of this version

- No previous year questions are bundled. Download the papers from upsc.gov.in, or import them with the template.
- The question bank is a starter bank (static GK facts). It does not yet cover every sub-topic, and it has no current affairs questions.
- CSAT has numeracy, reasoning and data questions only. Comprehension passages are not included.
- The optional subject page only stores your choice; no optional syllabus content yet.
- UPSC Prelims papers are printed in English and Hindi only. Tamil here is a learning aid; Mains can be written in Tamil.
