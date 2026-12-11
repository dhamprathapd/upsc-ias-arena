# IAS Arena

A study site for the UPSC Civil Services Examination 2028, in English and Tamil: a daily plan,
lessons with memory shortcuts, topic tests that open the next topic only when passed, practice,
mock tests, Mains answer writing, a reading room for your own PDF books, current affairs and a rank board.

It is a React + Vite site for Vercel. Sign-in and saved progress use Supabase. Without Supabase it
still works in guest mode (progress is kept in the browser only).

## Putting this version online

1. Replace the files in your GitHub repository with this folder and push. Vercel builds it by itself.
2. Do the one-time setup below. Until you do, the site still works: only the rank board and the
   day-by-day news store wait for it.

## One-time setup for this version

### 1. Supabase: add the new tables

Supabase > SQL Editor > New query. Paste all of `supabase/schema.sql` and choose Run.
It adds the rank board table (with its "pages read" column) and the news table. It is safe to run
more than once and it does not touch your existing progress table or its data. If you ran an
earlier copy of this file, run it again: it only adds what is missing.

### 2. Vercel: one secret key, so headlines can be stored day by day

Vercel > your project > Settings > Environment Variables. Add:

| Name | Value |
| --- | --- |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase > Project Settings > API keys: the `service_role` key (or a new `sb_secret_...` key) |

Then Deployments > Redeploy.

**Never give this key a name that starts with `VITE_`.** Names starting with `VITE_` are copied
into the public site. This key can read and write your whole database, so it must stay on the
server. Only the news function (`api/news.js`) uses it.

The two variables you already have stay as they are: `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` (if your project shows a "publishable" key instead of an anon key, the
name `VITE_SUPABASE_PUBLISHABLE_KEY` also works).

Without the secret key the site shows the latest headlines but does not keep earlier days.

### 3. Supabase: let other people sign in

Supabase > Authentication > URL Configuration:

- **Site URL**: your site address, for example `https://upsc-ias-arena.vercel.app`
- **Redirect URLs**: add the same address

The links in sign-up, sign-in-link and reset-password emails go to the Site URL. If it is wrong,
those links open the wrong place.

Supabase's built-in email sender is meant for trying things out. It sends only to the email
addresses of your own project team, and only 2 emails an hour. For other people, choose one:

- **Set up your own email sender** (Authentication > Emails > SMTP Settings; in some versions of the
  dashboard it is under Project Settings > Authentication) with a service such as
  Resend, Brevo or SendGrid. Everything then works: sign-up confirmation, "forgot password" and
  sign-in links.
- **Or turn off "Confirm email"** (Authentication > Sign In / Providers > Email). People can then
  create an account and use it at once with email and password. "Forgot password" and sign-in links
  still need an email sender, so they will not arrive until you set one up.

### 4. Optional: each person's own Google Drive "UPSC" folder

The reading room works without this: books are kept in the reader's browser. With it, a person can
connect their own Google Drive, their books are also saved in a folder named UPSC there, and they
can open them on another device. The site asks Google only for access to files it created itself.

1. Open console.cloud.google.com, create a project (any name).
2. APIs & Services > Library: search "Google Drive API" and choose Enable.
3. APIs & Services > OAuth consent screen (also shown as "Google Auth Platform"): choose External,
   give the app a name and your email. Under scopes (Data Access) add `.../auth/drive.file`.
   While the app is in "Testing", only the test users you list (up to 100) can connect. To let
   anyone connect, choose "Publish app" on that page.
4. APIs & Services > Credentials > Create credentials > OAuth client ID > Web application.
   Under "Authorized JavaScript origins" add your site address, for example
   `https://upsc-ias-arena.vercel.app` (no slash at the end).
5. Copy the Client ID. In Vercel > Settings > Environment Variables add `VITE_GOOGLE_CLIENT_ID`
   with that value, then redeploy. A client ID is not a secret, so the `VITE_` name is right here.

This part was tested against a stand-in for Google, not against Google itself. If "Connect Google
Drive" does not work after these steps, the message in the browser console says why.

## What you will see when something is not set up

| Message on the site | What to do |
| --- | --- |
| "Not saved to your account yet", and the Account page says the progress table is missing | Run `supabase/schema.sql` |
| "The rank board is not set up yet" | Run `supabase/schema.sql` |
| The rank board has no "Pages read" column | Run `supabase/schema.sql` again (it adds the column) |
| "Google Drive is not set up on this site yet" | Optional step 4 |
| "Showing the latest headlines only. Day-by-day storage is not switched on yet." | Add the secret key in Vercel and redeploy |
| "Headlines could not be loaded" on the live site | The news sources did not answer. Open the page again later |
| Sign-up or reset emails do not arrive | See step 3 |

