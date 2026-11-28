import { Task } from '../../types';

export const INITIAL_TASKS: Task[] = [
  {
    id: 'TASK-1',
    numeric_id: 1,
    title: 'Реализовать двухрежимную синхронизацию (Local & Supabase Realtime)',
    description: `### Архитектура синхронизации
Необходимо поддержать работу приложения в двух режимах:
- **Cloud Sync:** Supabase с real-time вебсокетами
- **Local Fallback:** \`localStorage\` с возможностью экспорта/импорта JSON

\`\`\`typescript
interface StorageAdapter {
  mode: 'local' | 'supabase';
  getTasks(): Promise<Task[]>;
  subscribe(cb: (tasks: Task[]) => void): () => void;
}
\`\`\`

#### Чек-лист:
- [x] Написать LocalStorageAdapter
- [x] Написать SupabaseAdapter с подпиской на postgres_changes
- [x] Добавить модальное окно настроек подключения
`,
    status: 'done',
    priority: 'high',
    tags: ['Architecture', 'Frontend', 'Supabase'],
    creator_name: 'azotik',
    creator_role: 'admin',
    assignee_name: 'azotik',
    assignee_role: 'admin',
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
    updated_at: new Date(Date.now() - 3600000 * 5).toISOString(),
    completed_at: new Date(Date.now() - 3600000 * 5).toISOString(),
    release_url: 'https://github.com/azotik/OnyxTracker/releases/tag/v1.0.0',
    activity: [
      {
        id: 'act-1-1',
        type: 'system',
        author_name: 'azotik',
        author_role: 'admin',
        content: 'создал задачу',
        created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
      },
      {
        id: 'act-1-2',
        type: 'system',
        author_name: 'azotik',
        author_role: 'admin',
        content: 'взял задачу в работу',
        created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
      {
        id: 'act-1-3',
        type: 'comment',
        author_name: 'azotik',
        author_role: 'admin',
        content: 'Слой адаптеров полностью готов. Вся типизация вынесена в `types.ts`.',
        created_at: new Date(Date.now() - 3600000 * 6).toISOString(),
      },
      {
        id: 'act-1-4',
        type: 'system',
        author_name: 'azotik',
        author_role: 'admin',
        content: 'прикрепил ссылку на релиз и завершил задачу',
        created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
      },
    ],
  },
  {
    id: 'TASK-2',
    numeric_id: 2,
    title: 'Разработать Telegram-бота для уведомлений о новых релизах',
    description: `### Описание интеграции
Бот должен отправлять в приватный чат команды сообщение при переходе любой задачи в статус **Review / Ready** или прикреплении ссылки на релиз.

**Формат сообщения:**
> 🚀 **Новый релиз готов к проверке!**
> **Задача:** [TASK-2] Разработка бота
> **Исполнитель:** @alex_dev
> **Ссылка:** https://github.com/org/repo/pull/42

#### Задачи:
- Настроить webhook или polling
- Форматировать Markdown-сообщения
- Добавить кнопки быстрого перехода к веб-трекеру
`,
    status: 'review',
    priority: 'urgent',
    tags: ['Bot', 'Backend', 'Telegram'],
    creator_name: 'azotik',
    creator_role: 'admin',
    assignee_name: 'alex_dev',
    assignee_role: 'developer',
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    updated_at: new Date(Date.now() - 3600000 * 2).toISOString(),
    completed_at: new Date(Date.now() - 3600000 * 2).toISOString(),
    release_url: 'https://github.com/org/onyx-tg-bot/pull/12',
    activity: [
      {
        id: 'act-2-1',
        type: 'system',
        author_name: 'azotik',
        author_role: 'admin',
        content: 'создал задачу и назначил alex_dev',
        created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
      {
        id: 'act-2-2',
        type: 'comment',
        author_name: 'alex_dev',
        author_role: 'developer',
        content: 'Взял в работу. Сделал базовый обработчик вебхуков на FastAPI.',
        created_at: new Date(Date.now() - 86400000 * 1).toISOString(),
      },
      {
        id: 'act-2-3',
        type: 'system',
        author_name: 'alex_dev',
        author_role: 'developer',
        content: 'прикрепил ссылку на релиз и отправил на проверку',
        created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
      },
    ],
  },
  {
    id: 'TASK-3',
    numeric_id: 3,
    title: 'Оптимизировать производительность фильтрации и поиска задач',
    description: `### Проблема
При большом количестве задач (100+) поиск по заголовку и тегам не должен вызывать микрофризы интерфейса.

#### План оптимизации:
1. Использовать мемоизацию фильтрации через \`useMemo\`
2. Добавить горячие клавиши: \`/\` или \`Ctrl+K\` для быстрого фокуса в строку поиска
3. Подсвечивать совпадения по тексту
`,
    status: 'in_progress',
    priority: 'medium',
    tags: ['Frontend', 'Performance'],
    creator_name: 'azotik',
    creator_role: 'admin',
    assignee_name: 'dmitry_fe',
    assignee_role: 'developer',
    created_at: new Date(Date.now() - 86400000).toISOString(),
    updated_at: new Date(Date.now() - 1800000).toISOString(),
    completed_at: null,
    release_url: null,
    activity: [
      {
        id: 'act-3-1',
        type: 'system',
        author_name: 'azotik',
        author_role: 'admin',
        content: 'создал задачу',
        created_at: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: 'act-3-2',
        type: 'system',
        author_name: 'dmitry_fe',
        author_role: 'developer',
        content: 'взял задачу в работу',
        created_at: new Date(Date.now() - 1800000).toISOString(),
      },
      {
        id: 'act-3-3',
        type: 'comment',
        author_name: 'dmitry_fe',
        author_role: 'developer',
        content: 'Начал профилирование рендеров в React DevTools. Скоро выкачу PR.',
        created_at: new Date(Date.now() - 900000).toISOString(),
      },
    ],
  },
  {
    id: 'TASK-4',
    numeric_id: 4,
    title: 'Подготовить schema.sql и RLS-политики для Supabase',
    description: `Создать чистый SQL-скрипт для быстрого развёртывания таблицы \`tasks\` в Supabase с поддержкой Realtime:

\`\`\`sql
create table if not exists tasks (
  id text primary key,
  numeric_id int not null,
  title text not null,
  description text default '',
  status text not null,
  priority text not null,
  tags text[] default '{}',
  creator_name text not null,
  creator_role text not null,
  assignee_name text,
  assignee_role text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  completed_at timestamptz,
  release_url text,
  activity jsonb default '[]'::jsonb
);
\`\`\`
`,
    status: 'todo',
    priority: 'high',
    tags: ['Database', 'Supabase', 'DevOps'],
    creator_name: 'azotik',
    creator_role: 'admin',
    assignee_name: null,
    assignee_role: null,
    created_at: new Date(Date.now() - 3600000 * 12).toISOString(),
    updated_at: new Date(Date.now() - 3600000 * 12).toISOString(),
    completed_at: null,
    release_url: null,
    activity: [
      {
        id: 'act-4-1',
        type: 'system',
        author_name: 'azotik',
        author_role: 'admin',
        content: 'создал задачу',
        created_at: new Date(Date.now() - 3600000 * 12).toISOString(),
      },
    ],
  },
  {
    id: 'TASK-5',
    numeric_id: 5,
    title: 'Разработать плагин интеграции с CI/CD (GitHub Actions)',
    description: `Написать GitHub Actions workflow для автоматической сборки проекта и деплоя на **GitHub Pages** при каждом пуше в ветку \`main\`.

Проверить:
- Корректность сборки без ошибок TypeScript
- Публикацию статики с \`base: './'\`
`,
    status: 'todo',
    priority: 'low',
    tags: ['Plugin', 'CI/CD', 'GitHub'],
    creator_name: 'azotik',
    creator_role: 'admin',
    assignee_name: null,
    assignee_role: null,
    created_at: new Date(Date.now() - 3600000 * 4).toISOString(),
    updated_at: new Date(Date.now() - 3600000 * 4).toISOString(),
    completed_at: null,
    release_url: null,
    activity: [
      {
        id: 'act-5-1',
        type: 'system',
        author_name: 'azotik',
        author_role: 'admin',
        content: 'создал задачу',
        created_at: new Date(Date.now() - 3600000 * 4).toISOString(),
      },
    ],
  },
];
