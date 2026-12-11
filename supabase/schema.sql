-- Run once in Supabase > SQL Editor.
-- One row per user holding all progress (lessons done, scores, mistakes, mains answers).
create table if not exists public.ias_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.ias_progress enable row level security;

create policy "read own progress" on public.ias_progress
  for select using (auth.uid() = user_id);
create policy "insert own progress" on public.ias_progress
  for insert with check (auth.uid() = user_id);
create policy "update own progress" on public.ias_progress
  for update using (auth.uid() = user_id);