Progress is never lost while a save fails: it stays in the browser and is sent when saving works again.

## How the parts work

**Progress and accounts.** Each person's progress is kept separately in the browser and in their own
row of `ias_progress`. A save reads the account copy, merges it with the browser copy and writes the
result, and the write only goes through if no other device wrote in between. Two devices, or a phone
that was offline for a day, therefore add to each other and never overwrite each other. Signing out
removes that person's copy from the browser once it is safely in the account.

**Learning path.** Inside each paper, topics open in order. A lesson or topic is finished by scoring
80% or more in its test (`PASS` in `src/engine/path.js`). After a failed test, a short practice on
the missed facts must be finished before the test opens again.

**Daily plan.** Worked out from the plan start date, the Prelims date and the optional subject, so
Home and Plan always show the same thing. Change the dates on the Plan page.

**Current affairs.** `api/news.js` reads the Press Information Bureau (PIB) and UPSC feeds and keeps
only each headline and its link (about 300 bytes a row, rows older than 120 days are deleted, so the
table stays around 1 to 2 MB). If PIB gives no headlines, the News On AIR national feed is read
instead. The answer is cached for 30 minutes, and `vercel.json` also calls the function once a day
so a day without visitors is still stored. Feeds are listed at the top of `api/news.js`.

To see what the function gets, open `https://your-site/api/news` in the browser: `feeds` shows
whether each source answered. If PIB never answers, one thing to try is Vercel > Settings >
Functions > Function Region = Mumbai (bom1), then redeploy, so that the request comes from India.
This has not been tested; until PIB answers, the News On AIR headlines are shown.

**Rank board.** Each signed-in person has one row in `ias_board`: a display name (never the email),
points, answers and topic tests passed. Points are 1 for every right answer and 10 for every topic
test passed. Scores are worked out in each person's browser, so the board is for motivation among
people you trust, not a secure competition.

**Reading room.** On the Library page a person adds PDF files they downloaded themselves (NCERT
textbooks are free on ncert.nic.in and in the ePathshala app). The files are kept in that person's
browser, and in their own Google Drive if they connect it. The site never stores or hands out
anybody's books. The reader tints the page to the site's paper colour by day and slate by night,
remembers the page, and has a dictionary (meanings in English, from Wiktionary). A page counts as
read after 8 seconds on screen; reading time stops after 5 minutes without movement. Pages read and
time are saved with the rest of the progress and shown on the rank board.

**Offline.** `public/sw.js` keeps the site's own files in the browser, so the site opens with a weak
connection or none. After you deploy a new version, people get it on their next refresh. The PDF
reader is a large file, so it is kept from the first time the Library is used on a device.

## Working on it

```
npm install
npm run dev      # local preview (sign-in needs a .env file, see .env.example; headlines need the live site)
npm test         # checks questions, saving, planner, news reader, texts and colours
npm run build
```

| Path | What is in it |
| --- | --- |
| `src/data/syllabus.js` | Papers, topics, study points, book lists |
| `src/data/notes.js` | Lessons (Polity so far) |
| `src/data/facts.js` | Fact tables. Questions are generated from these |
| `src/data/tricks.js` | Memory shortcuts for facts and lessons |
| `src/data/mains.js` | Mains questions and key points |
| `src/data/text.js` | Every interface text in English and Tamil |
| `src/engine/` | Question builder, test picker, learning path, planner, weak-topic analysis |
| `src/lib/` | Progress and merging, saving to the account, rank board, import checks, book shelf, dictionary, Google Drive |
| `src/pages/` | One file per page |
| `src/styles.css` | Colours (day and night), type and layout |
| `api/news.js` | The news function |
| `public/sw.js` | Offline support |
| `supabase/schema.sql` | Database tables and access rules |

To add questions, add rows to a table in `facts.js` (or a new table) and run `npm test`. Each fact
is asked four ways: direct, reverse, a two-statement question and a "how many of the above are
correct" question.

## What it does not do

- Full lessons exist for Polity only. Other subjects have study points, fact tables, shortcuts and tests.
- Questions are generated from the fact tables. Official previous-year papers are not included:
  download them from upsc.gov.in and record your score on the Previous papers page, or import your
  own typed copy with `public/pyq-template.json`.
- Current affairs are headlines with links to the official pages, not summaries or notes.
- Mains answers are checked by you against key points. Nothing grades them automatically.
- NCERT textbooks are not included, hosted or linked. NCERT's terms do not allow other sites to hold
  or redistribute them, so each reader adds their own downloaded copy.
- The dictionary gives English meanings only (no Tamil meanings yet).
