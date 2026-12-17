# IAS Arena

A study site for the UPSC Civil Services Examination 2028, in English and Tamil: a daily plan,
lessons with memory shortcuts, topic tests that open the next topic only when passed, practice,
mock tests, Mains answer writing, a reading room for your own PDF books, current affairs in Tamil and English,
a rank board and an AI coach that reads a person's results and writes a 7-day plan.

It is a React + Vite site for Vercel. Sign-in and saved progress use Supabase.

**From version 2.2 the site opens only after a person signs in.** Without sign-in, every address
shows the sign-in page and nothing else. (If the two `VITE_SUPABASE_...` variables are missing,
there is no sign-in to ask for, so the site opens as a local preview with progress kept in the browser.)

## Putting this version online

1. Replace the files in your GitHub repository with this folder and push. Vercel builds it by itself.
2. Do the one-time setup below. Steps 1, 2 and 5 were new or changed in version 2.2.
   Version 2.3 (Tamil current affairs) needs no new setup.

## One-time setup for this version

### 1. Supabase: run the tables file again

Supabase > SQL Editor > New query. Paste all of `supabase/schema.sql` and choose Run.
Version 2.2 adds one small table, `ias_ai_use`, which counts how many AI analyses each person asked
for each day. The file is safe to run more than once and it does not touch your existing tables or data.

### 2. Vercel: the secret key (check this one, it is wrong on the live site today)

Vercel > your project > Settings > Environment Variables:

| Name | Value |
| --- | --- |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase > Project Settings > API keys: the `service_role` key, or a new **secret** key that starts with `sb_secret_` |

Then Deployments > Redeploy.

On 11 December 2026 the live site answered `"stored": false` with a "row-level security" error.
That is what happens when this variable holds the **public** key (the anon key, or a key that starts
with `sb_publishable_`) instead of the secret one. Copy the secret key again and redeploy.

How to check: open `https://your-site/api/news` in the browser. It must say `"stored": true`.
If it says `"stored": false`, the line `dbError` next to it says why.

**Never give this key a name that starts with `VITE_`.** Names starting with `VITE_` are copied
into the public site. This key can read and write your whole database, so it must stay on the
server. Only the news function (`api/news.js`) and the AI coach function (`api/coach.js`) use it.

The two variables you already have stay as they are: `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` (if your project shows a "publishable" key instead of an anon key, the
name `VITE_SUPABASE_PUBLISHABLE_KEY` also works).

### 3. Supabase: let other people sign in, and decide who may join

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

**Who may join.** As delivered, anyone who opens the site can create an account with "Create an
account" and then use it. The site has no built-in user names or passwords. If only people you
choose should get in, switch off new sign-ups in Supabase (Authentication > Sign In / Providers >
"Allow new users to sign up"; the wording can differ a little between dashboard versions) and add
each person yourself under Authentication > Users > Add user.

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

### 5. The AI coach: one AI key

The AI coach is on the Analysis page. It reads a person's scores and writes where they lose marks
and a plan for the next 7 days. It needs an account with an AI service. Choose **one**:

| Service | Where to get the key | Name in Vercel |
| --- | --- | --- |
| Claude (Anthropic) | Claude Console (platform.claude.com) > API keys | `ANTHROPIC_API_KEY` |
| Gemini (Google) | Google AI Studio (aistudio.google.com) > Get API key | `GEMINI_API_KEY` |

Add the key in Vercel > Settings > Environment Variables, then Deployments > Redeploy.
**Do not put `VITE_` in front of the name.** If both keys are set, Claude is used.

The coach also needs steps 1 and 2 (the `ias_ai_use` table and the real secret key). Until all
three are done, the Analysis page says what is missing and no AI call is made.

Both services have their own prices and limits: check them on their sites before you add a key.
Each analysis is one short call. To keep the cost small, a person can ask for 3 analyses a day.

Optional variables:

| Name | What it does |
| --- | --- |
| `AI_DAILY_LIMIT` | Analyses one person may ask for in a day (1 to 50, default 3) |
| `AI_MODEL` | Another model name. The defaults are `claude-haiku-5-5` and `gemini-3.5-flash` |
| `ANTHROPIC_WORKSPACE_ID` | Claude only: needed if your key belongs to the whole organization and Claude asks for a workspace |

What is sent to the AI service: numbers (answers, right answers, test scores, days left) and the
names of this site's own topics. A person's name, email, sign-in and typed text are never sent.

The two AI services were not called from here: the coach was tested with stand-ins that answer in
the form their documentation describes. If the coach does not answer on the live site, see the table below.

## What you will see when something is not set up

| Message on the site | What to do |
| --- | --- |
| "Not saved to your account yet", and the Account page says the progress table is missing | Run `supabase/schema.sql` |
| "The rank board is not set up yet" | Run `supabase/schema.sql` |
| The rank board has no "Pages read" column | Run `supabase/schema.sql` again (it adds the column) |
| "Google Drive is not set up on this site yet" | Optional step 4 |
| "Showing the latest headlines only. Day-by-day storage is not switched on yet." | Step 2: put the real secret key in Vercel and redeploy |
| `/api/news` says `"stored": false` with a "row-level security" error | Step 2: the variable holds the public key, not the secret key |
| "Headlines could not be loaded" on the live site | The news sources did not answer. Open the page again later |
| "There are no Tamil headlines for these days, so the English ones are shown." | PIB's Tamil page gave nothing or did not answer. Open `/api/news` and read the line for `pibta` |
| "The AI coach is not set up on this site yet." | Step 5: add an AI key in Vercel and redeploy |
| "The AI coach cannot count its daily use yet." | Steps 1 and 2: run `supabase/schema.sql` again and check the secret key |
| "The coach could not answer just now." every time | Vercel > your project > Logs: the line that starts with `[coach]` ends with the reason (list below) |
| "Sign out and sign in again to use the AI coach." | The sign-in has run out. Do as it says |
| Sign-up or reset emails do not arrive | See step 3 |

