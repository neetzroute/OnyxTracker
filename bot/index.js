import { Bot } from 'grammy';
import { createClient } from '@supabase/supabase-js';
import WebSocket from 'ws';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from .env
dotenv.config({ path: path.join(__dirname, '.env') });

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://txabnyyvoazhavawltek.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
const SITE_URL = process.env.SITE_URL || 'https://neetzroute.github.io/OnyxTracker/';

if (!BOT_TOKEN) {
  console.error('❌ Ошибка: Переменная TELEGRAM_BOT_TOKEN не задана в bot/.env');
  console.error('Создайте файл bot/.env по образцу bot/.env.example и укажите токен от @BotFather.');
  process.exit(1);
}

if (!SUPABASE_KEY) {
  console.error('❌ Ошибка: Переменная SUPABASE_ANON_KEY или SUPABASE_SERVICE_ROLE_KEY не задана в bot/.env');
  process.exit(1);
}

// Bindings file for persistent storage
const BINDINGS_FILE = path.join(__dirname, 'bindings.json');

function loadBindings() {
  try {
    if (fs.existsSync(BINDINGS_FILE)) {
      return JSON.parse(fs.readFileSync(BINDINGS_FILE, 'utf-8'));
    }
  } catch (e) {
    console.error('Ошибка чтения bindings.json:', e);
  }
  return {}; // { username: chatId }
}

function saveBindings(bindings) {
  try {
    fs.writeFileSync(BINDINGS_FILE, JSON.stringify(bindings, null, 2), 'utf-8');
  } catch (e) {
    console.error('Ошибка записи bindings.json:', e);
  }
}

let userBindings = loadBindings();

// Supabase client (with WebSocket support for all Node.js versions 18+)
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  realtime: {
    transport: WebSocket,
  },
});

// Helper to resolve Chat ID by username (checks memory cache + Supabase fallback)
async function getChatIdForUser(username) {
  if (!username) return null;
  const canonical = Object.keys(userBindings).find(
    (name) => name.toLowerCase() === username.trim().toLowerCase()
  );
  if (canonical && userBindings[canonical]) {
    return userBindings[canonical];
  }

  // Fallback to DB if user bound in DB or another instance
  try {
    const { data } = await supabase
      .from('users')
      .select('telegram_chat_id, username')
      .ilike('username', username.trim())
      .maybeSingle();

    if (data && data.telegram_chat_id) {
      const chatId = Number(data.telegram_chat_id);
      userBindings[data.username] = chatId;
      saveBindings(userBindings);
      return chatId;
    }
  } catch {}

  return null;
}

