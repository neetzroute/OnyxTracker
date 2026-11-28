import React, { useState } from 'react';
import {
  X,
  ExternalLink,
  Copy,
  Check,
  Clock,
  Play,
  CheckCircle2,
  RotateCcw,
  User as UserIcon,
  Link as LinkIcon,
  Trash2,
  Send,
  MessageSquare,
  Activity,
  Edit2,
  Calendar,
  AlertCircle,
  Plus,
} from 'lucide-react';
import { Task, TaskPriority, TaskStatus } from '../types';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TaskContext';
import { MarkdownRenderer } from './MarkdownRenderer';
import { formatFullDateTime, formatRelativeTime } from '../utils/date';

export const TaskDetailModal: React.FC = () => {
  const { currentUser, isAdmin } = useAuth();
  const {
    selectedTask,
    setSelectedTaskId,
    setCompleteModalTaskId,
    updateTask,
    deleteTask,
    claimTask,
    approveDone,
    reopenTask,
    addComment,
    changeTaskStatus,
  } = useTasks();

  const [commentInput, setCommentInput] = useState('');
  const [copiedRelease, setCopiedRelease] = useState(false);
  const [isEditingDesc, setIsEditingDesc] = useState(false);
  const [editedDesc, setEditedDesc] = useState('');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState('');
  const [newTagInput, setNewTagInput] = useState('');

  if (!selectedTask) return null;

  const handleClose = () => {
    setSelectedTaskId(null);
    setIsEditingDesc(false);
    setIsEditingTitle(false);
  };

  const handleCopyRelease = () => {
    if (!selectedTask.release_url) return;
    navigator.clipboard.writeText(selectedTask.release_url);
    setCopiedRelease(true);
    setTimeout(() => setCopiedRelease(false), 2000);
  };

  const handleSendComment = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!commentInput.trim()) return;
    await addComment(selectedTask.id, commentInput);
    setCommentInput('');
  };

  const handleSaveTitle = async () => {
    if (!editedTitle.trim()) return;
    await updateTask(selectedTask.id, { title: editedTitle.trim() });
    setIsEditingTitle(false);
  };

  const handleSaveDesc = async () => {
    await updateTask(selectedTask.id, { description: editedDesc });
    setIsEditingDesc(false);
  };

  const handleAddTag = async () => {
    const clean = newTagInput.trim().replace(/^#/, '');
    if (!clean || selectedTask.tags.includes(clean)) return;
    await updateTask(selectedTask.id, {
      tags: [...selectedTask.tags, clean],
    });
    setNewTagInput('');
  };

  const handleRemoveTag = async (tagToRemove: string) => {
    await updateTask(selectedTask.id, {
      tags: selectedTask.tags.filter((t) => t !== tagToRemove),
    });
  };

  const handleDeleteTask = () => {
    if (confirm(`Вы действительно хотите удалить ${selectedTask.id}?`)) {
      deleteTask(selectedTask.id);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92vh] bg-onyx-900 border border-onyx-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-scale-in"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-onyx-800/80 bg-onyx-950/60">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-bold text-indigo-400 bg-indigo-950/50 border border-indigo-800/50 px-2.5 py-0.5 rounded-md">
              {selectedTask.id}
            </span>

            {/* Status Selector */}
            <select
              value={selectedTask.status}
              onChange={(e) => changeTaskStatus(selectedTask.id, e.target.value as TaskStatus)}
              className="bg-onyx-800 border border-onyx-700 rounded-md text-xs font-medium text-onyx-200 px-2.5 py-1 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="todo">К выполнению (Todo)</option>
              <option value="in_progress">В работе (In Progress)</option>
              <option value="review">На проверке (Review)</option>
              <option value="done">Завершено (Done)</option>
            </select>

            {/* Priority Selector */}
            <select
              value={selectedTask.priority}
              onChange={(e) => updateTask(selectedTask.id, { priority: e.target.value as TaskPriority })}
              className="bg-onyx-800 border border-onyx-700 rounded-md text-xs font-medium text-onyx-200 px-2.5 py-1 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="urgent">Срочный (Urgent)</option>
              <option value="high">Высокий (High)</option>
              <option value="medium">Средний (Medium)</option>
              <option value="low">Низкий (Low)</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <button
                onClick={handleDeleteTask}
                className="p-1.5 rounded-lg text-onyx-500 hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
                title="Удалить задачу"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={handleClose}
              className="p-1.5 rounded-lg text-onyx-400 hover:text-white hover:bg-onyx-800 transition-colors"
              title="Закрыть (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body: Left Details & Right Meta/Activity */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-onyx-800/80">
          
          {/* Main Content Area (2 Cols) */}
          <div className="lg:col-span-2 p-6 flex flex-col space-y-6">
            
            {/* Title Section */}
            <div>
              {isEditingTitle ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={editedTitle}
                    onChange={(e) => setEditedTitle(e.target.value)}
                    className="flex-1 bg-onyx-950 border border-indigo-500/80 rounded-lg px-3 py-1.5 text-base text-white focus:outline-none"
                    autoFocus
                  />
                  <button
                    onClick={handleSaveTitle}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
                  >
                    Сохранить
                  </button>
                  <button
                    onClick={() => setIsEditingTitle(false)}
                    className="px-2.5 py-1.5 rounded-lg bg-onyx-800 text-onyx-400 text-xs"
                  >
                    Отмена
                  </button>
                </div>
              ) : (
                <div className="group flex items-start justify-between gap-3">
                  <h1 className="text-lg sm:text-xl font-semibold text-white leading-snug">
                    {selectedTask.title}
                  </h1>
                  <button
                    onClick={() => {
                      setEditedTitle(selectedTask.title);
                      setIsEditingTitle(true);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-onyx-500 hover:text-white transition-opacity"
                    title="Редактировать заголовок"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Release URL Highlight Card */}
            {selectedTask.release_url ? (
              <div className="rounded-xl bg-indigo-950/20 border border-indigo-800/40 p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-indigo-300 flex items-center gap-1.5">
                    <LinkIcon className="w-3.5 h-3.5 text-indigo-400" />
                    Ссылка на релиз / результат:
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={handleCopyRelease}
                      className="flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-900/50 hover:bg-indigo-900 text-indigo-200 text-xs transition-colors"
                      title="Скопировать"
                    >
                      {copiedRelease ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedRelease ? 'Скопировано' : 'Копировать'}</span>
                    </button>
                    <a
                      href={selectedTask.release_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-xs transition-colors"
                    >
                      <span>Открыть</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
                <div className="font-mono text-xs text-indigo-200/90 break-all select-all bg-onyx-950/60 p-2 rounded-lg border border-indigo-900/40">
                  {selectedTask.release_url}
                </div>
              </div>
            ) : null}

            {/* Description Section with Markdown support */}
            <div className="flex flex-col space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-onyx-400 uppercase tracking-wider">
                  Описание задачи
                </span>
                {!isEditingDesc ? (
                  <button
                    onClick={() => {
                      setEditedDesc(selectedTask.description);
                      setIsEditingDesc(true);
                    }}
                    className="flex items-center gap-1 text-xs text-onyx-500 hover:text-indigo-400 transition-colors"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Редактировать Markdown</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleSaveDesc}
                      className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
                    >
                      Сохранить
                    </button>
                    <button
                      onClick={() => setIsEditingDesc(false)}
                      className="px-2 py-1 rounded bg-onyx-800 text-onyx-400 text-xs"
                    >
                      Отмена
                    </button>
                  </div>
                )}
              </div>

              {isEditingDesc ? (
                <textarea
                  value={editedDesc}
                  onChange={(e) => setEditedDesc(e.target.value)}
                  rows={8}
                  className="w-full bg-onyx-950 border border-onyx-700 rounded-xl p-3 text-xs font-mono text-onyx-200 focus:outline-none focus:border-indigo-500"
                  placeholder="Поддерживается Markdown: ## Заголовок, - списки, `код`, [ссылка](url)..."
                />
              ) : (
                <div className="bg-onyx-950/50 border border-onyx-800/80 rounded-xl p-4 min-h-[100px]">
                  {selectedTask.description ? (
                    <MarkdownRenderer content={selectedTask.description} />
                  ) : (
                    <span className="text-xs text-onyx-600 italic">Описание отсутствует</span>
                  )}
                </div>
              )}
            </div>

            {/* Quick action bar inside details */}
            <div className="pt-2 flex flex-wrap items-center gap-2">
              {selectedTask.status === 'todo' && (
                <button
                  onClick={() => claimTask(selectedTask.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shadow-sm transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Взять задачу в работу</span>
                </button>
              )}

              {selectedTask.status === 'in_progress' && (
                <button
                  onClick={() => setCompleteModalTaskId(selectedTask.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium shadow-sm transition-colors"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Завершить задачу (Прикрепить релиз)</span>
                </button>
              )}

              {selectedTask.status === 'review' && isAdmin && (
                <>
                  <button
                    onClick={() => reopenTask(selectedTask.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-onyx-800 hover:bg-onyx-700 text-onyx-200 text-xs font-medium border border-onyx-700 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                    <span>Вернуть на доработку</span>
                  </button>
                  <button
                    onClick={() => approveDone(selectedTask.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium shadow-sm transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Принять и завершить</span>
                  </button>
                </>
              )}
            </div>

          </div>

          {/* Right Sidebar: Metadata & Activity / Comments */}
          <div className="p-6 flex flex-col justify-between space-y-6 bg-onyx-950/30">
            
            {/* Metadata Fields */}
            <div className="space-y-4">
              <span className="text-xs font-semibold text-onyx-400 uppercase tracking-wider block border-b border-onyx-800/80 pb-2">
                Свойства
              </span>

              {/* Assignee */}
              <div className="flex items-center justify-between text-xs">
                <span className="text-onyx-400">Исполнитель:</span>
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-onyx-800 border border-onyx-700 flex items-center justify-center text-[10px] font-bold text-onyx-300">
                    {selectedTask.assignee_name ? selectedTask.assignee_name.charAt(0).toUpperCase() : '?'}
                  </div>
                  {isAdmin ? (
                    <input
                      type="text"
                      placeholder="Назначить (Enter)..."
                      defaultValue={selectedTask.assignee_name || ''}
                      onBlur={(e) => updateTask(selectedTask.id, { assignee_name: e.target.value.trim() || null })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          updateTask(selectedTask.id, { assignee_name: (e.target as HTMLInputElement).value.trim() || null });
                        }
                      }}
                      className="bg-onyx-900 border border-onyx-700 rounded px-2 py-0.5 text-xs text-onyx-200 w-28 focus:outline-none focus:border-indigo-500"
                    />
                  ) : (
                    <span className="text-onyx-200 font-medium">
                      {selectedTask.assignee_name || 'Не назначен'}
                    </span>
                  )}
                </div>
              </div>

              {/* Creator */}
              <div className="flex items-center justify-between text-xs">
                <span className="text-onyx-400">Автор:</span>
                <span className="text-onyx-300 font-medium">
                  {selectedTask.creator_name} ({selectedTask.creator_role})
                </span>
              </div>

              {/* Tags */}
              <div className="space-y-1.5">
                <span className="text-xs text-onyx-400">Теги:</span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedTask.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-onyx-800 text-[11px] font-mono text-onyx-300 border border-onyx-700"
                    >
                      #{tag}
                      <button
                        onClick={() => handleRemoveTag(tag)}
                        className="text-onyx-500 hover:text-rose-400"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  <div className="inline-flex items-center gap-1">
                    <input
                      type="text"
                      placeholder="+ тег"
                      value={newTagInput}
                      onChange={(e) => setNewTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddTag();
                        }
                      }}
                      className="w-16 bg-onyx-900 border border-onyx-800 rounded px-1.5 py-0.5 text-[11px] text-onyx-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Timestamps */}
              <div className="space-y-1.5 pt-2 border-t border-onyx-800/60 text-[11px] text-onyx-400">
                <div className="flex items-center justify-between">
                  <span>Создана:</span>
                  <span className="font-mono text-onyx-300">
                    {formatFullDateTime(selectedTask.created_at)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Обновлена:</span>
                  <span className="font-mono text-onyx-300">
                    {formatFullDateTime(selectedTask.updated_at)}
                  </span>
                </div>
                {selectedTask.completed_at && (
                  <div className="flex items-center justify-between text-emerald-400">
                    <span>Завершена:</span>
                    <span className="font-mono">
                      {formatFullDateTime(selectedTask.completed_at)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Activity & Comments Stream */}
            <div className="flex-1 flex flex-col space-y-3 pt-3 border-t border-onyx-800/80">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-onyx-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5" />
                  История и комментарии
                </span>
                <span className="text-[11px] font-mono text-onyx-500">
                  {selectedTask.activity.length}
                </span>
              </div>

              {/* Feed */}
              <div className="flex-1 overflow-y-auto max-h-56 space-y-2.5 pr-1">
                {selectedTask.activity.length > 0 ? (
                  selectedTask.activity.map((item) => {
                    if (item.type === 'system') {
                      return (
                        <div
                          key={item.id}
                          className="flex items-center gap-1.5 text-[11px] text-onyx-400 italic bg-onyx-950/40 p-2 rounded-lg border border-onyx-800/50"
                        >
                          <span className="font-semibold text-onyx-300 not-italic">
                            {item.author_name}
                          </span>
                          <span>{item.content}</span>
                        </div>
                      );
                    }

                    // User comment
                    return (
                      <div
                        key={item.id}
                        className="bg-onyx-900 border border-onyx-800/80 rounded-xl p-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-1.5">
                            <div className="w-4 h-4 rounded-full bg-indigo-600/30 text-indigo-300 flex items-center justify-center text-[9px] font-bold">
                              {item.author_name.charAt(0).toUpperCase()}
                            </div>
                            <span className="font-medium text-onyx-200">{item.author_name}</span>
                            <span className="text-[10px] font-mono px-1 rounded bg-onyx-800 text-onyx-500">
                              {item.author_role}
                            </span>
                          </div>
                          <span className="text-[10px] text-onyx-500 font-mono">
                            {formatRelativeTime(item.created_at)}
                          </span>
                        </div>
                        <div className="text-xs text-onyx-300 leading-relaxed pl-5">
                          <MarkdownRenderer content={item.content} />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-onyx-600 italic">Пока нет записей</p>
                )}
              </div>

              {/* New Comment Input */}
              <form onSubmit={handleSendComment} className="relative mt-2">
                <input
                  type="text"
                  placeholder="Оставить комментарий... (Enter)"
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  className="w-full bg-onyx-950 border border-onyx-800 rounded-xl pl-3 pr-10 py-2 text-xs text-onyx-200 placeholder-onyx-500 focus:outline-none focus:border-indigo-500/80 transition-colors"
                />
                <button
                  type="submit"
                  disabled={!commentInput.trim()}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg bg-indigo-600 text-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-indigo-500 transition-colors"
                  title="Отправить комментарий"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>

            </div>

          </div>

        </div>
      </div>
    </div>
  );
};