Reasons in the `[coach]` log line: `http_401` or `http_403` = the AI service refused the key;
`http_404` = it does not know the model name (set `AI_MODEL` to a model your account has);
`http_429` = your AI account's own limit or free quota is used up; `timeout` = no answer in time;
`unreadable` = the answer was not in the expected form (try again).

Progress is never lost while a save fails: it stays in the browser and is sent when saving works again.

## How the parts work

**Sign-in first.** `src/App.jsx` shows only the sign-in page until a person is signed in, at every
address. After sign-in the page they asked for opens. The language, colour and text-size switches
work on the sign-in page too: a language chosen there stays after sign-in (unless the person chose
another one later on another device), and after sign-out the page stays in the language that was in
use. This check runs in the browser: it keeps the site's pages closed to
people without an account, but the study text is still inside the site's public files, so it is
not a lock against someone who downloads those files on purpose. Accounts, progress, the rank board
and the AI coach are protected on the server by Supabase.

**Progress and accounts.** Each person's progress is kept separately in the browser and in their own
row of `ias_progress`. A save reads the account copy, merges it with the browser copy and writes the
result, and the write only goes through if no other device wrote in between. Two devices, or a phone
that was offline for a day, therefore add to each other and never overwrite each other. Signing out
removes that person's copy from the browser once it is safely in the account. Progress made in a
browser before version 2.2 without an account is offered as a copy after the first sign-in.

**Learning path.** Inside each paper, topics open in order. A lesson or topic is finished by scoring
80% or more in its test (`PASS` in `src/engine/path.js`). After a failed test, a short practice on
the missed facts must be finished before the test opens again.

**Daily plan.** Worked out from the plan start date, the Prelims date and the optional subject, so
Home and Plan always show the same thing. Change the dates on the Plan page.

**Current affairs (Tamil and English).** `api/news.js` reads the Press Information Bureau (PIB) in
Tamil and in English, and UPSC, and keeps only each headline and its link (rows older than 120 days
are deleted, so the table stays at a few MB). Tamil headlines come from PIB Chennai's Tamil list of
press releases, English ones from PIB's English list. PIB puts out fewer releases in Tamil than in
English, so the Tamil list is the shorter one. A headline is kept only if it is written in the
language its source is meant to give: in December 2026 PIB's English feed was answering in Hindi,
so anything that is neither Tamil nor English is left out. If PIB gives no English headline at all,
the News On AIR national feed (English) is shown instead. Headlines in other languages stored by an
earlier version are not shown and leave the table by themselves after 120 days. The answer is cached
for 30 minutes, and `vercel.json` also calls the function once a day at about 23:00 India time, so
a day without visitors is still stored. Sources are listed at the top of `api/news.js`. The table
`ias_news` did not change: the language of a headline is read from its letters.

On the Current affairs page the reader chooses Tamil, English or both. The choice is kept in that
browser; without a choice the page shows English when the site is in English, and Tamil and English
otherwise. With Tamil or both, each English press release also has a "Read in Tamil" link. It opens
the official page through Google Translate, so it is Google's machine translation, not the site's
own. PDF notices have no such link.

To see what the function gets, open `https://your-site/api/news` in the browser: `feeds` shows for
each source (`pib`, `pibta` for Tamil, `upsc`, `air`) whether it answered, how many headlines were
kept and how many were left out as not English (`notEnglish`) or not Tamil (`notTamil`). If PIB
never answers, one thing to try is Vercel > Settings > Functions > Function Region = Mumbai (bom1),
then redeploy, so that the request comes from India. This has not been tested; until PIB answers,
the News On AIR headlines are shown in English and the page says that there are no Tamil headlines.

**AI coach.** The Analysis page sends a person's numbers to `api/coach.js`. The function checks the
person's sign-in with Supabase, counts the try in `ias_ai_use` (India time, 3 a day), asks the AI
model, and sends back a short report: what is going well, where marks are lost and why, a plan for
7 days and one thing to remember. The count is written before the AI is called and given back if
the AI fails. The last report is kept in the person's browser. It is written by an AI model and
can be wrong; the page says so.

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
connection or none for a person who is already signed in. After you deploy a new version, people get
it on their next refresh. The PDF reader is a large file, so it is kept from the first time the
Library is used on a device.

## Working on it

```
npm install
npm run dev      # local preview (sign-in needs a .env file, see .env.example; headlines and the AI coach need the live site)
npm test         # checks questions, saving, planner, news reader, AI coach function, texts and colours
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
| `src/lib/` | Progress and merging, saving to the account, rank board, import checks, book shelf, dictionary, Google Drive, AI coach (`coach.js`) |
| `src/pages/` | One file per page |
| `src/App.jsx` | Menu, addresses and the sign-in wall |
| `src/styles.css` | Colours (day and night), type and layout |
| `api/news.js` | The news function |
| `api/coach.js` | The AI coach function |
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
- Current affairs are headlines with links to the official pages, not summaries or notes. Tamil
  headlines come from PIB only: UPSC notices and News On AIR are in English. "Read in Tamil" is
  Google's machine translation. Neither the Tamil source nor those links could be tested from here
  against the live services.
- The AI coach reads numbers only. It does not read Mains answers, and nothing grades them
  automatically: you check them against the key points yourself.
- The sign-in wall is checked in the browser (see "Sign-in first" above). It is not a paywall.
- NCERT textbooks are not included, hosted or linked. NCERT's terms do not allow other sites to hold
  or redistribute them, so each reader adds their own downloaded copy.
- The dictionary gives English meanings only (no Tamil meanings yet).
