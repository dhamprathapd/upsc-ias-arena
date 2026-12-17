-- IAS Arena database. Run this whole file once in Supabase > SQL Editor > New query > Run.
-- It is safe to run again: it only adds what is missing. No table, row or rule that exists is changed.

-- 1. PROGRESS: one row per user holding all their progress.
create table if not exists public.ias_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.ias_progress enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'ias_progress' and policyname = 'read own progress') then
    create policy "read own progress" on public.ias_progress for select using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'ias_progress' and policyname = 'insert own progress') then
    create policy "insert own progress" on public.ias_progress for insert with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'ias_progress' and policyname = 'update own progress') then
    create policy "update own progress" on public.ias_progress for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;
end $$;

-- 2. RANK BOARD: one small row per user (a display name and five totals, never the email).
-- Every signed-in user can read the board; each user can write only their own row.
create table if not exists public.ias_board (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 24),
  points integer not null default 0 check (points >= 0),
  answered integer not null default 0 check (answered >= 0),
  correct integer not null default 0 check (correct >= 0 and correct <= answered),
  mastered integer not null default 0 check (mastered >= 0 and mastered <= 1000),
  updated_at timestamptz not null default now()
);
-- added in version 2.1: pages read in the reading room
alter table public.ias_board add column if not exists pages integer not null default 0;
create index if not exists ias_board_points_idx on public.ias_board (points desc, updated_at);
alter table public.ias_board enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'ias_board' and policyname = 'read the board') then
    create policy "read the board" on public.ias_board for select to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'ias_board' and policyname = 'insert own board row') then
    create policy "insert own board row" on public.ias_board for insert to authenticated with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'ias_board' and policyname = 'update own board row') then
    create policy "update own board row" on public.ias_board for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;
end $$;

-- 3. CURRENT AFFAIRS: one short row per headline (day, kind, headline, link). No article text.
-- About 300 bytes a row. The site deletes rows older than 120 days, so the table stays around 1 to 2 MB.
-- It has no access rules on purpose: only the site's own news function, which uses the secret key, can read or write it.
create table if not exists public.ias_news (
  id bigint generated always as identity primary key,
  d date not null,                                       -- the day the headline was first seen (India time)
  k text not null check (k in ('ca', 'upsc')),           -- ca = current affairs, upsc = UPSC notice
  t text not null check (char_length(t) <= 240),         -- headline
  u text not null unique check (char_length(u) <= 500)   -- link to the official page
);
create index if not exists ias_news_d_idx on public.ias_news (d desc);
alter table public.ias_news enable row level security;

-- 4. AI COACH: how many analyses each person asked for on each day (India time), so the AI key cannot be overused.
-- It has no access rules on purpose: only the site's own coach function, which uses the secret key, can read or write it.
create table if not exists public.ias_ai_use (
  user_id uuid not null references auth.users (id) on delete cascade,
  d date not null,
  n integer not null default 0,
  primary key (user_id, d)
);
alter table public.ias_ai_use enable row level security;
