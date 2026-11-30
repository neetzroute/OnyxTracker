import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Layers,
  Search,
  Plus,
  Filter,
  CheckCircle2,
  Clock,
  PlayCircle,
  Eye,
  AlertCircle,
  Flame,
  CheckSquare,
  User as UserIcon,
  MessageSquare,
  ExternalLink,
  Copy,
  Check,
  RotateCcw,
  Trash2,
  X,
  SlidersHorizontal,
  ChevronRight,
  Send,
  Activity as ActivityIcon,
  Sparkles,
  LayoutList,
  Columns3,
  LogOut,
  Hash,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TaskContext';
import { Task, TaskPriority, TaskStatus } from '../types';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { formatRelativeTime } from '../utils/date';

export const VariantLinear: React.FC = () => {
  const { currentUser, isAdmin, logout, registeredUsers } = useAuth();
  const {
    tasks,
    filteredTasks,
    filter,
    setFilter,
    updateTask,
    deleteTask,
    claimTask,
    approveDone,
    reopenTask,
    addComment,
    changeTaskStatus,
    setIsCreateModalOpen,
    setCompleteModalTaskId,
    setIsSettingsModalOpen,
    setIsAuthModalOpen,
  } = useTasks();

  // Active view tab: 'all' | 'my' | 'urgent' | 'review' | 'done'
  const [activeView, setActiveView] = useState<'all' | 'my' | 'urgent' | 'review' | 'done'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Inspector selected task
  const activeTask = useMemo(() => {
    if (!selectedId) return null;
    return tasks.find((t) => t.id === selectedId) || null;
  }, [tasks, selectedId]);

  // Sync title value when active task changes
  useEffect(() => {
    if (activeTask) {
      setTitleValue(activeTask.title);
      setEditingTitle(false);
    }
  }, [activeTask?.id]);

  // Compute view-filtered tasks
  const displayTasks = useMemo(() => {
    return filteredTasks.filter((t) => {
      if (activeView === 'my') {
        return t.assignee_name?.toLowerCase() === currentUser?.nickname.toLowerCase();
      }
      if (activeView === 'urgent') {
        return t.priority === 'urgent' || t.priority === 'high';
      }
      if (activeView === 'review') {
        return t.status === 'review';
      }
      if (activeView === 'done') {
        return t.status === 'done';
      }
      // 'all': active tasks
      return t.status !== 'done';
    });
  }, [filteredTasks, activeView, currentUser]);

  // Counts for sidebar badges
  const myCount = tasks.filter(
    (t) => t.status !== 'done' && t.assignee_name?.toLowerCase() === currentUser?.nickname.toLowerCase()
  ).length;
  const urgentCount = tasks.filter((t) => t.status !== 'done' && (t.priority === 'urgent' || t.priority === 'high')).length;
  const reviewCount = tasks.filter((t) => t.status === 'review').length;
  const activeCount = tasks.filter((t) => t.status !== 'done').length;

  const handleCopyRelease = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSaveTitle = async () => {
    if (activeTask && titleValue.trim() && titleValue.trim() !== activeTask.title) {
      await updateTask(activeTask.id, { title: titleValue.trim() });
    }
    setEditingTitle(false);
  };

  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTask || !commentText.trim()) return;
    await addComment(activeTask.id, commentText.trim());
    setCommentText('');
  };

  // Keyboard navigation up / down
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'c' && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
      e.preventDefault();
      setIsCreateModalOpen(true);
    }
  };

  return (
    <div
      onKeyDown={handleKeyDown}
      className="flex h-screen w-full bg-zinc-950 text-zinc-100 font-sans overflow-hidden select-none"
    >
      {/* ============================================================== */}
      {/* 1. LEFT NAVIGATION RAIL (Compact, high-density, Linear-style) */}
      {/* ============================================================== */}
      <aside className="w-60 shrink-0 border-r border-zinc-850/80 bg-zinc-950 flex flex-col justify-between">
        <div className="flex flex-col min-h-0">
          {/* Workspace Title */}
          <div className="h-14 px-4 flex items-center justify-between border-b border-zinc-850/60">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-teal-500/10 border border-teal-500/25 flex items-center justify-center text-teal-400">
                <Layers className="w-4 h-4" />
              </div>
              <div className="flex flex-col">
                <span className="font-semibold text-xs text-white leading-tight">Onyx Tracker</span>
                <span className="text-[10px] text-teal-400 font-mono flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse"></span>
                  Supabase Live
                </span>
              </div>
            </div>

            <button
              onClick={() => setIsSettingsModalOpen(true)}
              className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-300 hover:bg-zinc-850 transition-colors"
              title="Настройки"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Quick Create Button */}
          <div className="p-3">
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-teal-500/10 hover:bg-teal-500/15 border border-teal-500/30 text-teal-300 text-xs font-semibold shadow-sm transition-all active:scale-[0.98]"
            >
              <div className="flex items-center gap-2">
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Новая задача</span>
              </div>
              <kbd className="px-1.5 py-0.5 rounded bg-teal-500/20 text-[10px] font-mono text-teal-200">
                C
              </kbd>
            </button>
          </div>

          {/* Smart Views Navigation */}
          <div className="px-2 py-1 space-y-0.5 text-xs font-medium">
            <div className="px-2 py-1 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
              Представления
            </div>

            <button
              onClick={() => setActiveView('all')}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors ${
                activeView === 'all'
                  ? 'bg-zinc-850 text-white font-semibold shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
              }`}
            >
              <div className="flex items-center gap-2">
                <LayoutList className="w-3.5 h-3.5 text-zinc-400" />
                <span>Все задачи</span>
              </div>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-zinc-800 text-zinc-400 font-mono">
                {activeCount}
              </span>
            </button>

            <button
              onClick={() => setActiveView('my')}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors ${
                activeView === 'my'
                  ? 'bg-zinc-850 text-white font-semibold shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
              }`}
            >
              <div className="flex items-center gap-2">
                <UserIcon className="w-3.5 h-3.5 text-teal-400" />
                <span>Мои задачи</span>
              </div>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-zinc-800 text-teal-300 font-mono">
                {myCount}
              </span>
            </button>

            <button
              onClick={() => setActiveView('urgent')}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors ${
                activeView === 'urgent'
                  ? 'bg-zinc-850 text-white font-semibold shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
              }`}
            >
              <div className="flex items-center gap-2">
                <Flame className="w-3.5 h-3.5 text-rose-400" />
                <span>Срочные</span>
              </div>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-zinc-800 text-rose-300 font-mono">
                {urgentCount}
              </span>
            </button>

            <button
              onClick={() => setActiveView('review')}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors ${
                activeView === 'review'
                  ? 'bg-zinc-850 text-white font-semibold shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
              }`}
            >
              <div className="flex items-center gap-2">
                <Eye className="w-3.5 h-3.5 text-amber-400" />
                <span>На проверке</span>
              </div>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-zinc-800 text-amber-300 font-mono">
                {reviewCount}
              </span>
            </button>

            <button
              onClick={() => setActiveView('done')}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors ${
                activeView === 'done'
                  ? 'bg-zinc-850 text-white font-semibold shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
              }`}
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Выполненные</span>
              </div>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-zinc-800 text-zinc-500 font-mono">
                {tasks.filter((t) => t.status === 'done').length}
              </span>
            </button>
          </div>

          {/* Team Members List */}
          <div className="px-2 pt-4 pb-2 text-xs">
            <div className="px-2 py-1 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider flex items-center justify-between">
              <span>Команда</span>
              <span className="text-zinc-600">{registeredUsers.length}</span>
            </div>
            <div className="space-y-1 mt-1 max-h-40 overflow-y-auto pr-1">
              {registeredUsers.map((u) => {
                const isSelected = filter.assignee === u.username;
                const isSelf = currentUser?.nickname.toLowerCase() === u.username.toLowerCase();
                return (
                  <button
                    key={u.username}
                    onClick={() =>
                      setFilter((prev) => ({
                        ...prev,
                        assignee: isSelected ? 'all' : u.username,
                      }))
                    }
                    className={`w-full flex items-center justify-between px-2 py-1 rounded-lg text-left transition-colors ${
                      isSelected
                        ? 'bg-zinc-850 text-white font-medium'
                        : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <div className="w-5 h-5 rounded-md bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[10px] font-bold text-zinc-300 shrink-0">
                        {u.username.charAt(0).toUpperCase()}
                      </div>
                      <span className="truncate">{u.username}</span>
                      {isSelf && <span className="text-[9px] text-zinc-500">Вы</span>}
                    </div>
                    <span className="text-[9px] px-1 rounded bg-zinc-850 text-zinc-500">
                      {u.role === 'admin' ? 'Тимлид' : 'Дев'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* User Profile Bar at bottom */}
        {currentUser && (
          <div className="p-3 border-t border-zinc-850/80 flex items-center justify-between">
            <button
              onClick={() => setIsAuthModalOpen(true)}
              className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-850 transition-colors text-left truncate flex-1"
            >
              <div
                className="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0"
                style={{ backgroundColor: currentUser.avatarColor || '#38aafb' }}
              >
                {currentUser.nickname.charAt(0).toUpperCase()}
              </div>
              <div className="truncate">
                <div className="text-xs font-semibold text-zinc-200 truncate leading-tight">
                  {currentUser.nickname}
                </div>
                <div className="text-[10px] text-zinc-500 capitalize">
                  {currentUser.role === 'admin' ? 'Тимлид' : 'Разработчик'}
                </div>
              </div>
            </button>
            <button
              onClick={logout}
              className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-zinc-850 transition-colors"
              title="Выйти"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </aside>

      {/* ============================================================== */}
      {/* 2. MIDDLE MASTER PANE (High-Density Linear List / Table)        */}
      {/* ============================================================== */}
      <main className="flex-1 min-w-0 flex flex-col bg-zinc-950 overflow-hidden">
        {/* Top Control Bar */}
        <header className="h-14 px-6 border-b border-zinc-850/80 flex items-center justify-between shrink-0 gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Поиск по задачам, тегам или автору..."
                value={filter.search}
                onChange={(e) => setFilter((prev) => ({ ...prev, search: e.target.value }))}
                className="w-full bg-zinc-900/80 border border-zinc-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          {/* Quick Filter Indicators */}
          <div className="flex items-center gap-2">
            {/* Priority filter */}
            <select
              value={filter.priority}
              onChange={(e) => setFilter((prev) => ({ ...prev, priority: e.target.value as any }))}
              className="bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1 text-xs text-zinc-300 focus:outline-none focus:border-teal-500 cursor-pointer"
            >
              <option value="all">Любой приоритет</option>
              <option value="urgent">🔥 Срочно</option>
              <option value="high">⚡ Высокий</option>
              <option value="medium">🟡 Средний</option>
              <option value="low">⚪ Низкий</option>
            </select>

            {/* Clear filters if active */}
            {(filter.search || filter.priority !== 'all' || filter.assignee !== 'all') && (
              <button
                onClick={() => setFilter({ search: '', status: 'all', priority: 'all', tag: 'all', assignee: 'all', onlyMine: false })}
                className="text-[11px] text-zinc-500 hover:text-white px-2 py-1 rounded bg-zinc-900 border border-zinc-800 transition-colors"
              >
                Сброс
              </button>
            )}
          </div>
        </header>

        {/* Task List Table Header */}
        <div className="px-6 py-2 border-b border-zinc-850/60 bg-zinc-950/60 flex items-center justify-between text-[11px] font-semibold text-zinc-500 uppercase tracking-wider shrink-0">
          <div className="flex items-center gap-3">
            <span>Задачи ({displayTasks.length})</span>
          </div>
          <div className="flex items-center gap-6">
            <span className="hidden sm:inline">Исполнитель</span>
            <span className="hidden md:inline">Обновлено</span>
          </div>
        </div>

        {/* Task List Rows */}
        <div className="flex-1 overflow-y-auto divide-y divide-zinc-850/40">
          {displayTasks.length > 0 ? (
            displayTasks.map((t) => {
              const isSelected = selectedId === t.id;
              const checklistMatches = t.description ? t.description.match(/^(\s*)(?:[-*]\s*)?\[([ xX])\]/gm) || [] : [];
              const checklistTotal = checklistMatches.length;
              const checklistDone = t.description ? (t.description.match(/^(\s*)(?:[-*]\s*)?\[[xX]\]/gm) || []).length : 0;

              return (
                <div
                  key={t.id}
                  onClick={() => setSelectedId(t.id)}
                  className={`group px-6 py-3 flex items-center justify-between cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-zinc-850/70 border-l-2 border-teal-400 pl-[22px]'
                      : 'hover:bg-zinc-900/60'
                  }`}
                >
                  {/* Left: Status icon, ID, Title, Badges */}
                  <div className="flex items-center gap-3 min-w-0 pr-4">
                    {/* Status Dot / Icon */}
                    {t.status === 'todo' && (
                      <span className="w-2.5 h-2.5 rounded-full border border-zinc-500 shrink-0" title="К выполнению" />
                    )}
                    {t.status === 'in_progress' && (
                      <span className="w-2.5 h-2.5 rounded-full bg-teal-400 shrink-0 animate-pulse" title="В работе" />
                    )}
                    {t.status === 'review' && (
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" title="На проверке" />
                    )}
                    {t.status === 'done' && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    )}

                    {/* Task ID */}
                    <span className="font-mono text-xs text-zinc-500 shrink-0 group-hover:text-zinc-300">
                      {t.id}
                    </span>

                    {/* Title */}
                    <span
                      className={`text-xs font-medium truncate ${
                        t.status === 'done' ? 'line-through text-zinc-500' : 'text-zinc-200 group-hover:text-white'
                      }`}
                    >
                      {t.title}
                    </span>

                    {/* Tags */}
                    {t.tags.length > 0 && (
                      <div className="hidden sm:flex items-center gap-1 shrink-0">
                        {t.tags.slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="px-1.5 py-0.2 rounded bg-zinc-850 border border-zinc-750 text-[10px] text-zinc-400"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Checklist badge */}
                    {checklistTotal > 0 && (
                      <span
                        className={`hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.2 rounded border shrink-0 ${
                          checklistDone === checklistTotal
                            ? 'bg-teal-500/15 text-teal-300 border-teal-500/30'
                            : 'bg-zinc-850 text-zinc-400 border-zinc-750'
                        }`}
                      >
                        <CheckSquare className="w-2.5 h-2.5 text-teal-400" />
                        <span>
                          {checklistDone}/{checklistTotal}
                        </span>
                      </span>
                    )}
                  </div>

                  {/* Right: Priority, Assignee, Date */}
                  <div className="flex items-center gap-4 shrink-0 text-xs">
                    {/* Priority badge */}
                    {t.priority === 'urgent' && <span className="text-[10px] text-rose-400 font-bold">Срочно</span>}
                    {t.priority === 'high' && <span className="text-[10px] text-amber-400 font-semibold">Высокий</span>}

                    {/* Assignee Avatar */}
                    <div className="flex items-center gap-1.5 w-24 truncate">
                      <div className="w-5 h-5 rounded-md bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[10px] font-bold text-zinc-300 shrink-0">
                        {t.assignee_name ? t.assignee_name.charAt(0).toUpperCase() : '?'}
                      </div>
                      <span className="text-zinc-400 text-xs truncate">
                        {t.assignee_name || '—'}
                      </span>
                    </div>

                    {/* Relative date */}
                    <span className="text-zinc-500 text-[11px] font-mono hidden md:inline w-20 text-right">
                      {formatRelativeTime(t.updated_at)}
                    </span>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-12 text-center text-zinc-500 text-xs flex flex-col items-center justify-center">
              <AlertCircle className="w-8 h-8 text-zinc-600 mb-2 stroke-1" />
              <span>Задачи не найдены</span>
            </div>
          )}
        </div>
      </main>

      {/* ============================================================== */}
      {/* 3. RIGHT INSPECTOR SPLIT-PANE (Live inline detail, no modal)   */}
      {/* ============================================================== */}
      {activeTask ? (
        <aside className="w-96 lg:w-[480px] shrink-0 border-l border-zinc-850/80 bg-zinc-950 flex flex-col h-full overflow-hidden animate-fade-in shadow-2xl">
          {/* Inspector Header */}
          <div className="h-14 px-5 border-b border-zinc-850/80 flex items-center justify-between shrink-0 bg-zinc-950">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded-md">
                {activeTask.id}
              </span>

              {/* Status Selector */}
              <select
                value={activeTask.status}
                onChange={(e) => changeTaskStatus(activeTask.id, e.target.value as TaskStatus)}
                className="bg-zinc-900 border border-zinc-800 rounded-lg text-xs font-semibold text-zinc-200 px-2.5 py-1 focus:outline-none focus:border-teal-500 cursor-pointer"
              >
                <option value="todo">К выполнению</option>
                <option value="in_progress">В работе</option>
                <option value="review">На проверке</option>
                <option value="done">Завершено</option>
              </select>

              {/* Priority Selector */}
              <select
                value={activeTask.priority}
                onChange={(e) => updateTask(activeTask.id, { priority: e.target.value as TaskPriority })}
                className="bg-zinc-900 border border-zinc-800 rounded-lg text-xs font-semibold text-zinc-300 px-2.5 py-1 focus:outline-none focus:border-teal-500 cursor-pointer"
              >
                <option value="urgent">🔥 Срочно</option>
                <option value="high">⚡ Высокий</option>
                <option value="medium">🟡 Средний</option>
                <option value="low">⚪ Низкий</option>
              </select>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  if (confirm(`Удалить задачу ${activeTask.id}?`)) {
                    deleteTask(activeTask.id);
                    setSelectedId(null);
                  }
                }}
                className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-zinc-850 transition-colors"
                title="Удалить задачу"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setSelectedId(null)}
                className="p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-zinc-850 transition-colors"
                title="Закрыть панель"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Inspector Body (Scrollable) */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
            {/* Title (Inline editable) */}
            <div>
              {editingTitle ? (
                <input
                  type="text"
                  value={titleValue}
                  onChange={(e) => setTitleValue(e.target.value)}
                  onBlur={handleSaveTitle}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveTitle()}
                  autoFocus
                  className="w-full bg-zinc-900 border border-teal-500 rounded-xl px-3 py-2 text-sm font-bold text-white focus:outline-none"
                />
              ) : (
                <h2
                  onClick={() => setEditingTitle(true)}
                  className="text-sm font-bold text-white leading-snug cursor-pointer hover:text-teal-300 transition-colors"
                  title="Нажмите для редактирования"
                >
                  {activeTask.title}
                </h2>
              )}
            </div>

            {/* Release Link Banner (if present) */}
            {activeTask.release_url && (
              <div className="p-3 rounded-xl bg-teal-500/10 border border-teal-500/25 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 truncate">
                  <ExternalLink className="w-4 h-4 text-teal-400 shrink-0" />
                  <span className="font-mono text-xs text-teal-300 truncate">
                    {activeTask.release_url}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => handleCopyRelease(activeTask.release_url!)}
                    className="p-1 rounded bg-teal-500/20 text-teal-300 hover:text-white text-[11px]"
                    title="Копировать"
                  >
                    {copiedLink ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  </button>
                  <a
                    href={activeTask.release_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1 rounded bg-teal-500/20 text-teal-300 hover:text-white text-[11px]"
                    title="Открыть"
                  >
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            )}

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap gap-2">
              {activeTask.status === 'todo' && (
                <button
                  onClick={() => claimTask(activeTask.id)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-zinc-850 hover:bg-zinc-800 text-teal-300 font-semibold border border-teal-500/30 transition-all"
                >
                  <PlayCircle className="w-4 h-4 text-teal-400" />
                  <span>Взять в работу</span>
                </button>
              )}

              {activeTask.status === 'in_progress' && (
                <button
                  onClick={() => setCompleteModalTaskId(activeTask.id)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-teal-500 hover:bg-teal-600 text-white font-semibold shadow-md shadow-teal-500/20 transition-all"
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>Завершить (Релиз)</span>
                </button>
              )}

              {activeTask.status === 'review' && (
                <>
                  <button
                    onClick={() => reopenTask(activeTask.id)}
                    className="flex-1 flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-zinc-850 hover:bg-zinc-800 text-amber-300 font-medium border border-zinc-750 transition-all"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                    <span>Доработка</span>
                  </button>
                  <button
                    onClick={() => approveDone(activeTask.id)}
                    className="flex-1 flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-teal-500 hover:bg-teal-600 text-white font-semibold shadow-md shadow-teal-500/20 transition-all"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Принять</span>
                  </button>
                </>
              )}
            </div>

            {/* Description & Interactive Checklists */}
            <div className="space-y-2">
              <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                Описание и чек-лист
              </span>
              <div className="bg-zinc-900/50 border border-zinc-850 rounded-xl p-3.5 min-h-[90px]">
                {activeTask.description ? (
                  <MarkdownRenderer
                    content={activeTask.description}
                    onContentChange={(newDesc) => updateTask(activeTask.id, { description: newDesc })}
                  />
                ) : (
                  <span className="text-zinc-600 italic">Описание отсутствует</span>
                )}
              </div>
            </div>

            {/* Meta Properties (Assignee, Creator, Tags) */}
            <div className="p-3.5 rounded-xl bg-zinc-900/40 border border-zinc-850 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Исполнитель:</span>
                <input
                  type="text"
                  placeholder="Имя разработчика"
                  defaultValue={activeTask.assignee_name || ''}
                  onBlur={(e) => updateTask(activeTask.id, { assignee_name: e.target.value.trim() || null })}
                  onKeyDown={(e) =>
                    e.key === 'Enter' &&
                    updateTask(activeTask.id, { assignee_name: (e.target as HTMLInputElement).value.trim() || null })
                  }
                  className="bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1 text-xs text-white w-40 text-right focus:outline-none focus:border-teal-500 font-medium"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Поставил:</span>
                <span className="text-zinc-300 font-medium">{activeTask.creator_name}</span>
              </div>
            </div>

            {/* Activity Stream */}
            <div className="space-y-2 pt-2 border-t border-zinc-850">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Обсуждение ({activeTask.activity.length})</span>
                </span>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {activeTask.activity.map((act) => (
                  <div key={act.id} className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-850 text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-zinc-200">{act.author_name}</span>
                      <span className="text-[10px] text-zinc-500 font-mono">
                        {formatRelativeTime(act.created_at)}
                      </span>
                    </div>
                    <p className="text-zinc-300 leading-relaxed">{act.content}</p>
                  </div>
                ))}
              </div>

              {/* Comment Input */}
              <form onSubmit={handleSendComment} className="flex gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Написать сообщение..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-500"
                />
                <button
                  type="submit"
                  disabled={!commentText.trim()}
                  className="p-2 rounded-xl bg-teal-500 hover:bg-teal-600 disabled:opacity-40 text-white transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>
        </aside>
      ) : null}
    </div>
  );
};
