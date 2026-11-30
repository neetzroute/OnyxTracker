# 🤖 Onyx Tracker Telegram Bot

Telegram-бот для мгновенного оповещения разработчиков о назначенных задачах в **Onyx Tracker**.

Когда на сайте (развернутом на GitHub Pages) создается новая задача или разработчика назначают исполнителем, бот через Supabase Realtime мгновенно ловит это событие и отправляет личное уведомление разработчику в Telegram с названием задачи, приоритетом, автором и ссылкой на доску.

---

## ⚡ Как это работает в связке с GitHub Pages?

1. **GitHub Pages** — отдает статический сайт (фронтенд).
2. **Supabase** — центральная облачная база данных с Realtime-синхронизацией.
3. **Бот** — слушает изменения таблицы `tasks` в Supabase.
   * Когда тимлид на сайте создает задачу или назначает разработчика, данные улетают в Supabase.
   * Supabase в ту же миллисекунду передает событие боту по WebSocket.
   * Бот находит привязанный Telegram `chat_id` разработчика и пишет ему в личку!

---

## 🚀 Быстрый старт

### 1. Создание бота в Telegram
1. Откройте в Telegram официального бота **[@BotFather](https://t.me/BotFather)**.
2. Отправьте команду `/newbot`.
3. Задайте имя боту (например, `Onyx Tracker Notifier`) и username (например, `OnyxTrackerAlert_bot`).
4. Скопируйте выданный **HTTP API Token** (вида `7123456789:AAH...`).

### 2. Настройка файла окружения
В папке `bot/` скопируйте файл конфигурации:
```bash
cp bot/.env.example bot/.env
```

Откройте `bot/.env` и укажите:
```env
TELEGRAM_BOT_TOKEN=вставьте_токен_от_BotFather
SUPABASE_URL=https://txabnyyvoazhavawltek.supabase.co
SUPABASE_ANON_KEY=ваш_supabase_anon_key
SITE_URL=https://neetzroute.github.io/OnyxTracker/
```

### 3. Запуск бота
Из корня проекта:
```bash
npm run bot
```
Либо из папки бота:
```bash
cd bot
npm start
```

---

## 👥 Как разработчику привязать свой аккаунт?

1. Разработчик переходит по ссылке на вашего бота в Telegram (или находит его по username).
2. Нажимает кнопку **Start** (или пишет `/start`).
3. Отправляет команду с логином и своим паролем от трекера:
   ```
   /bind <Логин> <Пароль>
   ```
   *Например:* `/bind Avrin mySecretPass123`
4. Бот проверяет пароль в базе Supabase, удаляет сообщение с паролем из чата для безопасности, сохраняет привязку прямо в базу данных Supabase (`users.telegram_chat_id`) и подтверждает привязку:
   > 🎉 *Аккаунт успешно подтверждён и привязан в БД!*

---

## 🗄 Хранение привязок в базе данных (Supabase)

Все привязки Telegram аккаунтов хранятся централизованно в облачной базе данных Supabase в таблице `public.users` (колонка `telegram_chat_id`).

Если колонка ещё не создана в вашем проекте Supabase, выполните в **Supabase SQL Editor**:
```sql
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS telegram_chat_id text;
```

При запуске бот также автоматически мигрирует любые старые локальные привязки из `bindings.json` прямо в облачную базу данных.

---

## 🛠 Доступные команды в боте

* `/start` — Приветствие и справка
* `/bind <логин> <пароль>` — Привязать свой аккаунт с проверкой пароля
* `/tasks` — Посмотреть список своих текущих активных задач
* `/unbind` — Отвязать Telegram-аккаунт

---

## 🌐 Варианты хостинга 24/7 (Бесплатно / VPS)

Чтобы бот работал круглосуточно без включенного ПК:

### Вариант А: Любой дешевый VPS сервер (Ubuntu / Debian)
Запуск через `pm2` или `systemd`:
```bash
# Установка PM2 (менеджер процессов Node.js)
npm install -g pm2

# Запуск бота в фоне
cd bot
pm2 start index.js --name "onyx-bot"
pm2 save
pm2 startup
```

### Вариант Б: Бесплатный хостинг Render / Railway / Fly.io
1. Создайте Web Service или Background Worker в [Render.com](https://render.com) или [Railway.app](https://railway.app).
2. Подключите ваш GitHub репозиторий `neetzroute/OnyxTracker`.
3. Укажите Root Directory: `bot`.
4. Build Command: `npm install`.
5. Start Command: `node index.js`.
6. Добавьте в Environment Variables параметры из `.env`.
