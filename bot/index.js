import { Bot } from 'grammy';
import { createClient } from '@supabase/supabase-js';
import WebSocket from 'ws';
import dotenv from 'dotenv';
import crypto from 'crypto';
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

// Bindings migration & persistent storage in Supabase users.telegram_chat_id
const BINDINGS_FILE = path.join(__dirname, 'bindings.json');

// In-memory cache for fast lookups: lowercase username -> chatId
const userBindingsCache = new Map();

// Load bindings from bindings.json (for one-time migration to Supabase)
function loadLegacyJsonBindings() {
  try {
    if (fs.existsSync(BINDINGS_FILE)) {
      return JSON.parse(fs.readFileSync(BINDINGS_FILE, 'utf-8'));
    }
  } catch (e) {
    console.error('Ошибка чтения legacy bindings.json:', e);
  }
  return null;
}

// Supabase client (with WebSocket support for all Node.js versions 18+)
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  realtime: {
    transport: WebSocket,
  },
});

// One-time automatic migration from legacy bindings.json into Supabase DB
async function migrateLegacyBindingsToDb() {
  const legacy = loadLegacyJsonBindings();
  if (!legacy || Object.keys(legacy).length === 0) return;

  const entries = Object.entries(legacy);
  console.log(`[MIGRATION] Найдено ${entries.length} привязок в bindings.json. Перенос в Supabase...`);

  let migratedCount = 0;
  for (const [username, chatId] of entries) {
    if (!username || !chatId) continue;
    try {
      const { error } = await supabase
        .from('users')
        .update({ telegram_chat_id: String(chatId) })
        .ilike('username', username.trim());

      if (!error) {
        migratedCount++;
        console.log(`[MIGRATION] ✅ ${username} -> Telegram ID ${chatId} перенесён в БД.`);
      } else {
        console.warn(`[MIGRATION] ⚠️ Ошибка для ${username}: ${error.message}`);
      }
    } catch (e) {
      console.warn(`[MIGRATION] Исключение при переносе ${username}:`, e.message);
    }
  }

  // Backup and remove old bindings.json to avoid re-migrating
  try {
    fs.renameSync(BINDINGS_FILE, path.join(__dirname, 'bindings.json.migrated'));
    console.log(`[MIGRATION] Готово! Перенесено ${migratedCount} привязок. bindings.json переименован в bindings.json.migrated.`);
  } catch {}
}

// Sync in-memory cache directly from Supabase users table
async function refreshBindingsFromDb() {
  try {
    const { data, error } = await supabase.from('users').select('username, telegram_chat_id');
    if (error) {
      if (error.message && error.message.includes('telegram_chat_id')) {
        console.warn('\n⚠️ ВНИМАНИЕ: В таблице users отсутствует колонка telegram_chat_id!');
        console.warn('Выполните этот SQL-запрос в Supabase SQL Editor:');
        console.warn('\x1b[36mALTER TABLE public.users ADD COLUMN IF NOT EXISTS telegram_chat_id text;\x1b[0m\n');
      } else {
        console.error('[DB] Ошибка загрузки пользователей:', error.message);
      }
      return false;
    }

    userBindingsCache.clear();
    if (data) {
      for (const row of data) {
        if (row.username && row.telegram_chat_id) {
          userBindingsCache.set(row.username.trim().toLowerCase(), Number(row.telegram_chat_id));
        }
      }
    }
    console.log(`[DB] Загружено ${userBindingsCache.size} привязок Telegram напрямую из базы данных Supabase.`);
    return true;
  } catch (err) {
    console.error('[DB] Ошибка соединения с базой при загрузке привязок:', err.message);
    return false;
  }
}

