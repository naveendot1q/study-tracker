-- Study Tracker - Supabase schema
-- Run this once in your Supabase project: Dashboard -> SQL Editor -> New query
-- -> paste this whole file -> Run.

create extension if not exists pgcrypto;

-- ─────────────────────────────────────────────────────────────────────────
-- study_sessions: one row per finished stopwatch session
-- ─────────────────────────────────────────────────────────────────────────
create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject text not null default 'General',
  note text,
  started_at timestamptz not null,
  ended_at timestamptz not null,
  duration_seconds integer not null check (duration_seconds > 0),
  created_at timestamptz not null default now()
);

create index if not exists study_sessions_user_started_idx
  on public.study_sessions (user_id, started_at desc);

alter table public.study_sessions enable row level security;

drop policy if exists "select own sessions" on public.study_sessions;
create policy "select own sessions"
  on public.study_sessions for select
  using (auth.uid() = user_id);

drop policy if exists "insert own sessions" on public.study_sessions;
create policy "insert own sessions"
  on public.study_sessions for insert
  with check (auth.uid() = user_id);

drop policy if exists "update own sessions" on public.study_sessions;
create policy "update own sessions"
  on public.study_sessions for update
  using (auth.uid() = user_id);

drop policy if exists "delete own sessions" on public.study_sessions;
create policy "delete own sessions"
  on public.study_sessions for delete
  using (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────────────────
-- profiles: one row per user, for small per-user settings (daily goal)
-- ─────────────────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  daily_goal_minutes integer not null default 60,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "select own profile" on public.profiles;
create policy "select own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "insert own profile" on public.profiles;
create policy "insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "update own profile" on public.profiles;
create policy "update own profile"
  on public.profiles for update
  using (auth.uid() = id);
