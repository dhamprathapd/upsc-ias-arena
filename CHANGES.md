# What changed in version 2.3 (current affairs in Tamil and English)

Folder name, file names, environment variables and database tables are the same as in version 2.2.
Nothing new has to be set up for this version.

## Changed

- **Current affairs in Tamil and in English.** The news function now also reads PIB Chennai's Tamil
  list of press releases. Every headline carries its language. A headline that is neither Tamil nor
  English is left out, as before.
- **The Current affairs page has a language choice: Tamil, English or both.** With both, each day
  lists the Tamil headlines first and the English ones after them. The choice is kept in the browser.
  Without a choice: English when the site is in English, Tamil and English otherwise. If the chosen
  language has no headline, the other one is shown and the page says so.
- **Home** shows Tamil headlines first in "Latest current affairs" when Tamil is part of the choice.

## Added

- **"Read in Tamil" link** next to each English press release (not for PDF notices). It opens the
  official page through Google Translate. The page says that this is a machine translation.

## Files in 2.3

Changed: `api/news.js` (Tamil source, language of each headline), `src/news.jsx` (language choice,
"Read in Tamil" link), `src/pages/News.jsx` (language chips, Tamil and English groups),
`src/pages/Home.jsx` (order of the headlines), `src/data/text.js` (6 new texts, 1 reworded),
`src/styles.css` (3 small rules), `scripts/check-news.mjs`, `scripts/check-text.mjs`, `README.md`,
`CHANGES.md`, `package.json` and `package-lock.json` (version 2.3.0 only).

New: none. Unchanged: everything else, including `supabase/schema.sql`, `vercel.json`, `.env.example`
and all study data.

# What changed in version 2.2 (sign-in first, English current affairs, AI coach)

Folder name, file names, `package.json` scripts and the existing environment variables are the same as before.

## Changed

- **Sign-in first.** Without sign-in every address shows only the sign-in page. After sign-in the
  page that was asked for opens. Guest mode is gone on the live site (the site still opens without
  sign-in when Supabase is not configured, for local preview). Progress made earlier without an
  account is offered as a copy after the first sign-in. Language, colours and text size can be
  chosen on the sign-in page: a language chosen there stays after sign-in, and after sign-out the
  page stays in the language that was in use.
- **Current affairs in English only.** PIB's English feed was answering in Hindi. The news function
  now reads PIB's English list of press releases first, then the feed, keeps only headlines written
  in English, and falls back to the News On AIR feed (English) when PIB gives none. Hindi headlines
  already stored are no longer shown. The daily call moved to about 23:00 India time so the day's
  full list is stored.
- **A clear message when the secret key is the wrong one.** If the key in
  `SUPABASE_SERVICE_ROLE_KEY` is really the public key, `/api/news` now says so in `dbError`.

## Added

- **AI coach** on the Analysis page (and a button on the test result page). It reads a person's
  scores by topic and recent tests and writes: what is going well, where marks are lost and why,
  a plan for the next 7 days, and one thing to remember. Needs one AI key in Vercel
  (`ANTHROPIC_API_KEY` or `GEMINI_API_KEY`), the secret key and the new table `ias_ai_use`
  (README, steps 1, 2 and 5). Only a signed-in person can use it, 3 times a day; only numbers and
  topic names are sent.

## Fixed (the 3 new bugs from the re-test report of 11 December 2026)

- NEW-1. The score box on Previous papers no longer saves while you type. Typing 250 used to leave
  25, and -70 used to leave -7, without a word. The score is now saved when you leave the box or
  press Enter. An impossible score is not saved: the earlier score comes back and a message says
  which score was refused and the allowed range. A possible score is also kept when you refresh
  or close the page while the cursor is still in the box.
- NEW-2. The language, colours and text-size switches size each button to its word, so the Tamil
  word for "Night" can no longer lose its last letter behind the next button. If the words do not
  fit on one line, the buttons go to a second line instead of overlapping.
- NEW-3. The current affairs page said "English" but showed Hindi headlines. See "Current affairs
  in English only" above.

## Files in 2.2

New: `api/coach.js`, `src/lib/coach.js`, `scripts/check-coach.mjs`.

Changed: `api/news.js` (English-only sources and filter, wrong-key message), `src/App.jsx`
(sign-in wall), `src/pages/Account.jsx` (sign-in page text), `src/pages/Analysis.jsx` (AI coach),
`src/pages/Quiz.jsx` (AI coach button on the result page), `src/pages/Papers.jsx` (score box),
`src/pages/News.jsx` and `src/news.jsx` (English-only), `src/data/text.js` (new texts in English
and Tamil, three unused texts removed), `src/styles.css` (switches, sign-in page, coach report),
`supabase/schema.sql` (new table `ias_ai_use`), `vercel.json` (time of the daily news call, 60
seconds for the coach function), `.env.example`, `package.json` (version 2.2.0, test script) and
`package-lock.json` (version number only, no package added or changed), `scripts/check-news.mjs`,
`scripts/check-text.mjs`, `README.md`, `CHANGES.md`.

Unchanged: everything else, including all study data (`src/data/syllabus.js`, `notes.js`,
`facts.js`, `tricks.js`, `mains.js`), `src/engine/`, the other pages, the other files in `src/lib/`,
`public/`, `index.html`, `vite.config.js`.