// Helper to resolve Chat ID by username (checks cache + Supabase fallback)
async function getChatIdForUser(username) {
  if (!username) return null;
  const key = username.trim().toLowerCase();

  if (userBindingsCache.has(key)) {
    return userBindingsCache.get(key);
  }

  // Direct DB fallback if cache missed
  try {
    const { data } = await supabase
      .from('users')
      .select('telegram_chat_id, username')
      .ilike('username', username.trim())
      .maybeSingle();

    if (data && data.telegram_chat_id) {
      const chatId = Number(data.telegram_chat_id);
      userBindingsCache.set(data.username.trim().toLowerCase(), chatId);
      return chatId;
    }
  } catch {}

  return null;
}

// Helper to resolve Username by Telegram Chat ID
async function getUsernameByChatId(chatId) {
  if (!chatId) return null;
  const numId = Number(chatId);

  for (const [uname, cid] of userBindingsCache.entries()) {
    if (cid === numId) {
      return uname;
    }
  }

  // Direct DB query fallback
  try {
    const { data } = await supabase
      .from('users')
      .select('username')
      .eq('telegram_chat_id', String(chatId))
      .maybeSingle();

    if (data && data.username) {
      userBindingsCache.set(data.username.trim().toLowerCase(), numId);
      return data.username;
    }
  } catch {}

  return null;
}

// Telegram Bot instance (supports custom API root or reverse proxy if needed)
const clientConfig = {};
if (process.env.TELEGRAM_API_ROOT) {
  clientConfig.apiRoot = process.env.TELEGRAM_API_ROOT;
}

const bot = new Bot(BOT_TOKEN, {
  client: clientConfig,
});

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

// Helper: fetch bound user row (username + role) directly from DB by Telegram Chat ID
async function getBoundUserFromDb(chatId) {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('username, role, telegram_chat_id')
      .eq('telegram_chat_id', String(chatId))
      .maybeSingle();
    if (!error && data && data.username) {
      return data;
    }
  } catch {}
  return null;
}

// Helper: build magic login URL (?tg_auth=TOKEN)
function getMagicLoginUrl(token) {
  try {
    const u = new URL(SITE_URL);
    u.searchParams.set('tg_auth', token);
    return u.toString();
  } catch {
    const base = SITE_URL.endsWith('/') ? SITE_URL : `${SITE_URL}/`;
    return `${base}?tg_auth=${token}`;
  }
}

