import React, { useState } from 'react';
import {
  Layers,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageSquare,
  Check,
  RotateCcw,
  SlidersHorizontal,
  LogOut,
  X,
  PlayCircle,
  Copy,
  CheckSquare,
  User,
  Sparkles,
  Send,
  Trash2,
  Circle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TaskContext';
import { Task, TaskPriority, TaskStatus } from '../types';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { formatRelativeTime } from '../utils/date';

export const VariantStudio: React.FC = () => {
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

  const [activeStage, setActiveStage] = useState<'all' | 'todo' | 'in_progress' | 'review'>('all');
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'details' | 'chat'>('details');
  const [commentInput, setCommentInput] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const selectedTask = tasks.find((t) => t.id === detailTaskId) || null;

  // Filter tasks based on stage
  const visibleTasks = filteredTasks.filter((t) => {
    if (activeStage === 'all') return t.status !== 'done';
    return t.status === activeStage;
  });

  const todoList = filteredTasks.filter((t) => t.status === 'todo');
  const inProgressList = filteredTasks.filter((t) => t.status === 'in_progress');
  const reviewList = filteredTasks.filter((t) => t.status === 'review');

  const handleCopy = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask || !commentInput.trim()) return;
    await addComment(selectedTask.id, commentInput.trim());
    setCommentInput('');
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans select-none relative overflow-x-hidden">
      {/* Background ambient lighting */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-64 bg-teal-500/5 blur-[120px] pointer-events-none rounded-full" />

      {/* ============================================================== */}
      {/* 1. FLOATING ISLAND HEADER                                       */}
      {/* ============================================================== */}
      <header className="sticky top-4 z-30 max-w-6xl mx-auto w-full px-4">
        <div className="backdrop-blur-xl bg-zinc-900/85 border border-zinc-800/90 shadow-2xl rounded-2xl px-4 py-2.5 flex items-center justify-between gap-4">
          {/* Logo & Brand */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-xs text-white tracking-wide">Onyx Studio</span>
              <span className="text-[10px] text-zinc-400 font-mono">
                {tasks.filter((t) => t.status !== 'done').length} активных задач
              </span>
            </div>
          </div>

          {/* Center Stage Pill Selector */}
          <div className="hidden md:flex items-center p-1 bg-zinc-950/80 rounded-xl border border-zinc-800/70 text-xs font-medium">
            <button
              onClick={() => setActiveStage('all')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeStage === 'all' ? 'bg-zinc-800 text-white shadow-sm font-semibold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Все доски
            </button>
            <button
              onClick={() => setActiveStage('todo')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                activeStage === 'todo' ? 'bg-zinc-800 text-white shadow-sm font-semibold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <span>К выполнению</span>
              <span className="text-[10px] px-1 rounded bg-zinc-700/60 font-mono">{todoList.length}</span>
            </button>
            <button
              onClick={() => setActiveStage('in_progress')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                activeStage === 'in_progress' ? 'bg-teal-500/20 text-teal-300 font-semibold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <span>В разработке</span>
              <span className="text-[10px] px-1 rounded bg-teal-500/30 font-mono">{inProgressList.length}</span>
            </button>
            <button
              onClick={() => setActiveStage('review')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                activeStage === 'review' ? 'bg-amber-500/20 text-amber-300 font-semibold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <span>На проверке</span>
              <span className="text-[10px] px-1 rounded bg-amber-500/30 font-mono">{reviewList.length}</span>
            </button>
          </div>

          {/* Search & Actions */}
          <div className="flex items-center gap-2.5">
            <div className="relative hidden sm:block w-44">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Поиск..."
                value={filter.search}
                onChange={(e) => setFilter((prev) => ({ ...prev, search: e.target.value }))}
                className="w-full bg-zinc-950/80 border border-zinc-800 rounded-xl pl-8 pr-2.5 py-1 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-500"
              />
            </div>

            {/* Create Task Button */}
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-600 active:scale-95 text-white text-xs font-semibold shadow-lg shadow-teal-500/20 transition-all"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Создать</span>
            </button>

            {/* Profile Avatar */}
            {currentUser && (
              <button
                onClick={() => setIsAuthModalOpen(true)}
                className="w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs text-white shadow-sm"
                style={{ backgroundColor: currentUser.avatarColor || '#38aafb' }}
                title={`${currentUser.nickname} (${currentUser.role})`}
              >
                {currentUser.nickname.charAt(0).toUpperCase()}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ============================================================== */}
      {/* 2. MODERN GRID CANVAS                                          */}
      {/* ============================================================== */}
      <main className="max-w-6xl mx-auto w-full px-4 pt-6 pb-20 flex-1">
        {activeStage === 'all' ? (
          /* Kanban 3 Columns Layout with sleek cards */
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Column 1: Todo */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between px-2 text-xs font-semibold text-zinc-400">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-zinc-500"></span>
                  <span>К выполнению</span>
                </div>
                <span className="text-[11px] font-mono text-zinc-500 px-1.5 py-0.5 rounded-md bg-zinc-900 border border-zinc-800">
                  {todoList.length}
                </span>
              </div>
              <div className="space-y-3">
                {todoList.map((task) => (
                  <StudioCard key={task.id} task={task} onSelect={() => setDetailTaskId(task.id)} />
                ))}
              </div>
            </div>

            {/* Column 2: In Progress */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between px-2 text-xs font-semibold text-teal-400">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse"></span>
                  <span>В разработке</span>
                </div>
                <span className="text-[11px] font-mono text-teal-300 px-1.5 py-0.5 rounded-md bg-teal-500/10 border border-teal-500/20">
                  {inProgressList.length}
                </span>
              </div>
              <div className="space-y-3">
                {inProgressList.map((task) => (
                  <StudioCard key={task.id} task={task} onSelect={() => setDetailTaskId(task.id)} />
                ))}
              </div>
            </div>

            {/* Column 3: Review */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between px-2 text-xs font-semibold text-amber-400">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                  <span>На проверке</span>
                </div>
                <span className="text-[11px] font-mono text-amber-300 px-1.5 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20">
                  {reviewList.length}
                </span>
              </div>
              <div className="space-y-3">
                {reviewList.map((task) => (
                  <StudioCard key={task.id} task={task} onSelect={() => setDetailTaskId(task.id)} />
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Filtered Single Column Grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleTasks.map((task) => (
              <StudioCard key={task.id} task={task} onSelect={() => setDetailTaskId(task.id)} />
            ))}
          </div>
        )}
      </main>

      {/* ============================================================== */}
      {/* 3. SLIDE-OVER RIGHT SHEET (DETAILS & COMMENTS)                 */}
      {/* ============================================================== */}
      {selectedTask && (
        <div
          onClick={() => setDetailTaskId(null)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl h-full bg-zinc-950 border-l border-zinc-800 shadow-2xl flex flex-col overflow-hidden animate-slide-left"
          >
            {/* Sheet Header */}
            <div className="p-5 border-b border-zinc-800 flex items-center justify-between bg-zinc-950 shrink-0">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2.5 py-1 rounded-lg">
                  {selectedTask.id}
                </span>
                <span className="text-xs text-zinc-400">
                  Создал: <b className="text-zinc-200">{selectedTask.creator_name}</b>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (confirm(`Удалить ${selectedTask.id}?`)) {
                      deleteTask(selectedTask.id);
                      setDetailTaskId(null);
                    }
                  }}
                  className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-zinc-850 transition-colors"
                  title="Удалить"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDetailTaskId(null)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-850 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Tabs Switcher */}
            <div className="flex border-b border-zinc-850 px-6 gap-6 text-xs font-semibold shrink-0">
              <button
                onClick={() => setActiveTab('details')}
                className={`py-3 border-b-2 transition-colors ${
                  activeTab === 'details' ? 'border-teal-400 text-white' : 'border-transparent text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Задача и чек-лист
              </button>
              <button
                onClick={() => setActiveTab('chat')}
                className={`py-3 border-b-2 flex items-center gap-1.5 transition-colors ${
                  activeTab === 'chat' ? 'border-teal-400 text-white' : 'border-transparent text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Чат ({selectedTask.activity.length})</span>
              </button>
            </div>

            {/* Sheet Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              {activeTab === 'details' ? (
                <>
                  {/* Title */}
                  <h1 className="text-base font-bold text-white leading-snug font-manrope">
                    {selectedTask.title}
                  </h1>

                  {/* Actions depending on status */}
                  <div className="flex gap-2">
                    {selectedTask.status === 'todo' && (
                      <button
                        onClick={() => claimTask(selectedTask.id)}
                        className="flex-1 py-2 rounded-xl bg-zinc-850 hover:bg-zinc-800 text-teal-300 font-semibold border border-teal-500/30 flex items-center justify-center gap-1.5 transition-all"
                      >
                        <PlayCircle className="w-4 h-4 text-teal-400" />
                        <span>Взять задачу в работу</span>
                      </button>
                    )}

                    {selectedTask.status === 'in_progress' && (
                      <button
                        onClick={() => {
                          setDetailTaskId(null);
                          setCompleteModalTaskId(selectedTask.id);
                        }}
                        className="flex-1 py-2 rounded-xl bg-teal-500 hover:bg-teal-600 text-white font-semibold flex items-center justify-center gap-1.5 shadow-md shadow-teal-500/20 transition-all"
                      >
                        <Check className="w-4 h-4 stroke-[2.5]" />
                        <span>Завершить (Релиз)</span>
                      </button>
                    )}

                    {selectedTask.status === 'review' && (
                      <div className="flex gap-2 w-full">
                        <button
                          onClick={() => reopenTask(selectedTask.id)}
                          className="flex-1 py-2 rounded-xl bg-zinc-850 hover:bg-zinc-800 text-amber-300 font-medium border border-zinc-750 flex items-center justify-center gap-1.5 transition-all"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                          <span>На доработку</span>
                        </button>
                        <button
                          onClick={() => approveDone(selectedTask.id)}
                          className="flex-1 py-2 rounded-xl bg-teal-500 hover:bg-teal-600 text-white font-semibold flex items-center justify-center gap-1.5 shadow-md shadow-teal-500/20 transition-all"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Принять задачу</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Description with Interactive Checkboxes */}
                  <div className="space-y-2">
                    <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                      Описание
                    </span>
                    <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800/80 min-h-[100px]">
                      {selectedTask.description ? (
                        <MarkdownRenderer
                          content={selectedTask.description}
                          onContentChange={(newDesc) => updateTask(selectedTask.id, { description: newDesc })}
                        />
                      ) : (
                        <span className="text-zinc-600 italic">Описание отсутствует</span>
                      )}
                    </div>
                  </div>

                  {/* Meta Controls */}
                  <div className="p-4 rounded-xl bg-zinc-900/40 border border-zinc-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-400">Исполнитель:</span>
                      <input
                        type="text"
                        placeholder="Имя разработчика"
                        defaultValue={selectedTask.assignee_name || ''}
                        onBlur={(e) => updateTask(selectedTask.id, { assignee_name: e.target.value.trim() || null })}
                        className="bg-zinc-950 border border-zinc-750 rounded-lg px-2.5 py-1 text-xs text-white w-40 text-right focus:outline-none focus:border-teal-500"
                      />
                    </div>
                  </div>
                </>
              ) : (
                /* Chat Tab */
                <div className="flex flex-col h-full space-y-3">
                  <div className="space-y-3 flex-1 overflow-y-auto">
                    {selectedTask.activity.map((item) => (
                      <div key={item.id} className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-xs">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-zinc-200">{item.author_name}</span>
                          <span className="text-[10px] text-zinc-500 font-mono">
                            {formatRelativeTime(item.created_at)}
                          </span>
                        </div>
                        <p className="text-zinc-300 leading-relaxed">{item.content}</p>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleSendComment} className="flex gap-2 pt-2 border-t border-zinc-800">
                    <input
                      type="text"
                      placeholder="Ответить разработчикам..."
                      value={commentInput}
                      onChange={(e) => setCommentInput(e.target.value)}
                      className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-500"
                    />
                    <button
                      type="submit"
                      disabled={!commentInput.trim()}
                      className="p-2.5 rounded-xl bg-teal-500 hover:bg-teal-600 disabled:opacity-40 text-white transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Studio Card Component (interactive & compact)
const StudioCard: React.FC<{ task: Task; onSelect: () => void }> = ({ task, onSelect }) => {
  const { updateTask } = useTasks();

  const checklistMatches = task.description ? task.description.match(/^(\s*)(?:[-*]\s*)?\[([ xX])\]/gm) || [] : [];
  const checklistTotal = checklistMatches.length;
  const checklistDone = task.description ? (task.description.match(/^(\s*)(?:[-*]\s*)?\[[xX]\]/gm) || []).length : 0;

  return (
    <div
      onClick={onSelect}
      className="group p-4 rounded-2xl bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800/80 hover:border-zinc-700/80 shadow-md hover:shadow-xl transition-all cursor-pointer flex flex-col justify-between gap-3"
    >
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="font-mono text-[11px] font-bold text-zinc-500 group-hover:text-teal-400">
            {task.id}
          </span>
          {task.priority === 'urgent' && (
            <span className="text-[10px] font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/20">
              Срочно
            </span>
          )}
          {task.priority === 'high' && (
            <span className="text-[10px] font-semibold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
              Высокий
            </span>
          )}
        </div>

        <h4 className="text-xs font-semibold text-zinc-100 group-hover:text-white leading-snug line-clamp-2">
          {task.title}
        </h4>

        {/* Tags */}
        {task.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {task.tags.map((tag) => (
              <span key={tag} className="text-[10px] text-zinc-400 bg-zinc-800/80 px-1.5 py-0.2 rounded-md">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Card Footer */}
      <div className="pt-2 border-t border-zinc-800/50 flex items-center justify-between text-xs text-zinc-500">
        <div className="flex items-center gap-1.5">
          <div className="w-5 h-5 rounded-md bg-zinc-800 border border-zinc-700 flex items-center justify-center font-bold text-[10px] text-zinc-300">
            {task.assignee_name ? task.assignee_name.charAt(0).toUpperCase() : '?'}
          </div>
          <span className="text-zinc-400 text-xs truncate max-w-[90px]">
            {task.assignee_name || 'Не назначен'}
          </span>
        </div>

        {checklistTotal > 0 && (
          <span className="flex items-center gap-1 text-[11px] font-semibold text-teal-400">
            <CheckSquare className="w-3 h-3" />
            <span>
              {checklistDone}/{checklistTotal}
            </span>
          </span>
        )}
      </div>
    </div>
  );
};
