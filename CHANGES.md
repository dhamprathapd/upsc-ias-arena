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