// Bot Command: /start (also handles /start login_<TOKEN> for web login)
bot.command('start', async (ctx) => {
  const startPayload = ctx.match?.trim();

  // Handle web login confirmation: /start login_<TOKEN>
  if (startPayload && startPayload.startsWith('login_')) {
    const token = startPayload.slice('login_'.length).trim();
    if (!token) {
      return ctx.reply('❌ Некорректный токен входа.');
    }

    const boundUser = await getBoundUserFromDb(ctx.chat.id);
    if (!boundUser) {
      return ctx.reply(
        `⚠️ *Ваш Telegram ещё не привязан к аккаунту Onyx Tracker!*\n\n` +
        `Сначала привяжите аккаунт командой:\n` +
        `\`/bind <логин> <пароль>\`\n\n` +
        `После привязки снова нажмите «Войти через Telegram» на сайте или используйте команду /login.`,
        { parse_mode: 'Markdown' }
      );
    }

    try {
      const { data: session, error: fetchErr } = await supabase
        .from('telegram_auth_sessions')
        .select('*')
        .eq('token', token)
        .maybeSingle();

      if (fetchErr) {
        if (fetchErr.message?.includes('telegram_auth_sessions')) {
          return ctx.reply('❌ Таблица `telegram_auth_sessions` ещё не создана в Supabase.', {
            parse_mode: 'Markdown',
          });
        }
        return ctx.reply(`❌ Ошибка проверки сессии: ${fetchErr.message}`);
      }

      if (!session) {
        return ctx.reply('❌ Сессия входа не найдена. Попробуйте нажать «Войти через Telegram» на сайте ещё раз.');
      }

      if (session.status !== 'pending') {
        return ctx.reply('⚠️ Эта ссылка для входа уже использована.');
      }

      if (session.expires_at && new Date(session.expires_at).getTime() < Date.now()) {
        await supabase
          .from('telegram_auth_sessions')
          .update({ status: 'expired' })
          .eq('token', token);
        return ctx.reply('⏰ Время действия ссылки истекло. Нажмите «Войти через Telegram» на сайте ещё раз.');
      }

      const { error: updateErr } = await supabase
        .from('telegram_auth_sessions')
        .update({
          status: 'approved',
          username: boundUser.username,
          role: boundUser.role || 'developer',
          telegram_chat_id: String(ctx.chat.id),
        })
        .eq('token', token);

      if (updateErr) {
        return ctx.reply(`❌ Ошибка подтверждения входа: ${updateErr.message}`);
      }

      console.log(`[AUTH] ✅ Подтверждён вход на сайт для ${boundUser.username} (chatId: ${ctx.chat.id})`);

      return ctx.reply(
        `✅ *Вход в Onyx Tracker подтверждён!*\n\n` +
        `👤 Пользователь: *${boundUser.username}*\n` +
        `Можете вернуться в браузер — страница откроется автоматически.`,
        { parse_mode: 'Markdown' }
      );
    } catch (err) {
      console.error('[AUTH ERROR]', err);
      return ctx.reply(`❌ Произошла ошибка при подтверждении входа: ${err.message}`);
    }
  }

  const currentUsername = await getUsernameByChatId(ctx.chat.id);

  let message = `👋 *Привет! Я бот системы Onyx Tracker.*\n\n`;
  message += `Я буду моментально присылать тебе уведомления, когда для тебя создадут или назначат задачу в трекере, а также когда кто-то напишет комментарий в твоей задаче.\n\n`;

  if (currentUsername) {
    message += `✅ Сейчас ты привязан к пользователю в БД: *${currentUsername}*\n\n`;
    message += `Команды:\n`;
    message += `• /login — получить одноразовую ссылку для входа на сайт\n`;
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

// Bot Command: /login — generate one-time magic login link to Onyx Tracker
bot.command('login', async (ctx) => {
  const boundUser = await getBoundUserFromDb(ctx.chat.id);
  if (!boundUser) {
    return ctx.reply(
      `⚠️ Сначала привяжите свой аккаунт командой:\n\`/bind <логин> <пароль>\``,
      { parse_mode: 'Markdown' }
    );
  }

  try {
    const token = crypto.randomBytes(18).toString('hex');
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    const { error } = await supabase.from('telegram_auth_sessions').insert({
      token,
      status: 'approved',
      username: boundUser.username,
      role: boundUser.role || 'developer',
      telegram_chat_id: String(ctx.chat.id),
      expires_at: expiresAt,
    });

    if (error) {
      if (error.message?.includes('telegram_auth_sessions')) {
        return ctx.reply('❌ Таблица `telegram_auth_sessions` ещё не создана в Supabase.', {
          parse_mode: 'Markdown',
        });
      }
      return ctx.reply(`❌ Ошибка создания ссылки входа: ${error.message}`);
    }

    const magicUrl = getMagicLoginUrl(token);
    console.log(`[AUTH] 🔗 Создана ссылка входа /login для ${boundUser.username}`);

    await ctx.reply(
      `🔑 *Одноразовая ссылка для входа в Onyx Tracker*\n\n` +
      `👤 Пользователь: *${boundUser.username}*\n` +
      `⏳ Действует 5 минут (одноразовая)\n\n` +
      `👉 [Войти в Onyx Tracker](${magicUrl})`,
      { parse_mode: 'Markdown', disable_web_page_preview: true }
    );
  } catch (err) {
    console.error('[LOGIN CMD ERROR]', err);
    await ctx.reply(`❌ Ошибка генерации ссылки: ${err.message}`);
  }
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
    // 1. Verify user credentials against Supabase users table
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

    // 2. Unbind any other user currently linked to this Telegram account
    try {
      await supabase
        .from('users')
        .update({ telegram_chat_id: null })
        .eq('telegram_chat_id', String(ctx.chat.id));
    } catch {}

    // 3. Save new telegram_chat_id directly to Supabase users table
    const { error: updateError } = await supabase
      .from('users')
      .update({ telegram_chat_id: String(ctx.chat.id) })
      .eq('username', canonical);

    if (updateError) {
      console.error('[BIND DB ERROR]', updateError);
      if (updateError.message && updateError.message.includes('telegram_chat_id')) {
        return ctx.reply(
          '⚠️ *В базе данных Supabase не найдена колонка `telegram_chat_id`!*\n\n' +
          'Выполните этот SQL в Supabase SQL Editor:\n' +
          '`ALTER TABLE public.users ADD COLUMN IF NOT EXISTS telegram_chat_id text;`',
          { parse_mode: 'Markdown' }
        );
      }
      return ctx.reply(`❌ Ошибка сохранения привязки в БД: ${updateError.message}`);
    }

    // 4. Update memory cache
    for (const [u, cid] of userBindingsCache.entries()) {
      if (cid === ctx.chat.id) {
        userBindingsCache.delete(u);
      }
    }
    userBindingsCache.set(canonical.trim().toLowerCase(), ctx.chat.id);

    await ctx.reply(
      `🎉 *Аккаунт успешно подтверждён и привязан в БД!*\n\n` +
      `👤 Пользователь: *${canonical}*\n` +
      `💾 Привязка сохранена в базе данных Supabase\n` +
      `💬 Telegram ID: \`${ctx.chat.id}\`\n\n` +
      `Теперь при появлении или назначении новой задачи, а также при новых комментариях в твоей задаче сюда моментально придёт уведомление!`,
      { parse_mode: 'Markdown' }
    );
  } catch (err) {
    console.error('Ошибка привязки:', err);
    await ctx.reply(`❌ Произошла ошибка при проверке учетных данных: ${err.message}`);
  }
});

// Bot Command: /unbind
bot.command('unbind', async (ctx) => {
  try {
    const { data: users } = await supabase
      .from('users')
      .select('username')
      .eq('telegram_chat_id', String(ctx.chat.id));

    let hadBinding = false;
    if (users && users.length > 0) {
      hadBinding = true;
    } else {
      for (const [, cid] of userBindingsCache.entries()) {
        if (cid === ctx.chat.id) {
          hadBinding = true;
          break;
        }
      }
    }

    if (!hadBinding) {
      return ctx.reply('У вас нет привязанных аккаунтов.');
    }

    // Unlink in Supabase database
    await supabase
      .from('users')
      .update({ telegram_chat_id: null })
      .eq('telegram_chat_id', String(ctx.chat.id));

    // Clear from in-memory cache
    for (const [u, cid] of userBindingsCache.entries()) {
      if (cid === ctx.chat.id) {
        userBindingsCache.delete(u);
      }
    }

    await ctx.reply(`✅ Привязка успешно удалена из базы данных. Чтобы привязать снова, напишите:\n\`/bind <логин> <пароль>\``, {
      parse_mode: 'Markdown',
    });
  } catch (err) {
    console.error('Ошибка отвязки:', err);
    await ctx.reply(`❌ Ошибка отвязки: ${err.message}`);
  }
});

// Helper to build a direct deep link to a specific task (?task=TASK-X)
function getTaskUrl(task) {
  try {
    const u = new URL(SITE_URL);
    const taskId = task?.id || (task?.numeric_id ? `TASK-${task.numeric_id}` : '');
    if (taskId) {
      u.searchParams.set('task', taskId);
    }
    return u.toString();
  } catch {
    const base = SITE_URL.endsWith('/') ? SITE_URL : `${SITE_URL}/`;
    return task?.numeric_id ? `${base}?task=TASK-${task.numeric_id}` : SITE_URL;
  }
}

// Format date as ДД.ММ.ГГГГ
function formatShortDate(dateInput) {
  if (!dateInput) return null;
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return null;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}.${month}.${year}`;
}

// Replace markdown images (including base64 data URLs) with readable placeholder & truncate
function formatSnippet(rawText, maxLen = 300) {
  if (!rawText) return '';
  const cleaned = rawText
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '[🖼 Скриншот]')
    .trim();
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen)}...` : cleaned;
}

// Parse @username mentions from comment text
function extractMentions(rawText) {
  if (!rawText) return [];
  // Strip markdown images/links so URLs don't trigger false mentions
  const withoutLinks = rawText.replace(/!?\[[^\]]*\]\([^)]+\)/g, ' ');
  const regex = /(?:^|[\s(,.:;])@([a-zA-Z0-9_.-]{2,32})/g;
  const found = new Set();
  let match;
  while ((match = regex.exec(withoutLinks)) !== null) {
    if (match[1]) {
      found.add(match[1]);
    }
  }
  return Array.from(found);
}

