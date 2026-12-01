import React, { useState } from 'react';
import {
  Layers,
  Plus,
  SlidersHorizontal,
  Download,
  Upload,
  LogOut,
  LayoutGrid,
  List as ListIcon,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TaskContext';

export const Header: React.FC = () => {
  const { currentUser, isAdmin, logout } = useAuth();
  const {
    tasks,
    viewMode,
    setViewMode,
    setIsCreateModalOpen,
    setIsSettingsModalOpen,
    setIsAuthModalOpen,
    exportBackup,
    importBackup,
  } = useTasks();

  const [importing, setImporting] = useState(false);

  // Active tasks only
  const todoCount = tasks.filter((t) => t.status === 'todo').length;
  const inProgressCount = tasks.filter((t) => t.status === 'in_progress').length;
  const reviewCount = tasks.filter((t) => t.status === 'review').length;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        await importBackup(text);
        alert('Задачи успешно импортированы');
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
    <header className="sticky top-0 z-30 bg-zinc-950/95 backdrop-blur-md border-b border-zinc-800">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2 sm:gap-4">
          
          {/* Logo */}
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex items-center gap-2 sm:gap-2.5 select-none shrink-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
                <Layers className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="font-manrope text-base sm:text-lg font-bold tracking-tight text-white">
                Onyx<span className="text-teal-400">Tracker</span>
              </span>
            </div>

            {/* Quick Metrics (Active stages only, shown on xl+ so header never overlaps) */}
            <div className="hidden xl:flex items-center gap-1.5 text-xs shrink-0">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-zinc-500 shrink-0"></span>
                <span>К вып.:</span>
                <span className="font-semibold text-white">{todoCount}</span>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-teal-400 shrink-0"></span>
                <span>В работе:</span>
                <span className="font-semibold text-teal-400">{inProgressCount}</span>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0"></span>
                <span>Проверка:</span>
                <span className="font-semibold text-amber-400">{reviewCount}</span>
              </div>
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            
            {/* View Switcher: Desktop (sm+) */}
            <div className="hidden sm:flex items-center p-1 rounded-xl bg-zinc-900 border border-zinc-800">
              <button
                onClick={() => setViewMode('board')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  viewMode === 'board'
                    ? 'bg-zinc-800 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Доска</span>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  viewMode === 'list'
                    ? 'bg-zinc-800 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <ListIcon className="w-3.5 h-3.5" />
                <span>Список</span>
              </button>
              <button
                onClick={() => setViewMode('analytics')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  viewMode === 'analytics'
                    ? 'bg-zinc-800 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-white'
                }`}
                title="Аналитика и архив завершённых задач"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Аналитика</span>
              </button>
            </div>

            {/* Quick Export / Import Backup */}
            <div className="hidden sm:flex items-center gap-1">
              <button
                onClick={exportBackup}
                className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-850 transition-colors"
                title="Экспорт резервной копии JSON"
              >
                <Download className="w-4 h-4" />
              </button>

              <label
                className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-850 transition-colors cursor-pointer"
                title="Импорт задач из JSON"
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

            {/* Connection / Database Settings */}
            <button
              onClick={() => setIsSettingsModalOpen(true)}
              className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-850 transition-colors"
              title="Настройки хранилища и базы данных"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            {/* User Profile */}
            {currentUser && (
              <div className="flex items-center gap-0.5 sm:gap-1 bg-zinc-900 border border-zinc-800 rounded-xl p-1">
                <button
                  onClick={() => setIsAuthModalOpen(true)}
                  className="flex items-center gap-2 px-1.5 sm:px-2.5 py-1 rounded-lg hover:bg-zinc-800 transition-colors text-left"
                  title="Сменить профиль или роль"
                >
                  <div
                    className="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold text-white"
                    style={{ backgroundColor: currentUser?.avatarColor || '#38aafb' }}
                  >
                    {currentUser.nickname.charAt(0).toUpperCase()}
                  </div>
                  <div className="hidden md:block">
                    <div className="text-xs font-semibold text-zinc-200 leading-tight">
                      {currentUser.nickname}
                    </div>
                    <div className="text-[10px] text-zinc-500 leading-none">
                      {isAdmin ? 'Тимлид' : 'Разработчик'}
                    </div>
                  </div>
                </button>
                <button
                  onClick={logout}
                  className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-zinc-800 transition-colors"
                  title="Выйти из аккаунта"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Create Task Button */}
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-600 active:scale-95 text-white font-medium text-xs shadow-md shadow-teal-500/20 transition-all cursor-pointer"
              title="Создать задачу"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span className="font-semibold hidden xs:inline sm:inline">Задача</span>
              <kbd className="hidden md:inline-block ml-1 px-1.5 py-0.5 rounded bg-teal-600/60 text-[9px] font-mono text-teal-100">
                C
              </kbd>
            </button>

          </div>

        </div>

        {/* Mobile View Switcher Bar (< sm) */}
        <div className="sm:hidden pb-2.5">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800">
            <button
              onClick={() => setViewMode('board')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                viewMode === 'board'
                  ? 'bg-zinc-800 text-white shadow-sm'
                  : 'text-zinc-400'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Доска</span>
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                viewMode === 'list'
                  ? 'bg-zinc-800 text-white shadow-sm'
                  : 'text-zinc-400'
              }`}
            >
              <ListIcon className="w-3.5 h-3.5" />
              <span>Список</span>
            </button>
            <button
              onClick={() => setViewMode('analytics')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                viewMode === 'analytics'
                  ? 'bg-zinc-800 text-white shadow-sm'
                  : 'text-zinc-400'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Аналитика</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
