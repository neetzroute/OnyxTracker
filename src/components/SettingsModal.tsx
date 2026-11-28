import React, { useState } from 'react';
import {
  X,
  Database,
  Cloud,
  HardDrive,
  Key,
  ShieldCheck,
  RotateCcw,
  Download,
  Copy,
  Check,
  ExternalLink,
  Code2,
} from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import { storageManager } from '../services/storage/storageManager';
import { ConnectionConfig } from '../types';

export const SettingsModal: React.FC = () => {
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
  const [adminPin, setAdminPin] = useState(currentConfig.adminPin || '1337');
  const [copiedSql, setCopiedSql] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  if (!isSettingsModalOpen) return null;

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
        adminPin: adminPin.trim() || '1337',
      };

      await updateConnectionConfig(newConfig);
      setMessage({
        text: mode === 'supabase' ? 'Успешно подключено к Supabase Realtime!' : 'Переключено в локальный Demo режим.',
        type: 'success',
      });
      setTimeout(() => {
        handleClose();
      }, 1200);
    } catch (err: any) {
      setMessage({
        text: `Ошибка подключения: ${err.message || 'Проверьте URL и ключ'}`,
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const schemaSqlText = `-- ==========================================
-- OnyxTracker: Supabase Quick Deployment Schema
-- ==========================================

-- 1. Create tasks table
create table if not exists public.tasks (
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

-- 2. Enable Row Level Security (RLS)
alter table public.tasks enable row level security;

-- 3. Open policy for team collaboration (anon key)
create policy "Allow all actions for anon key"
on public.tasks for all
using (true)
with check (true);

-- 4. Enable Realtime Replication
alter publication supabase_realtime add table public.tasks;
`;

  const handleCopySql = () => {
    navigator.clipboard.writeText(schemaSqlText);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[90vh] bg-onyx-900 border border-onyx-800 rounded-2xl shadow-2xl p-6 space-y-5 flex flex-col overflow-y-auto animate-scale-in"
      >
        <div className="flex items-center justify-between border-b border-onyx-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Настройки хранения данных (Storage)</h2>
              <span className="text-xs text-onyx-400">Синхронизация для GitHub Pages и команды</span>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1 rounded-lg text-onyx-400 hover:text-white hover:bg-onyx-800 transition-colors"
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
            <label className="font-semibold text-onyx-200">Режим работы хранилища:</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                  mode === 'local'
                    ? 'bg-indigo-950/30 border-indigo-500/60 text-white'
                    : 'bg-onyx-950/50 border-onyx-800 text-onyx-400 hover:border-onyx-700'
                }`}
              >
                <input
                  type="radio"
                  name="storageMode"
                  checked={mode === 'local'}
                  onChange={() => setMode('local')}
                  className="mt-0.5 text-indigo-500 focus:ring-0"
                />
                <div>
                  <div className="font-semibold flex items-center gap-1.5 text-onyx-100">
                    <HardDrive className="w-3.5 h-3.5 text-amber-400" />
                    <span>Demo / Local Mode</span>
                  </div>
                  <p className="text-[11px] text-onyx-400 mt-1">
                    Работает в браузере через `localStorage`. Не требует настройки бэкенда, идеально для быстрого тест-драйва.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                  mode === 'supabase'
                    ? 'bg-indigo-950/30 border-indigo-500/60 text-white'
                    : 'bg-onyx-950/50 border-onyx-800 text-onyx-400 hover:border-onyx-700'
                }`}
              >
                <input
                  type="radio"
                  name="storageMode"
                  checked={mode === 'supabase'}
                  onChange={() => setMode('supabase')}
                  className="mt-0.5 text-indigo-500 focus:ring-0"
                />
                <div>
                  <div className="font-semibold flex items-center gap-1.5 text-onyx-100">
                    <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Cloud Sync (Supabase)</span>
                  </div>
                  <p className="text-[11px] text-onyx-400 mt-1">
                    Общая база для всей команды разработчиков с Realtime-обновлениями задач на лету без перезагрузки страниц!
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Supabase credentials (if selected) */}
          {mode === 'supabase' && (
            <div className="space-y-3 p-3.5 rounded-xl bg-onyx-950/60 border border-onyx-800">
              <div className="flex items-center justify-between">
                <span className="font-medium text-onyx-300">Параметры проекта Supabase:</span>
                <a
                  href="https://supabase.com/dashboard"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300"
                >
                  <span>Открыть Supabase Dashboard</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>

              <div className="space-y-1">
                <label className="text-onyx-400">Project URL</label>
                <input
                  type="url"
                  placeholder="https://xyzcompany.supabase.co"
                  value={supabaseUrl}
                  onChange={(e) => setSupabaseUrl(e.target.value)}
                  className="w-full bg-onyx-900 border border-onyx-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-onyx-600 focus:outline-none focus:border-indigo-500"
                  required={mode === 'supabase'}
                />
              </div>

              <div className="space-y-1">
                <label className="text-onyx-400">Anon Public Key</label>
                <input
                  type="password"
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
                  value={supabaseAnonKey}
                  onChange={(e) => setSupabaseAnonKey(e.target.value)}
                  className="w-full bg-onyx-900 border border-onyx-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-onyx-600 focus:outline-none focus:border-indigo-500"
                  required={mode === 'supabase'}
                />
              </div>

              {/* Quick SQL schema copy */}
              <div className="pt-2 border-t border-onyx-800/60 flex items-center justify-between">
                <span className="text-[11px] text-onyx-400">Схема таблицы `tasks`:</span>
                <button
                  type="button"
                  onClick={handleCopySql}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-onyx-800 hover:bg-onyx-700 text-onyx-200 text-xs transition-colors"
                >
                  {copiedSql ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedSql ? 'SQL скопирован!' : 'Скопировать schema.sql'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Admin PIN config */}
          <div className="space-y-1.5 pt-2">
            <label className="font-semibold text-onyx-200 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
              <span>PIN-код администратора (Тимлида):</span>
            </label>
            <input
              type="text"
              value={adminPin}
              onChange={(e) => setAdminPin(e.target.value)}
              placeholder="1337"
              className="w-full sm:w-48 bg-onyx-950 border border-onyx-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
            <p className="text-[11px] text-onyx-500">
              Защищает переключение на роль Тимлида и удаление задач (по умолчанию `1337`).
            </p>
          </div>

          {/* Reset / Backup data tools */}
          <div className="pt-3 border-t border-onyx-800 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={async () => {
                if (confirm('Сбросить данные к начальным тестовым задачам?')) {
                  await resetDefaults();
                  alert('Тестовые данные восстановлены!');
                  handleClose();
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-onyx-950 hover:bg-onyx-800 text-onyx-400 hover:text-onyx-200 border border-onyx-800 text-xs transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Сбросить к демо-задачам</span>
            </button>

            <button
              type="button"
              onClick={exportBackup}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-onyx-950 hover:bg-onyx-800 text-onyx-400 hover:text-onyx-200 border border-onyx-800 text-xs transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Скачать JSON бэкап</span>
            </button>
          </div>

          {/* Submit */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-onyx-800">
            <button
              type="button"
              onClick={handleClose}
              className="px-3.5 py-2 rounded-xl bg-onyx-800 hover:bg-onyx-700 text-onyx-300 text-xs font-medium transition-colors"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/30 transition-all active:scale-95 disabled:opacity-50"
            >
              <span>{saving ? 'Сохранение...' : 'Применить настройки'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