// Parse comma-separated assignees into a deduplicated list
function parseAssignees(assigneeName) {
  if (!assigneeName) return [];
  const seen = new Set();
  const list = [];
  for (const part of String(assigneeName).split(',')) {
    const clean = part.trim();
    if (!clean) continue;
    const lower = clean.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      list.push(clean);
    }
  }
  return list;
}

function hasAssignee(assigneeName, username) {
  if (!assigneeName || !username) return false;
  const target = username.trim().toLowerCase();
  return parseAssignees(assigneeName).some((a) => a.toLowerCase() === target);
}

// Bot Command: /tasks
bot.command('tasks', async (ctx) => {
  const currentUsername = await getUsernameByChatId(ctx.chat.id);

  if (!currentUsername) {
    return ctx.reply('Сначала привяжите свой аккаунт через команду `/bind <логин> <пароль>`', {
      parse_mode: 'Markdown',
    });
  }

  try {
    const { data: allActiveTasks, error } = await supabase
      .from('tasks')
      .select('*')
      .neq('status', 'done')
      .order('numeric_id', { ascending: false });

    const tasks = (allActiveTasks || []).filter((t) => hasAssignee(t.assignee_name, currentUsername));

    if (error || tasks.length === 0) {
      return ctx.reply(`🏖 У вас нет активных задач в Onyx Tracker! Все выполнено.`);
    }

    let text = `📋 *Активные задачи для ${currentUsername}* (${tasks.length}):\n\n`;

    tasks.forEach((t) => {
      const p = PRIORITY_LABELS[t.priority] || t.priority;
      const s = STATUS_LABELS[t.status] || t.status;
      const dueStr = t.due_date ? ` | 📅 до ${formatShortDate(t.due_date)}` : '';
      const taskUrl = getTaskUrl(t);
      text += `• [*TASK-${t.numeric_id}*](${taskUrl}): ${t.title}\n`;
      text += `  └ ${s} | ${p}${dueStr}\n`;
    });

    text += `\n🔗 [Открыть доску в браузере](${SITE_URL})`;

    await sendTelegramMessage(ctx.chat.id, text);
  } catch (err) {
    await ctx.reply('Ошибка получения задач из базы.');
  }
});

