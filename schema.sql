-- ==============================================================================
-- Onyx Tracker — Database Schema for Supabase
-- ==============================================================================
-- Run this script in the Supabase SQL Editor (https://supabase.com/dashboard/project/_/sql)
-- ==============================================================================

-- 1. Create tasks table
create table if not exists public.tasks (
  id text primary key,
  numeric_id bigint not null,
  title text not null,
  description text default '',
  status text not null check (status in ('todo', 'in_progress', 'review', 'done')),
  priority text not null check (priority in ('low', 'medium', 'high', 'urgent')),
  tags text[] default '{}'::text[],
  creator_name text not null,
  creator_role text not null check (creator_role in ('admin', 'developer')),
  assignee_name text,
  assignee_role text check (assignee_role is null or assignee_role in ('admin', 'developer')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  due_date timestamptz,
  release_url text,
  activity jsonb not null default '[]'::jsonb
);

alter table public.tasks add column if not exists due_date timestamptz;

-- 2. Create users credentials table
create table if not exists public.users (
  username text primary key,
  password text,
  role text not null default 'developer' check (role in ('admin', 'developer')),
  telegram_chat_id text
);

alter table public.users add column if not exists telegram_chat_id text;

-- Seed initial allowed users
insert into public.users (username, password, role) values
  ('NetzRoute', null, 'admin'),
  ('Avrin', null, 'developer'),
  ('Kirik', null, 'developer')
on conflict (username) do nothing;

-- 3. Create indexes for performance
create index if not exists idx_tasks_numeric_id on public.tasks (numeric_id desc);
create index if not exists idx_tasks_status on public.tasks (status);
create index if not exists idx_tasks_priority on public.tasks (priority);
create index if not exists idx_tasks_updated_at on public.tasks (updated_at desc);

-- 4. Grant table permissions to anon & authenticated roles
grant usage on schema public to anon, authenticated;
grant all on table public.tasks to anon, authenticated;
grant all on table public.users to anon, authenticated;
grant all on all sequences in schema public to anon, authenticated;

-- 5. Enable Row Level Security (RLS)
alter table public.tasks enable row level security;
alter table public.users enable row level security;

-- 6. Create policy for team collaboration
drop policy if exists "Allow team collaboration for anon key" on public.tasks;
create policy "Allow team collaboration for anon key"
on public.tasks for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow user auth for anon key" on public.users;
create policy "Allow user auth for anon key"
on public.users for all to anon, authenticated using (true) with check (true);

-- 7. Enable Realtime Replication
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'tasks'
  ) then
    alter publication supabase_realtime add table public.tasks;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'users'
  ) then
    alter publication supabase_realtime add table public.users;
  end if;
end;
$$;

-- 8. Storage bucket for screenshots & attachments
insert into storage.buckets (id, name, public)
values ('attachments', 'attachments', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read attachments" on storage.objects;
create policy "Public read attachments"
on storage.objects for select to anon, authenticated
using (bucket_id = 'attachments');

drop policy if exists "Public upload attachments" on storage.objects;
create policy "Public upload attachments"
on storage.objects for insert to anon, authenticated
with check (bucket_id = 'attachments');

-- 9. One-time Telegram Bot authentication sessions
create table if not exists public.telegram_auth_sessions (
  token text primary key,
  status text not null default 'pending' check (status in ('pending', 'approved', 'used', 'expired')),
  username text,
  role text check (role is null or role in ('admin', 'developer')),
  telegram_chat_id text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

grant all on table public.telegram_auth_sessions to anon, authenticated;
alter table public.telegram_auth_sessions enable row level security;

drop policy if exists "Allow telegram auth sessions for anon key" on public.telegram_auth_sessions;
create policy "Allow telegram auth sessions for anon key"
on public.telegram_auth_sessions for all to anon, authenticated using (true) with check (true);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'telegram_auth_sessions'
  ) then
    alter publication supabase_realtime add table public.telegram_auth_sessions;
  end if;
end;
$$;