# What changed in version 2.1 (reading room)

- **Library page.** Add PDF files you downloaded yourself. They are kept in your browser and open
  without a connection. The site does not hold or hand out books.
- **Reader.** One page at a time, tinted to the site's paper colour by day and slate by night
  (or original colours), zoom, page number box, arrow keys. It reopens at the page you left.
- **Dictionary.** Double-click or select a word on the page, or type one. Meanings in English from
  Wiktionary; words already looked up work offline.
- **Reading progress.** Pages read (8 seconds on a page) and reading time per book, saved to the
  account, merged across devices, shown in the Library and Analysis, and as a "Pages read" column
  on the rank board for everyone.
- **Google Drive (optional).** Each person can connect their own Drive; their books are also saved
  in a folder named UPSC and can be fetched on another device. Needs `VITE_GOOGLE_CLIENT_ID`.

Files in 2.1. New: `src/pages/Library.jsx`, `src/pages/Reader.jsx`, `src/lib/shelf.js`,
`src/lib/dictionary.js`, `src/lib/drive.js`. Changed: `src/App.jsx` (menu, reader view),
`src/lib/progress.js` (reading record), `src/lib/board.js`, `src/pages/Rank.jsx`,
`src/pages/Analysis.jsx`, `src/data/text.js`, `src/styles.css`, `public/sw.js`, `vite.config.js`,
`package.json` and `package-lock.json` (adds `pdfjs-dist`), `supabase/schema.sql` (one new column),
`scripts/check-logic.mjs`, `scripts/check-text.mjs`, `README.md`, `.env.example`.

# What changed in version 2

Folder name, `package.json` scripts and the two existing environment variables are the same as before.

## Fixed (the 15 bugs from the test report)

1. Signing out no longer leaves one person's progress for the next person. Progress is kept per person and removed from the browser after a saved sign-out.
2. "Reset progress" now says exactly what it clears: the account on every device when signed in, this browser when not. Other devices cannot bring the old progress back.
3. A failed save is shown in the menu on every page and explained on the Account page, with "Try again".
4. A running test survives refresh, leaving the page and the Back button. A bar on every page leads back to it.
5. "Submit test" asks first and shows how many are answered, unanswered and marked for review.
6. Two devices merge their progress instead of overwriting each other. Changes from other devices are fetched when the tab is opened again.
7. Practice says how many questions a subject really has and gives exactly that many.
8. A test never asks about the same fact twice.
9. Test and Mains clocks follow real time, so a sleeping tab cannot slow them.
10. Phase dates are fixed from the plan start date. The plan start date can be changed.
11. Home and Plan show the same day from the same plan.
12. Every day of a study unit has a different job (read, notes, revise and test).
13. An imported question without a valid answer (A to D) is refused, with the reason and the row number.
14. A file that is not a list of questions gets a plain message.
15. Score boxes accept only possible scores (-66.67 to 200).

Also: everything is in Tamil in Tamil mode (including dates and the Account page), the menu no longer
wraps, "1 question" is singular, Mains answers save themselves, "forgot password" and email sign-in
links, imported papers can be deleted, every page has its own address, and the phone layout was tested.

## Added

- Learning path: a lesson or topic opens only after the one before it is passed with 80%. A fail
  shows where to improve and asks for a practice on the missed facts before the next try.
- Prelims study order starts with Polity, where the full lessons are.
- Memory shortcuts for every fact table and Polity lesson, shown in lessons, after answers and in results.
- "How many of the statements given above are correct?" questions (three statements), next to direct,
  reverse and two-statement questions. 800 questions from 202 facts.
- Mark for review in tests, with the usual question list. Keys: A to D, 1 to 4, arrows, J, K, M.
- Rank board with rank and percentage for everyone signed in (display names, never emails).
- Current affairs from PIB and UPSC (News On AIR as a backup), stored day by day, with a UPSC notice board on Home.
- Offline support: after the first visit the site opens and works without a connection.
- New look for long hours: low-glare day and night colours, three text sizes, self-hosted fonts.

## Files

New: `api/news.js`, `public/sw.js`, `src/ui.jsx`, `src/news.jsx`, `src/pages/` (13 files),
`src/lib/progress.js`, `src/lib/sync.js`, `src/lib/board.js`, `src/lib/pyq.js`, `src/engine/path.js`,
`src/engine/planner.js`, `src/engine/insight.js`, `src/data/text.js`, `src/data/tricks.js`,
`scripts/check-logic.mjs`, `scripts/check-news.mjs`, `scripts/check-text.mjs`, `CHANGES.md`.

Rewritten: `src/App.jsx`, `src/styles.css`, `src/engine/bank.js`, `src/lib/supabase.js`, `index.html`,
`src/main.jsx`, `README.md`, `supabase/schema.sql`.

Changed: `package.json` and `package-lock.json` (two font packages, test script), `vercel.json`
(daily news call, address rule), `vite.config.js` (file list for offline use), `.env.example`,
`src/data/syllabus.js` (Polity first, Tamil book lists), `src/data/facts.js` (one row key).

Unchanged: `src/data/notes.js`, `src/data/mains.js`, `src/engine/csat.js`, `src/engine/rng.js`,
`scripts/check-bank.mjs`, `public/pyq-template.json`, `.gitignore`.