// Notification dispatcher for task assignment / status change (supports multiple assignees)
async function notifyAssignee(task, reason = 'new', specificRecipients = null) {
  if (!task) return;
  const allAssignees = parseAssignees(task.assignee_name);
  const targets =
    Array.isArray(specificRecipients) && specificRecipients.length > 0
      ? specificRecipients
      : allAssignees;

  if (targets.length === 0) return;

  const priorityLabel = PRIORITY_LABELS[task.priority] || task.priority;
  const statusLabel = STATUS_LABELS[task.status] || task.status;
  const tagsStr = task.tags && task.tags.length > 0 ? task.tags.map((t) => `#${t}`).join(' ') : '—';
  const taskUrl = getTaskUrl(task);
  const dueStr = task.due_date ? formatShortDate(task.due_date) : null;

  let titleText = '🚀 *Новая задача в разработке!*';
  if (reason === 'reassigned') {
    titleText = '⚡ *Вас назначили на задачу!*';
  } else if (reason === 'status') {
    titleText = '🔄 *Статус задачи обновлен!*';
  }

  const descPreview = formatSnippet(task.description, 150);
  const descSnippet = descPreview ? `_${descPreview}_\n` : '';
  const dueLine = dueStr ? `\n📅 *Дедлайн:* ${dueStr}` : '';
  const dueLinePlain = dueStr ? `\n📅 Дедлайн: ${dueStr}` : '';
  const teamLine = allAssignees.length > 1 ? `\n👥 *Исполнители:* ${allAssignees.join(', ')}` : '';
  const teamLinePlain = allAssignees.length > 1 ? `\n👥 Исполнители: ${allAssignees.join(', ')}` : '';

  const message = `${titleText}\n
📌 *TASK-${task.numeric_id}: ${task.title}*
${descSnippet}⚡ *Приоритет:* ${priorityLabel}
🎯 *Статус:* ${statusLabel}
👤 *Поставил:* ${task.creator_name || 'Тимлид'}${teamLine}
🏷 *Теги:* ${tagsStr}${dueLine}

🔗 [Открыть задачу в Onyx Tracker](${taskUrl})`;

  const plainFallback = `${titleText.replace(/[*_]/g, '')}\n
📌 TASK-${task.numeric_id}: ${task.title}
${descPreview ? descPreview + '\n' : ''}⚡ Приоритет: ${priorityLabel}
🎯 Статус: ${statusLabel}
👤 Поставил: ${task.creator_name || 'Тимлид'}${teamLinePlain}
🏷 Теги: ${tagsStr}${dueLinePlain}

Задача: ${taskUrl}`;

  for (const recipient of targets) {
    const chatId = await getChatIdForUser(recipient);
    if (!chatId) {
      console.log(`[BOT] Пользователь ${recipient} не привязал Telegram. Пропускаем.`);
      continue;
    }

    const success = await sendTelegramMessage(chatId, message, plainFallback);
    if (success) {
      console.log(`[BOT] ✅ Уведомление по TASK-${task.numeric_id} успешно отправлено для ${recipient}`);
    }
  }
}

