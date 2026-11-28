import React, { useState } from 'react';
import {
  Layers,
  Plus,
  SlidersHorizontal,
  Cloud,
  HardDrive,
  Download,
  Upload,
  User as UserIcon,
  ShieldAlert,
  Sparkles,
  LayoutGrid,
  List as ListIcon,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TaskContext';

export const Header: React.FC = () => {
  const { currentUser, isAdmin } = useAuth();
  const {
    tasks,
    storageMode,
    viewMode,
    setViewMode,
    setIsCreateModalOpen,
    setIsSettingsModalOpen,
    setIsAuthModalOpen,
    exportBackup,
    importBackup,
    resetDefaults,
  } = useTasks();

  const [importing, setImporting] = useState(false);

  const todoCount = tasks.filter((t) => t.status === 'todo').length;
  const inProgressCount = tasks.filter((t) => t.status === 'in_progress').length;
  const reviewCount = tasks.filter((t) => t.status === 'review').length;
  const doneCount = tasks.filter((t) => t.status === 'done').length;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        await importBackup(text);
        alert('Задачи успешно импортированы!');
      } catch (err: any) {
        alert(err.message || 'Ошибка при импорте');
      } finally {
        setImporting(false);
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <header className="sticky top-0 z-30 bg-onyx-950/80 backdrop-blur-md border-b border-onyx-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Logo & Status */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shadow-sm shadow-indigo-500/10">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white tracking-tight text-sm font-sans">
                    ONYX<span className="text-indigo-400">TRACKER</span>
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-onyx-800 text-onyx-400 border border-onyx-700/60">
                    v1.0
                  </span>
                </div>
              </div>
            </div>

            {/* Storage Sync Badge */}
            <button
              onClick={() => setIsSettingsModalOpen(true)}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-all duration-150 hover:border-onyx-600"
              style={{
                backgroundColor: storageMode === 'supabase' ? 'rgba(16, 185, 129, 0.08)' : 'rgba(245, 158, 11, 0.08)',
                borderColor: storageMode === 'supabase' ? 'rgba(16, 185, 129, 0.25)' : 'rgba(245, 158, 11, 0.25)',
                color: storageMode === 'supabase' ? '#34D399' : '#FBBF24',
              }}
              title="Нажмите для настройки базы данных"
            >
              {storageMode === 'supabase' ? (
                <>
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <Cloud className="w-3 h-3 ml-0.5" />
                  <span className="text-[11px]">Supabase Realtime</span>
                </>
              ) : (
                <>
                  <span className="inline-block w-2 h-2 rounded-full bg-amber-400/80"></span>
                  <HardDrive className="w-3 h-3 ml-0.5" />
                  <span className="text-[11px]">Local Demo</span>
                </>
              )}
            </button>
          </div>

          {/* Quick Metrics Bar */}
          <div className="hidden lg:flex items-center gap-3 text-xs text-onyx-400">
            <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-onyx-900 border border-onyx-800/80">
              <span className="w-1.5 h-1.5 rounded-full bg-onyx-500"></span>
              <span>Todo:</span>
              <span className="font-semibold text-onyx-200">{todoCount}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-onyx-900 border border-onyx-800/80">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
              <span>В работе:</span>
              <span className="font-semibold text-blue-400">{inProgressCount}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-onyx-900 border border-onyx-800/80">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
              <span>На проверке:</span>
              <span className="font-semibold text-amber-400">{reviewCount}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-onyx-900 border border-onyx-800/80">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span>Готово:</span>
              <span className="font-semibold text-emerald-400">{doneCount}</span>
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2">
            
            {/* View Switcher: Board vs List */}
            <div className="flex items-center p-0.5 rounded-lg bg-onyx-900 border border-onyx-800">
              <button
                onClick={() => setViewMode('board')}
                className={`p-1.5 rounded-md transition-all ${
                  viewMode === 'board'
                    ? 'bg-onyx-800 text-white shadow-sm'
                    : 'text-onyx-400 hover:text-onyx-200'
                }`}
                title="Доска (Board) [B]"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-md transition-all ${
                  viewMode === 'list'
                    ? 'bg-onyx-800 text-white shadow-sm'
                    : 'text-onyx-400 hover:text-onyx-200'
                }`}
                title="Список (List) [L]"
              >
                <ListIcon className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Export / Import Backup */}
            <div className="hidden sm:flex items-center gap-1">
              <button
                onClick={exportBackup}
                className="p-1.5 rounded-lg bg-onyx-900 border border-onyx-800 text-onyx-400 hover:text-onyx-200 hover:border-onyx-700 transition-colors"
                title="Скачать JSON бэкап"
              >
                <Download className="w-4 h-4" />
              </button>

              <label
                className="p-1.5 rounded-lg bg-onyx-900 border border-onyx-800 text-onyx-400 hover:text-onyx-200 hover:border-onyx-700 transition-colors cursor-pointer"
                title="Загрузить задачи из JSON"
              >
                <Upload className="w-4 h-4" />
                <input
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={handleFileUpload}
                  disabled={importing}
                />
              </label>
            </div>

            {/* Connection Settings */}
            <button
              onClick={() => setIsSettingsModalOpen(true)}
              className="p-1.5 rounded-lg bg-onyx-900 border border-onyx-800 text-onyx-400 hover:text-onyx-200 hover:border-onyx-700 transition-colors"
              title="Настройки подключения и БД"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            {/* User Profile / Switch Role */}
            <button
              onClick={() => setIsAuthModalOpen(true)}
              className="flex items-center gap-2 pl-2 pr-2.5 py-1 rounded-lg bg-onyx-900 border border-onyx-800 hover:border-onyx-700 transition-colors text-left"
              title="Сменить профиль или роль"
            >
              <div
                className="w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold text-white shadow-sm"
                style={{ backgroundColor: currentUser?.avatarColor || '#6366F1' }}
              >
                {currentUser?.nickname.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="hidden md:block">
                <div className="text-xs font-medium text-onyx-200 leading-tight">
                  {currentUser?.nickname || 'Гость'}
                </div>
                <div className="text-[10px] text-onyx-500 font-mono leading-none">
                  {isAdmin ? 'Тимлид (Admin)' : 'Разработчик'}
                </div>
              </div>
            </button>

            {/* Create Task Button (Admin can always create, developer can also suggest) */}
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-sm shadow-indigo-600/30 transition-all duration-150 active:scale-95"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span className="hidden sm:inline">Новая задача</span>
              <kbd className="hidden md:inline-block ml-1 px-1 rounded bg-indigo-700/60 text-[9px] font-mono text-indigo-200">
                C
              </kbd>
            </button>

          </div>

        </div>
      </div>
    </header>
  );
};
