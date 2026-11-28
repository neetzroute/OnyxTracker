import React, { useState } from 'react';
import {
  X,
  Database,
  Cloud,
  HardDrive,
  ShieldCheck,
  RotateCcw,
  Download,
  Copy,
  Check,
  ExternalLink,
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
              <span className="text-xs text-zinc-400">Настройки источника данных для команды</span>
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
            <label className="font-semibold text-zinc-200">Режим синхронизации:</label>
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
                    Данные сохраняются в браузере (localStorage). Не требует внешних сервисов.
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
                    <span>Облако (Supabase)</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    Общая база для всей команды с Realtime-синхронизацией изменений.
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
                  <span>Supabase Dashboard</span>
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
                <span className="text-[11px] text-zinc-400">SQL-схема для таблицы `tasks`:</span>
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

          {/* Admin PIN */}
          <div className="space-y-1.5 pt-2">
            <label className="font-semibold text-zinc-200 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
              <span>PIN-код администратора (Тимлида):</span>
            </label>
            <input
              type="text"
              value={adminPin}
              onChange={(e) => setAdminPin(e.target.value)}
              placeholder="1337"
              className="w-full sm:w-48 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-teal-500 font-mono"
            />
            <p className="text-[11px] text-zinc-500">
              По умолчанию PIN равен <code className="text-teal-400">1337</code>.
            </p>
          </div>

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