// Notification dispatcher for new comments or @mentions in a task
async function notifyComment(task, comment, recipientUsername, isMention = false) {
  const chatId = await getChatIdForUser(recipientUsername);
  if (!chatId) {
    console.log(`[BOT] Пользователь ${recipientUsername} не привязал Telegram. Пропускаем уведомление о комментарии.`);
    return;
  }

  const truncated = formatSnippet(comment.content || '', 300);
  const author = comment.author_name || 'Участник';
  const taskUrl = getTaskUrl(task);

  const headerMd = isMention
    ? `📣 *Вас упомянули в задаче!*`
    : `💬 *Новое сообщение в вашей задаче!*`;
  const headerPlain = isMention
    ? `📣 Вас упомянули в задаче!`
    : `💬 Новое сообщение в вашей задаче!`;

  const message = `${headerMd}\n\n` +
    `📌 *TASK-${task.numeric_id}: ${task.title}*\n` +
    `👤 *${author}:*\n` +
    `_${truncated}_\n\n` +
    `🔗 [Открыть обсуждение](${taskUrl})`;

  const plainFallback = `${headerPlain}\n\n` +
    `📌 TASK-${task.numeric_id}: ${task.title}\n` +
    `👤 ${author}:\n` +
    `${truncated}\n\n` +
    `Обсуждение: ${taskUrl}`;

  const success = await sendTelegramMessage(chatId, message, plainFallback);
  if (success) {
    console.log(
      `[BOT] ${isMention ? '📣 Упоминание' : '💬 Комментарий'} в TASK-${task.numeric_id} отправлено для ${recipientUsername}`
    );
  }
}

