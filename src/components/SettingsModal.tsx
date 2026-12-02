import React, { useState, useEffect } from 'react';
import {
  X,
  Database,
  Cloud,
  HardDrive,
  RotateCcw,
  Download,
  Copy,
  Check,
  ExternalLink,
  Bell,
  Smartphone,
} from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import { useAuth } from '../context/AuthContext';
import { storageManager } from '../services/storage/storageManager';
import { ConnectionConfig } from '../types';
import {
  isNativeApp,
  getNativeNotificationsEnabled,
  setNativeNotificationsEnabled,
  getNativeNotificationPermissionStatus,
  requestNativeNotificationPermission,
  syncAndroidBackgroundWorker,
  sendTestNativeNotification,
} from '../services/nativeNotifications';

export const SettingsModal: React.FC = () => {
  const { currentUser } = useAuth();
  const {
    isSettingsModalOpen,
    setIsSettingsModalOpen,
    updateConnectionConfig,
    resetDefaults,
    exportBackup,
  } = useTasks();

  const currentConfig = storageManager.getConfig();

  const [mode, setMode] = useState<'local' | 'supabase'>(currentConfig.mode);
  const [supabaseUrl, setSupabaseUrl] = useState(currentConfig.supabaseUrl || '');
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(currentConfig.supabaseAnonKey || '');
  const [copiedSql, setCopiedSql] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Android native notification settings
  const nativeAndroid = isNativeApp();
  const [androidNotifEnabled, setAndroidNotifEnabled] = useState<boolean>(() =>
    getNativeNotificationsEnabled()
  );
  const [androidPermStatus, setAndroidPermStatus] = useState<'granted' | 'denied' | 'prompt' | 'web'>('web');
  const [testingNotif, setTestingNotif] = useState(false);

  useEffect(() => {
    if (isSettingsModalOpen && nativeAndroid) {
      getNativeNotificationPermissionStatus().then(setAndroidPermStatus);
    }
  }, [isSettingsModalOpen, nativeAndroid]);

  if (!isSettingsModalOpen) return null;

  const handleToggleAndroidNotif = async () => {
    const next = !androidNotifEnabled;
    setAndroidNotifEnabled(next);
    setNativeNotificationsEnabled(next);
    if (next) {
      await requestNativeNotificationPermission();
      const status = await getNativeNotificationPermissionStatus();
      setAndroidPermStatus(status);
    }
    await syncAndroidBackgroundWorker(currentUser?.nickname || null);
  };

  const handleSendTestAndroidNotif = async () => {
    setTestingNotif(true);
    const ok = await sendTestNativeNotification();
    const status = await getNativeNotificationPermissionStatus();
    setAndroidPermStatus(status);
    setMessage({
      text: ok
        ? 'Тестовое уведомление отправлено!'
        : 'Нет разрешения на уведомления — включите их в настройках Android.',
      type: ok ? 'success' : 'error',
    });
    setTestingNotif(false);
  };

  const handleClose = () => {
    setIsSettingsModalOpen(false);
    setMessage(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const newConfig: ConnectionConfig = {
        mode,
        supabaseUrl: supabaseUrl.trim(),
        supabaseAnonKey: supabaseAnonKey.trim(),
      };

      await updateConnectionConfig(newConfig);
      setMessage({
        text: mode === 'supabase' ? 'Подключено к Supabase Realtime' : 'Настройки сохранены',
        type: 'success',
      });
      setTimeout(() => {
        handleClose();
      }, 1000);
    } catch (err: any) {
      setMessage({
        text: `Ошибка подключения: ${err.message || 'Проверьте данные'}`,
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const schemaSqlText = `create table if not exists public.tasks (
  id text primary key,
  numeric_id bigint not null,
  title text not null,
  description text default '',
  status text not null check (status in ('todo', 'in_progress', 'review', 'done')),
  priority text not null check (priority in ('low', 'medium', 'high', 'urgent')),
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

alter table public.tasks enable row level security;

create policy "Allow all actions for anon key"
on public.tasks for all
using (true)
with check (true);

alter publication supabase_realtime add table public.tasks;`;

  const handleCopySql = () => {
    navigator.clipboard.writeText(schemaSqlText);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[90vh] bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl p-6 space-y-5 flex flex-col overflow-y-auto animate-scale-in"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white font-manrope">Хранилище и база данных</h2>
              <span className="text-xs text-zinc-400">Синхронизация задач для команды</span>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-850 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {message && (
          <div
            className={`p-3 rounded-xl text-xs font-medium border ${
              message.type === 'success'
                ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300'
                : 'bg-rose-950/40 border-rose-800/60 text-rose-300'
            }`}
          >
            {message.text}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4 text-xs">
          {/* Mode Selector */}
          <div className="space-y-2">
            <label className="font-semibold text-zinc-200">Режим работы:</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                  mode === 'local'
                    ? 'bg-zinc-900 border-teal-500 text-white'
                    : 'bg-zinc-900/40 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                }`}
              >
                <input
                  type="radio"
                  name="storageMode"
                  checked={mode === 'local'}
                  onChange={() => setMode('local')}
                  className="mt-0.5 text-teal-500 focus:ring-0"
                />
                <div>
                  <div className="font-semibold flex items-center gap-1.5 text-zinc-100">
                    <HardDrive className="w-3.5 h-3.5 text-zinc-400" />
                    <span>Локальное хранилище</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    Данные сохраняются в браузере (localStorage).
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                  mode === 'supabase'
                    ? 'bg-zinc-900 border-teal-500 text-white'
                    : 'bg-zinc-900/40 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                }`}
              >
                <input
                  type="radio"
                  name="storageMode"
                  checked={mode === 'supabase'}
                  onChange={() => setMode('supabase')}
                  className="mt-0.5 text-teal-500 focus:ring-0"
                />
                <div>
                  <div className="font-semibold flex items-center gap-1.5 text-zinc-100">
                    <Cloud className="w-3.5 h-3.5 text-teal-400" />
                    <span>Supabase (Realtime)</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    Общая база для всей команды с обновлениями на лету.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Supabase credentials */}
          {mode === 'supabase' && (
            <div className="space-y-3 p-4 rounded-xl bg-zinc-900/70 border border-zinc-800">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-zinc-200">Параметры Supabase:</span>
                <a
                  href="https://supabase.com/dashboard"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-teal-400 hover:text-teal-300"
                >
                  <span>Dashboard</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>

              <div className="space-y-1">
                <label className="text-zinc-400">Project URL</label>
                <input
                  type="url"
                  placeholder="https://xyzcompany.supabase.co"
                  value={supabaseUrl}
                  onChange={(e) => setSupabaseUrl(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-750 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-500 font-mono"
                  required={mode === 'supabase'}
                />
              </div>

              <div className="space-y-1">
                <label className="text-zinc-400">Anon Public Key</label>
                <input
                  type="password"
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
                  value={supabaseAnonKey}
                  onChange={(e) => setSupabaseAnonKey(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-750 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-500 font-mono"
                  required={mode === 'supabase'}
                />
              </div>

              <div className="pt-2 border-t border-zinc-800 flex items-center justify-between">
                <span className="text-[11px] text-zinc-400">SQL-схема таблицы `tasks`:</span>
                <button
                  type="button"
                  onClick={handleCopySql}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs transition-colors"
                >
                  {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedSql ? 'Скопировано!' : 'Скопировать schema.sql'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Android Native Notifications Panel */}
          {nativeAndroid && (
            <div className="p-4 rounded-xl bg-teal-500/5 border border-teal-500/25 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-teal-400 shrink-0" />
                  <div>
                    <div className="font-semibold text-white">Уведомления Android</div>
                    <div className="text-[11px] text-zinc-400">
                      Задачи, комментарии, @упоминания и дедлайны (в том числе в фоне)
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleToggleAndroidNotif}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors shrink-0 ${
                    androidNotifEnabled
                      ? 'bg-teal-500/20 border-teal-500/50 text-teal-300'
                      : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                  }`}
                >
                  {androidNotifEnabled ? 'Вкл' : 'Выкл'}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-800/80">
                <span className="text-[11px] text-zinc-400">
                  Разрешение системы:{' '}
                  <b
                    className={
                      androidPermStatus === 'granted' ? 'text-emerald-400' : 'text-amber-400'
                    }
                  >
                    {androidPermStatus === 'granted'
                      ? 'Разрешено'
                      : androidPermStatus === 'denied'
                      ? 'Запрещено'
                      : 'Не запрошено'}
                  </b>
                </span>
                <button
                  type="button"
                  onClick={handleSendTestAndroidNotif}
                  disabled={testingNotif}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-medium transition-colors"
                >
                  <Bell className="w-3.5 h-3.5 text-teal-400" />
                  <span>{testingNotif ? 'Отправка...' : 'Тестовое уведомление'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Reset / Backup */}
          <div className="pt-3 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={async () => {
                if (confirm('Сбросить данные к начальным задачам?')) {
                  await resetDefaults();
                  handleClose();
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-850 text-zinc-400 hover:text-white border border-zinc-800 text-xs transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Восстановить базовые задачи</span>
            </button>

            <button
              type="button"
              onClick={exportBackup}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-850 text-zinc-400 hover:text-white border border-zinc-800 text-xs transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Скачать резервную копию JSON</span>
            </button>
          </div>

          {/* Submit */}
          <div className="flex items-center justify-end gap-2.5 pt-3.5 border-t border-zinc-800">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-xl bg-zinc-850 hover:bg-zinc-800 text-zinc-300 text-xs font-medium transition-colors"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-600 active:scale-95 text-white text-xs font-semibold shadow-md shadow-teal-500/20 transition-all disabled:opacity-50"
            >
              <span>{saving ? 'Сохранение...' : 'Применить настройки'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