// Telegram message sender with automatic Markdown error fallback to plain text
async function sendTelegramMessage(chatId, markdownText, plainFallback) {
  try {
    await bot.api.sendMessage(chatId, markdownText, {
      parse_mode: 'Markdown',
      disable_web_page_preview: true,
    });
    return true;
  } catch (err) {
    try {
      await bot.api.sendMessage(chatId, plainFallback || markdownText.replace(/[*_`\[\]()]/g, ''), {
        disable_web_page_preview: true,
      });
      return true;
    } catch (innerErr) {
      console.error(`[BOT] ❌ Ошибка отправки сообщения в Telegram (chatId: ${chatId}):`, innerErr.message);
      return false;
    }
  }
}

// Telegram Bot instance (supports custom API root or reverse proxy if needed)
const clientConfig = {};
if (process.env.TELEGRAM_API_ROOT) {
  clientConfig.apiRoot = process.env.TELEGRAM_API_ROOT;
}

const bot = new Bot(BOT_TOKEN, {
  client: clientConfig,
});

const PRIORITY_LABELS = {
  urgent: '🔥 Срочно',
  high: '⚡ Высокий',
  medium: '🟡 Средний',
  low: '⚪ Низкий',
};

const STATUS_LABELS = {
  todo: '📋 К выполнению',
  in_progress: '⏳ В работе',
  review: '🔍 На проверке',
  done: '✅ Завершено',
};

// Sync bindings with Supabase users table on startup
async function syncBindingsFromCloud() {
  try {
    const { data, error } = await supabase.from('users').select('username, telegram_chat_id');
    if (!error && data) {
      let updated = false;
      for (const row of data) {
        if (row.telegram_chat_id && row.username) {
          const canonical = row.username.trim();
          if (userBindings[canonical] !== Number(row.telegram_chat_id)) {
            userBindings[canonical] = Number(row.telegram_chat_id);
            updated = true;
          }
        }
      }
      if (updated) {
        saveBindings(userBindings);
      }
    }
  } catch (err) {
    // If telegram_chat_id column does not exist yet, local bindings.json handles it cleanly
  }
}

// Bot Command: /start
bot.command('start', async (ctx) => {
  const currentUsername = Object.keys(userBindings).find((u) => userBindings[u] === ctx.chat.id);

  let message = `👋 *Привет! Я бот системы Onyx Tracker.*\n\n`;
  message += `Я буду моментально присылать тебе уведомления, когда для тебя создадут или назначат задачу в трекере.\n\n`;

  if (currentUsername) {
    message += `✅ Сейчас ты привязан как: *${currentUsername}*\n\n`;
    message += `Команды:\n`;
    message += `• /tasks — посмотреть твои активные задачи\n`;
    message += `• /bind <логин> <пароль> — сменить привязку аккаунта\n`;
    message += `• /unbind — отвязать Telegram от аккаунта`;
  } else {
    message += `👉 *Чтобы привязать свой аккаунт, отправь команду:*\n`;
    message += `\`/bind <логин> <пароль>\`\n\n`;
    message += `_Пример:_\n\`/bind Avrin mypass123\`\n\n`;
    message += `🔒 _Для безопасности бот сразу удалит твоё сообщение с паролем из чата._`;
  }

  await ctx.reply(message, { parse_mode: 'Markdown' });
});

// Bot Command: /bind <username> <password>
bot.command('bind', async (ctx) => {
  // Try to delete user message with password for privacy
  try {
    await ctx.deleteMessage();
  } catch {}

  const rawArgs = ctx.match?.trim();
  if (!rawArgs) {
    return ctx.reply('⚠️ Пожалуйста, укажите логин и пароль.\nФормат: `/bind <логин> <пароль>`\nПример: `/bind Avrin 12345`', {
      parse_mode: 'Markdown',
    });
  }

  const parts = rawArgs.split(/\s+/);
  if (parts.length < 2) {
    return ctx.reply('⚠️ Вы не указали пароль!\nФормат: `/bind <логин> <пароль>`\nПример: `/bind Avrin 12345`', {
      parse_mode: 'Markdown',
    });
  }

  const inputUsername = parts[0].trim();
  const inputPassword = parts.slice(1).join(' ').trim();

  try {
    const { data: userRow, error } = await supabase
      .from('users')
      .select('username, password, role')
      .ilike('username', inputUsername)
      .maybeSingle();

    if (error || !userRow || !userRow.password || userRow.password !== inputPassword) {
      return ctx.reply('❌ *Неверный логин или пароль!*', {
        parse_mode: 'Markdown',
      });
    }

    const canonical = userRow.username;
    userBindings[canonical] = ctx.chat.id;
    saveBindings(userBindings);

    // Save to Supabase users table if telegram_chat_id column exists
    try {
      await supabase
        .from('users')
        .update({ telegram_chat_id: String(ctx.chat.id) })
        .eq('username', canonical);
    } catch {}

    await ctx.reply(
      `🎉 *Аккаунт успешно подтверждён и привязан!*\n\n👤 Пользователь: *${canonical}*\n🔒 Доступ подтверждён (сообщение с паролем удалено для безопасности)\n💬 Telegram ID: \`${ctx.chat.id}\`\n\nТеперь при появлении или назначении новой задачи для тебя сюда моментально придёт уведомление!`,
      { parse_mode: 'Markdown' }
    );
  } catch (err) {
    console.error('Ошибка привязки:', err);
    await ctx.reply(`❌ Произошла ошибка при проверке учетных данных: ${err.message}`);
  }
});

// Bot Command: /unbind
bot.command('unbind', async (ctx) => {
  const boundUsernames = Object.keys(userBindings).filter((u) => userBindings[u] === ctx.chat.id);

  if (boundUsernames.length === 0) {
    return ctx.reply('У вас нет привязанных аккаунтов.');
  }

  for (const u of boundUsernames) {
    delete userBindings[u];
  }
  saveBindings(userBindings);

  await ctx.reply(`Успешно отвязано. Чтобы привязать снова, напишите \`/bind <логин>\``, {
    parse_mode: 'Markdown',
  });
});

// Bot Command: /tasks
bot.command('tasks', async (ctx) => {
  const currentUsername = Object.keys(userBindings).find((u) => userBindings[u] === ctx.chat.id);

  if (!currentUsername) {
    return ctx.reply('Сначала привяжите свой аккаунт через команду `/bind <логин>`', {
      parse_mode: 'Markdown',
    });
  }

  try {
    const { data: tasks, error } = await supabase
      .from('tasks')
      .select('*')
      .ilike('assignee_name', currentUsername)
      .neq('status', 'done')
      .order('numeric_id', { ascending: false });

    if (error || !tasks || tasks.length === 0) {
      return ctx.reply(`🏖 У вас нет активных задач в Onyx Tracker! Все выполнено.`);
    }

    let text = `📋 *Активные задачи для ${currentUsername}* (${tasks.length}):\n\n`;

    tasks.forEach((t) => {
      const p = PRIORITY_LABELS[t.priority] || t.priority;
      const s = STATUS_LABELS[t.status] || t.status;
      text += `• *TASK-${t.numeric_id}*: ${t.title}\n`;
      text += `  └ ${s} | ${p}\n`;
    });

    text += `\n🔗 [Открыть доску в браузере](${SITE_URL})`;

    await ctx.reply(text, { parse_mode: 'Markdown', disable_web_page_preview: true });
  } catch (err) {
    await ctx.reply('Ошибка получения задач из базы.');
  }
});

// Notification dispatcher for task assignment / status change
async function notifyAssignee(task, reason = 'new') {
  if (!task || !task.assignee_name) return;

  const chatId = await getChatIdForUser(task.assignee_name);
  if (!chatId) {
    console.log(`[BOT] Пользователь ${task.assignee_name} не привязал Telegram. Пропускаем.`);
    return;
  }

  const priorityLabel = PRIORITY_LABELS[task.priority] || task.priority;
  const statusLabel = STATUS_LABELS[task.status] || task.status;
  const tagsStr = task.tags && task.tags.length > 0 ? task.tags.map((t) => `#${t}`).join(' ') : '—';

  let titleText = '🚀 *Новая задача в разработке!*';
  if (reason === 'reassigned') {
    titleText = '⚡ *Вам передали задачу!*';
  } else if (reason === 'status') {
    titleText = '🔄 *Статус задачи обновлен!*';
  }

  const descSnippet = task.description
    ? `_${task.description.slice(0, 150)}${task.description.length > 150 ? '...' : ''}_\n`
    : '';

  const message = `${titleText}\n
📌 *TASK-${task.numeric_id}: ${task.title}*
${descSnippet}⚡ *Приоритет:* ${priorityLabel}
🎯 *Статус:* ${statusLabel}
👤 *Поставил:* ${task.creator_name || 'Тимлид'}
🏷 *Теги:* ${tagsStr}

🔗 [Открыть в Onyx Tracker](${SITE_URL})`;

  const plainFallback = `${titleText.replace(/[*_]/g, '')}\n
📌 TASK-${task.numeric_id}: ${task.title}
${task.description ? task.description.slice(0, 150) + '\n' : ''}⚡ Приоритет: ${priorityLabel}
🎯 Статус: ${statusLabel}
👤 Поставил: ${task.creator_name || 'Тимлид'}
🏷 Теги: ${tagsStr}

Сайт: ${SITE_URL}`;

  const success = await sendTelegramMessage(chatId, message, plainFallback);
  if (success) {
    console.log(`[BOT] ✅ Уведомление по TASK-${task.numeric_id} успешно отправлено для ${task.assignee_name}`);
  }
}

// Notification dispatcher for new comments in a task
async function notifyComment(task, comment, recipientUsername) {
  const chatId = await getChatIdForUser(recipientUsername);
  if (!chatId) {
    console.log(`[BOT] Пользователь ${recipientUsername} не привязал Telegram. Пропускаем уведомление о комментарии.`);
    return;
  }

  const commentText = (comment.content || '').trim();
  const truncated = commentText.length > 300 ? commentText.slice(0, 300) + '...' : commentText;
  const author = comment.author_name || 'Участник';

  const message = `💬 *Новое сообщение в вашей задаче!*\n\n` +
    `📌 *TASK-${task.numeric_id}: ${task.title}*\n` +
    `👤 *${author}:*\n` +
    `_${truncated}_\n\n` +
    `🔗 [Открыть обсуждение](${SITE_URL})`;

  const plainFallback = `💬 Новое сообщение в вашей задаче!\n\n` +
    `📌 TASK-${task.numeric_id}: ${task.title}\n` +
    `👤 ${author}:\n` +
    `${truncated}\n\n` +
    `Сайт: ${SITE_URL}`;

  const success = await sendTelegramMessage(chatId, message, plainFallback);
  if (success) {
    console.log(`[BOT] 💬 Уведомление о комментарии в TASK-${task.numeric_id} отправлено для ${recipientUsername}`);
  }
}

// Route comment notification to appropriate recipients (assignee and/or creator)
async function handleCommentNotification(task, comment) {
  const author = (comment.author_name || '').trim().toLowerCase();
  const assignee = (task.assignee_name || '').trim();
  const creator = (task.creator_name || '').trim();

  const recipients = new Set();

  // Notify assignee if someone else wrote
  if (assignee && assignee.toLowerCase() !== author) {
    recipients.add(assignee);
  }

  // Notify creator if someone else wrote and creator != assignee
  if (creator && creator.toLowerCase() !== author) {
    const alreadyIn = Array.from(recipients).some((r) => r.toLowerCase() === creator.toLowerCase());
    if (!alreadyIn) {
      recipients.add(creator);
    }
  }

  for (const recipient of recipients) {
    await notifyComment(task, comment, recipient);
  }
}

function extractActivityId(item) {
  return item.id || `${item.author_name}-${item.created_at || ''}-${item.content?.slice(0, 20)}`;
}

// Track seen task state in memory to avoid duplicate alerts:
// taskId -> { assignee, status, seenActivityIds: Set<string> }
const processedTasks = new Map();

async function setupRealtimeListener() {
  console.log('[BOT] Запуск прослушивания Supabase Realtime...');

  // Pre-load recent active tasks
  try {
    const { data: initialTasks } = await supabase
      .from('tasks')
      .select('id, numeric_id, title, status, priority, assignee_name, creator_name, description, tags, activity')
      .order('updated_at', { ascending: false })
      .limit(100);

    if (initialTasks) {
      initialTasks.forEach((t) => {
        const activities = Array.isArray(t.activity) ? t.activity : [];
        processedTasks.set(t.id, {
          assignee: t.assignee_name,
          status: t.status,
          seenActivityIds: new Set(activities.map(extractActivityId)),
        });
      });
      console.log(`[BOT] Загружено ${initialTasks.length} актуальных задач в кэш`);
    }
  } catch (e) {
    console.error('[BOT] Ошибка инициализации кэша:', e);
  }

  // Subscribe to real-time events on tasks table
  supabase
    .channel('bot-tasks-listener')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'tasks' },
      async (payload) => {
        try {
          if (payload.eventType === 'INSERT') {
            const task = payload.new;
            console.log(`[REALTIME] Создана новая задача TASK-${task.numeric_id}: "${task.title}"`);
            const activities = Array.isArray(task.activity) ? task.activity : [];
            processedTasks.set(task.id, {
              assignee: task.assignee_name,
              status: task.status,
              seenActivityIds: new Set(activities.map(extractActivityId)),
            });

            if (task.assignee_name) {
              await notifyAssignee(task, 'new');
            }
          } else if (payload.eventType === 'UPDATE') {
            const task = payload.new;
            const prev = processedTasks.get(task.id);

            const isNewAssignee = task.assignee_name && (!prev || prev.assignee !== task.assignee_name);
            const isStatusChangedToWork =
              task.assignee_name &&
              prev &&
              prev.status !== task.status &&
              task.status === 'in_progress';

            const activities = Array.isArray(task.activity) ? task.activity : [];
            const prevSeen = prev?.seenActivityIds || new Set();

            // Detect newly added comments
            const newComments = activities.filter((a) => {
              if (!a || a.type !== 'comment') return false;
              const aid = extractActivityId(a);
              return !prevSeen.has(aid);
            });

            // Update in-memory state
            processedTasks.set(task.id, {
              assignee: task.assignee_name,
              status: task.status,
              seenActivityIds: new Set(activities.map(extractActivityId)),
            });

            if (isNewAssignee) {
              console.log(`[REALTIME] Задача TASK-${task.numeric_id} переназначена на ${task.assignee_name}`);
              await notifyAssignee(task, 'reassigned');
            } else if (isStatusChangedToWork) {
              console.log(`[REALTIME] Задача TASK-${task.numeric_id} переведена в работу`);
              await notifyAssignee(task, 'status');
            }

            // Send comment notifications
            for (const comment of newComments) {
              console.log(`[REALTIME] Новый комментарий в TASK-${task.numeric_id} от ${comment.author_name}`);
              await handleCommentNotification(task, comment);
            }
          }
        } catch (err) {
          console.error('[REALTIME] Ошибка обработки события:', err);
        }
      }
    )
    .subscribe((status) => {
      console.log(`[BOT] Статус подписки Supabase Realtime: ${status}`);
    });
}

// Fallback polling every 20 seconds (ensures reliability even if WebSocket disconnects)
async function startPollingFallback() {
  setInterval(async () => {
    try {
      const { data: recentTasks } = await supabase
        .from('tasks')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(30);

      if (!recentTasks) return;

      for (const task of recentTasks) {
        const activities = Array.isArray(task.activity) ? task.activity : [];

        if (!processedTasks.has(task.id)) {
          // New task discovered via polling
          processedTasks.set(task.id, {
            assignee: task.assignee_name,
            status: task.status,
            seenActivityIds: new Set(activities.map(extractActivityId)),
          });
          if (task.assignee_name) {
            console.log(`[POLL] Обнаружена новая задача TASK-${task.numeric_id} для ${task.assignee_name}`);
            await notifyAssignee(task, 'new');
          }
        } else {
          const prev = processedTasks.get(task.id);
          const isNewAssignee = task.assignee_name && prev.assignee !== task.assignee_name;
          const prevSeen = prev.seenActivityIds || new Set();

          const newComments = activities.filter((a) => {
            if (!a || a.type !== 'comment') return false;
            const aid = extractActivityId(a);
            return !prevSeen.has(aid);
          });

          processedTasks.set(task.id, {
            assignee: task.assignee_name,
            status: task.status,
            seenActivityIds: new Set(activities.map(extractActivityId)),
          });

          if (isNewAssignee) {
            console.log(`[POLL] Задача TASK-${task.numeric_id} назначена на ${task.assignee_name}`);
            await notifyAssignee(task, 'reassigned');
          }

          for (const comment of newComments) {
            console.log(`[POLL] Новый комментарий в TASK-${task.numeric_id} от ${comment.author_name}`);
            await handleCommentNotification(task, comment);
          }
        }
      }
    } catch (err) {
      // Ignore polling errors
    }
  }, 20000);
}

// Start everything
async function main() {
  console.log('🤖 Запуск Onyx Tracker Telegram Bot...');

  await syncBindingsFromCloud();
  console.log(`[BOT] Загружено привязок пользователей: ${Object.keys(userBindings).length}`);

  await setupRealtimeListener();
  startPollingFallback();

  bot.catch((err) => {
    console.error('[BOT ERROR]', err);
  });

  bot.start({
    onStart: (botInfo) => {
      console.log(`✅ Бот успешно запущен как @${botInfo.username}`);
      console.log(`Сайт трекера: ${SITE_URL}`);
    },
  });
}

main().catch(console.error);