// Route comment notification to @mentioned users, all assignees, and creator (without duplicates)
async function handleCommentNotification(task, comment) {
  const author = (comment.author_name || '').trim().toLowerCase();
  const assignees = parseAssignees(task.assignee_name);
  const creator = (task.creator_name || '').trim();

  const notifiedLower = new Set();

  // 1. Notify explicitly @mentioned users first with a mention alert
  const mentions = extractMentions(comment.content || '');
  for (const mentioned of mentions) {
    const lower = mentioned.trim().toLowerCase();
    if (!lower || lower === author || notifiedLower.has(lower)) continue;

    // Only notify if mentioned username actually exists/bound in DB
    const chatId = await getChatIdForUser(mentioned);
    if (chatId) {
      notifiedLower.add(lower);
      await notifyComment(task, comment, mentioned, true);
    }
  }

  // 2. Notify all assignees if someone else wrote and not already pinged by mention
  for (const assignee of assignees) {
    const lower = assignee.toLowerCase();
    if (lower !== author && !notifiedLower.has(lower)) {
      notifiedLower.add(lower);
      await notifyComment(task, comment, assignee, false);
    }
  }

  // 3. Notify creator if someone else wrote and not already notified
  if (creator && creator.toLowerCase() !== author && !notifiedLower.has(creator.toLowerCase())) {
    notifiedLower.add(creator.toLowerCase());
    await notifyComment(task, comment, creator, false);
  }
}

// Notification dispatcher for upcoming or overdue deadlines
async function notifyDeadline(task, recipientUsername, type) {
  const chatId = await getChatIdForUser(recipientUsername);
  if (!chatId) return;

  const taskUrl = getTaskUrl(task);
  const dueStr = formatShortDate(task.due_date) || '—';
  const statusLabel = STATUS_LABELS[task.status] || task.status;

  const headerMd =
    type === 'overdue'
      ? `🚨 *Дедлайн по задаче просрочен!*`
      : `⏰ *Напоминание о дедлайне!*`;
  const headerPlain =
    type === 'overdue'
      ? `🚨 Дедлайн по задаче просрочен!`
      : `⏰ Напоминание о дедлайне!`;

  const message =
    `${headerMd}\n\n` +
    `📌 *TASK-${task.numeric_id}: ${task.title}*\n` +
    `📅 *Срок сдачи:* ${dueStr}\n` +
    `🎯 *Статус:* ${statusLabel}\n\n` +
    `🔗 [Открыть задачу](${taskUrl})`;

  const plainFallback =
    `${headerPlain}\n\n` +
    `📌 TASK-${task.numeric_id}: ${task.title}\n` +
    `📅 Срок сдачи: ${dueStr}\n` +
    `🎯 Статус: ${statusLabel}\n\n` +
    `Задача: ${taskUrl}`;

  const success = await sendTelegramMessage(chatId, message, plainFallback);
  if (success) {
    console.log(`[DEADLINE] ⏰ Напоминание (${type}) по TASK-${task.numeric_id} отправлено для ${recipientUsername}`);
  }
}

// Periodic job to check upcoming (<=24h) and overdue deadlines
const sentDeadlineReminders = new Set();

