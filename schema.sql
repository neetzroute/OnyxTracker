-- ==============================================================================
-- Onyx Tracker — Database Schema for Supabase
-- ==============================================================================
-- Run this script in the Supabase SQL Editor (https://supabase.com/dashboard/project/_/sql)
-- to create the tasks table, configure Row Level Security (RLS), and enable Realtime sync.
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
  release_url text,
  activity jsonb not null default '[]'::jsonb
);

-- 2. Create indexes for performance
create index if not exists idx_tasks_numeric_id on public.tasks (numeric_id desc);
create index if not exists idx_tasks_status on public.tasks (status);
create index if not exists idx_tasks_priority on public.tasks (priority);
create index if not exists idx_tasks_updated_at on public.tasks (updated_at desc);

-- 3. Enable Row Level Security (RLS)
alter table public.tasks enable row level security;

-- 4. Create policy for open anonymous collaboration (team client access)
drop policy if exists "Allow team collaboration for anon key" on public.tasks;
create policy "Allow team collaboration for anon key"
on public.tasks
for all
to anon, authenticated
using (true)
with check (true);

-- 5. Enable Realtime Replication
-- This broadcasts changes (insert, update, delete) to all connected clients instantly.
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
end;
$$;

-- 6. Insert initial seed tasks
insert into public.tasks (
  id,
  numeric_id,
  title,
  description,
  status,
  priority,
  tags,
  creator_name,
  creator_role,
  assignee_name,
  assignee_role,
  created_at,
  updated_at,
  completed_at,
  release_url,
  activity
) values
(
  'TASK-1',
  1,
  'Реализовать двухрежимную синхронизацию (Local & Supabase Realtime)',
  '### Архитектура синхронизации\nНеобходимо поддержать работу приложения в двух режимах:\n- **Cloud Sync:** Supabase с real-time вебсокетами\n- **Local Fallback:** `localStorage` с возможностью экспорта/импорта JSON',
  'done',
  'high',
  array['Architecture', 'Frontend', 'Supabase'],
  'azotik',
  'admin',
  'azotik',
  'admin',
  now() - interval '3 days',
  now() - interval '5 hours',
  now() - interval '5 hours',
  'https://github.com/azotik/OnyxTracker/releases/tag/v1.0.0',
  '[{"id": "act-1", "type": "system", "author_name": "azotik", "author_role": "admin", "content": "создал задачу", "created_at": "2026-11-25T14:00:00Z"}, {"id": "act-2", "type": "system", "author_name": "azotik", "author_role": "admin", "content": "прикрепил ссылку на релиз и завершил задачу", "created_at": "2026-11-28T14:00:00Z"}]'::jsonb
),
(
  'TASK-2',
  2,
  'Разработать Telegram-бота для уведомлений о новых релизах',
  '### Описание интеграции\nБот должен отправлять в приватный чат команды сообщение при переходе любой задачи в статус **Review / Ready** или прикреплении ссылки на релиз.',
  'review',
  'urgent',
  array['Bot', 'Backend', 'Telegram'],
  'azotik',
  'admin',
  'alex_dev',
  'developer',
  now() - interval '2 days',
  now() - interval '2 hours',
  now() - interval '2 hours',
  'https://github.com/org/onyx-tg-bot/pull/12',
  '[{"id": "act-3", "type": "system", "author_name": "alex_dev", "author_role": "developer", "content": "прикрепил ссылку на релиз и отправил на проверку", "created_at": "2026-11-28T16:00:00Z"}]'::jsonb
),
(
  'TASK-3',
  3,
  'Оптимизировать производительность фильтрации и поиска задач',
  '### План оптимизации:\n1. Использовать мемоизацию фильтрации через `useMemo`\n2. Добавить горячие клавиши: `/` или `Ctrl+K` для быстрого фокуса в строку поиска',
  'in_progress',
  'medium',
  array['Frontend', 'Performance'],
  'azotik',
  'admin',
  'dmitry_fe',
  'developer',
  now() - interval '1 day',
  now() - interval '30 minutes',
  null,
  null,
  '[{"id": "act-4", "type": "system", "author_name": "dmitry_fe", "author_role": "developer", "content": "взял задачу в работу", "created_at": "2026-11-28T18:00:00Z"}]'::jsonb
)
on conflict (id) do nothing;