async function checkDeadlinesNow() {
  try {
    const { data: activeTasks, error } = await supabase
      .from('tasks')
      .select('id, numeric_id, title, status, assignee_name, creator_name, due_date')
      .neq('status', 'done')
      .not('due_date', 'is', null);

    if (error || !activeTasks) return;

    const now = Date.now();
    const todayKey = new Date().toISOString().slice(0, 10);

    for (const task of activeTasks) {
      if (!task.due_date) continue;
      const dueMs = new Date(task.due_date).getTime();
      if (isNaN(dueMs)) continue;

      const assignees = parseAssignees(task.assignee_name);
      const recipients = assignees.length > 0 ? assignees : task.creator_name ? [task.creator_name] : [];
      if (recipients.length === 0) continue;

      const diffHours = (dueMs - now) / (1000 * 60 * 60);
      const dueDayKey = task.due_date.slice(0, 10);

      for (const recipient of recipients) {
        const lowerRec = recipient.toLowerCase();
        if (diffHours < 0) {
          const key = `overdue:${task.id}:${lowerRec}:${todayKey}`;
          if (!sentDeadlineReminders.has(key)) {
            sentDeadlineReminders.add(key);
            await notifyDeadline(task, recipient, 'overdue');
          }
        } else if (diffHours <= 24) {
          const key = `soon:${task.id}:${lowerRec}:${dueDayKey}`;
          if (!sentDeadlineReminders.has(key)) {
            sentDeadlineReminders.add(key);
            await notifyDeadline(task, recipient, 'soon');
          }
        }
      }
    }
  } catch {
    // Silently ignore if due_date column isn't created yet
  }
}

function startDeadlineReminderJob() {
  // Initial check 10s after boot, then every 15 minutes
  setTimeout(checkDeadlinesNow, 10000);
  setInterval(checkDeadlinesNow, 15 * 60 * 1000);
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

            const prevAssignees = new Set(parseAssignees(prev?.assignee).map((a) => a.toLowerCase()));
            const currentAssignees = parseAssignees(task.assignee_name);
            const newlyAddedAssignees = currentAssignees.filter(
              (a) => !prevAssignees.has(a.toLowerCase())
            );
            const isStatusChangedToWork =
              currentAssignees.length > 0 &&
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

            if (newlyAddedAssignees.length > 0) {
              console.log(
                `[REALTIME] В TASK-${task.numeric_id} добавлены исполнители: ${newlyAddedAssignees.join(', ')}`
              );
              await notifyAssignee(task, 'reassigned', newlyAddedAssignees);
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
      console.log(`[BOT] Статус подписки Supabase Realtime (tasks): ${status}`);
    });

  // Subscribe to real-time events on users table for dynamic bindings updates
  supabase
    .channel('bot-users-listener')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'users' },
      (payload) => {
        try {
          const user = payload.new;
          if (!user || !user.username) return;
          const uname = user.username.trim().toLowerCase();
          if (user.telegram_chat_id) {
            userBindingsCache.set(uname, Number(user.telegram_chat_id));
            console.log(`[REALTIME USERS] Привязан пользователь в БД: ${user.username} -> Telegram ID ${user.telegram_chat_id}`);
          } else {
            userBindingsCache.delete(uname);
            console.log(`[REALTIME USERS] Отвязан пользователь в БД: ${user.username}`);
          }
        } catch (err) {
          console.error('[REALTIME USERS] Ошибка обработки события:', err);
        }
      }
    )
    .subscribe((status) => {
      console.log(`[BOT] Статус подписки Supabase Realtime (users): ${status}`);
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
          const prevAssignees = new Set(parseAssignees(prev?.assignee).map((a) => a.toLowerCase()));
          const currentAssignees = parseAssignees(task.assignee_name);
          const newlyAddedAssignees = currentAssignees.filter(
            (a) => !prevAssignees.has(a.toLowerCase())
          );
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

          if (newlyAddedAssignees.length > 0) {
            console.log(
              `[POLL] В TASK-${task.numeric_id} добавлены исполнители: ${newlyAddedAssignees.join(', ')}`
            );
            await notifyAssignee(task, 'reassigned', newlyAddedAssignees);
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

  // 1. Migrate legacy bindings.json if present
  await migrateLegacyBindingsToDb();

  // 2. Load all bindings from Supabase users table
  await refreshBindingsFromDb();

  // 3. Listen to realtime events & start background jobs
  await setupRealtimeListener();
  startPollingFallback();
  startDeadlineReminderJob();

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
