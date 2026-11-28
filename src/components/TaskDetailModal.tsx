import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  ExternalLink,
  Copy,
  Check,
  Play,
  CheckCircle2,
  RotateCcw,
  Link as LinkIcon,
  Trash2,
  Send,
  MessageSquare,
  Activity,
  Edit2,
  Clock,
  Calendar,
  CheckSquare,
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
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat to latest message on open and new messages
  useEffect(() => {
    if (selectedTask) {
      setTimeout(() => {
        chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    }
  }, [selectedTask?.activity?.length]);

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

  const handleKeyDownComment = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendComment();
    }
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

  const handleAddCheckboxInEdit = () => {
    setEditedDesc((prev) => {
      const trimmed = prev.trimEnd();
      return trimmed ? `${trimmed}\n- [ ] ` : '- [ ] ';
    });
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/80 backdrop-blur-md animate-fade-in">
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl h-[92vh] bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-scale-in"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-950 shrink-0">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2.5 py-1 rounded-lg">
              {selectedTask.id}
            </span>

            {/* Status Selector */}
            <select
              value={selectedTask.status}
              onChange={(e) => changeTaskStatus(selectedTask.id, e.target.value as TaskStatus)}
              className="bg-zinc-900 border border-zinc-750 rounded-lg text-xs font-semibold text-zinc-200 px-3 py-1.5 focus:outline-none focus:border-teal-500 cursor-pointer"
            >
              <option value="todo">К выполнению (Todo)</option>
              <option value="in_progress">В работе (In Progress)</option>
              <option value="review">На проверке (Review)</option>
              <option value="done">Принято / Архив</option>
            </select>

            {/* Priority Selector */}
            <select
              value={selectedTask.priority}
              onChange={(e) => updateTask(selectedTask.id, { priority: e.target.value as TaskPriority })}
              className="bg-zinc-900 border border-zinc-750 rounded-lg text-xs font-semibold text-zinc-200 px-3 py-1.5 focus:outline-none focus:border-teal-500 cursor-pointer"
            >
              <option value="urgent">Срочно</option>
              <option value="high">Высокий</option>
              <option value="medium">Средний</option>
              <option value="low">Низкий</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <button
                onClick={handleDeleteTask}
                className="p-2 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
                title="Удалить задачу"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={handleClose}
              className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-850 transition-colors"
              title="Закрыть"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body: Left Side (Task details & properties) + Right Side (Spacious Chat) */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-zinc-800 overflow-hidden">
          
          {/* Left Column (Task details): 6 cols */}
          <div className="lg:col-span-6 min-h-0 h-full p-6 flex flex-col space-y-5 overflow-y-auto">
            
            {/* Title Section */}
            <div>
              {isEditingTitle ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={editedTitle}
                    onChange={(e) => setEditedTitle(e.target.value)}
                    className="flex-1 bg-zinc-900 border border-teal-500 rounded-xl px-3.5 py-2 text-base text-white focus:outline-none font-manrope"
                    autoFocus
                  />
                  <button
                    onClick={handleSaveTitle}
                    className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-600 text-white text-xs font-semibold shadow-sm"
                  >
                    Сохранить
                  </button>
                  <button
                    onClick={() => setIsEditingTitle(false)}
                    className="px-3 py-2 rounded-xl bg-zinc-800 text-zinc-400 text-xs"
                  >
                    Отмена
                  </button>
                </div>
              ) : (
                <div className="group flex items-start justify-between gap-3">
                  <h1 className="text-xl font-bold text-white leading-snug font-manrope">
                    {selectedTask.title}
                  </h1>
                  <button
                    onClick={() => {
                      setEditedTitle(selectedTask.title);
                      setIsEditingTitle(true);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-zinc-500 hover:text-white transition-opacity"
                    title="Редактировать заголовок"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Release URL Highlight */}
            {selectedTask.release_url ? (
              <div className="rounded-xl bg-teal-500/10 border border-teal-500/20 p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-teal-300 flex items-center gap-1.5">
                    <LinkIcon className="w-3.5 h-3.5 text-teal-400" />
                    Ссылка на релиз / результат:
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={handleCopyRelease}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-850 hover:bg-zinc-800 text-zinc-200 text-xs transition-colors"
                      title="Скопировать ссылку"
                    >
                      {copiedRelease ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedRelease ? 'Скопировано' : 'Копировать'}</span>
                    </button>
                    <a
                      href={selectedTask.release_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-500 hover:bg-teal-600 text-white text-xs font-semibold shadow-sm transition-colors"
                    >
                      <span>Открыть</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
                <div className="font-mono text-xs text-teal-200 break-all select-all bg-zinc-950 p-2.5 rounded-lg border border-teal-500/20">
                  {selectedTask.release_url}
                </div>
              </div>
            ) : null}

            {/* Description */}
            <div className="flex flex-col space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                  Описание задачи
                </span>
                {!isEditingDesc ? (
                  <button
                    onClick={() => {
                      setEditedDesc(selectedTask.description);
                      setIsEditingDesc(true);
                    }}
                    className="flex items-center gap-1 text-xs text-zinc-500 hover:text-teal-400 transition-colors"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Редактировать Markdown</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAddCheckboxInEdit}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-850 hover:bg-zinc-800 text-teal-400 text-xs font-medium border border-zinc-750 transition-colors"
                      title="Вставить новый чекбокс"
                    >
                      <CheckSquare className="w-3.5 h-3.5" />
                      <span>+ Чекбокс</span>
                    </button>
                    <button
                      onClick={handleSaveDesc}
                      className="px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-600 text-white text-xs font-semibold shadow-sm shadow-teal-500/20"
                    >
                      Сохранить
                    </button>
                    <button
                      onClick={() => setIsEditingDesc(false)}
                      className="px-2.5 py-1.5 rounded-lg bg-zinc-800 text-zinc-400 text-xs hover:bg-zinc-750 hover:text-white transition-colors"
                    >
                      Отмена
                    </button>
                  </div>
                )}
              </div>

              {isEditingDesc ? (
                <div className="space-y-1.5">
                  <textarea
                    value={editedDesc}
                    onChange={(e) => setEditedDesc(e.target.value)}
                    rows={8}
                    className="w-full bg-zinc-900 border border-zinc-750 rounded-xl p-3.5 text-xs font-mono text-zinc-200 focus:outline-none focus:border-teal-500"
                    placeholder="Поддерживается Markdown... Используйте - [ ] для создания чекбоксов"
                  />
                  <div className="text-[11px] text-zinc-500 flex items-center gap-1.5">
                    <span>💡 Введите</span>
                    <code className="text-teal-400 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800 font-mono">
                      - [ ] Пункт списка
                    </code>
                    <span>или нажмите кнопку «+ Чекбокс»</span>
                  </div>
                </div>
              ) : (
                <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-4 min-h-[110px]">
                  {selectedTask.description ? (
                    <MarkdownRenderer
                      content={selectedTask.description}
                      onContentChange={(newDesc) => {
                        updateTask(selectedTask.id, { description: newDesc });
                      }}
                    />
                  ) : (
                    <span className="text-xs text-zinc-500 italic">Описание отсутствует</span>
                  )}
                </div>
              )}
            </div>

            {/* Metadata (Assignee, Creator, Tags, Dates) */}
            <div className="p-4 rounded-xl bg-zinc-900/50 border border-zinc-800 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Исполнитель:</span>
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[10px] font-bold text-zinc-300">
                    {selectedTask.assignee_name ? selectedTask.assignee_name.charAt(0).toUpperCase() : '?'}
                  </div>
                  {isAdmin ? (
                    <input
                      type="text"
                      placeholder="Имя разработчика"
                      defaultValue={selectedTask.assignee_name || ''}
                      onBlur={(e) => updateTask(selectedTask.id, { assignee_name: e.target.value.trim() || null })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          updateTask(selectedTask.id, { assignee_name: (e.target as HTMLInputElement).value.trim() || null });
                        }
                      }}
                      className="bg-zinc-950 border border-zinc-750 rounded-lg px-2.5 py-1 text-xs text-zinc-200 w-36 focus:outline-none focus:border-teal-500"
                    />
                  ) : (
                    <span className="text-zinc-200 font-semibold">
                      {selectedTask.assignee_name || 'Не назначен'}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Автор:</span>
                <span className="text-zinc-300 font-medium">
                  {selectedTask.creator_name} ({selectedTask.creator_role === 'admin' ? 'Тимлид' : 'Разработчик'})
                </span>
              </div>

              {/* Tags */}
              <div className="space-y-1.5 pt-1 border-t border-zinc-800/80">
                <div className="flex items-center justify-between text-zinc-400">
                  <span>Теги:</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedTask.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-zinc-800 text-[11px] text-zinc-300 border border-zinc-700/60"
                    >
                      #{tag}
                      <button
                        onClick={() => handleRemoveTag(tag)}
                        className="text-zinc-500 hover:text-rose-400"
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
                      className="w-20 bg-zinc-950 border border-zinc-750 rounded-lg px-2 py-0.5 text-[11px] text-zinc-200 focus:outline-none focus:border-teal-500"
                    />
                  </div>
                </div>
              </div>

              {/* Dates */}
              <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80 text-[11px] text-zinc-500">
                <span>Создана: {formatFullDateTime(selectedTask.created_at)}</span>
                <span>Обновлена: {formatRelativeTime(selectedTask.updated_at)}</span>
              </div>
            </div>

            {/* Quick action bar */}
            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              {selectedTask.status === 'todo' && (
                <button
                  onClick={() => claimTask(selectedTask.id)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-600 text-white text-xs font-semibold shadow-md shadow-teal-500/20 transition-all cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Взять задачу в работу</span>
                </button>
              )}

              {selectedTask.status === 'in_progress' && (
                <button
                  onClick={() => setCompleteModalTaskId(selectedTask.id)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-600 text-white text-xs font-semibold shadow-md shadow-teal-500/20 transition-all cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Завершить задачу (Прикрепить релиз)</span>
                </button>
              )}

              {selectedTask.status === 'review' && isAdmin && (
                <>
                  <button
                    onClick={() => reopenTask(selectedTask.id)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium border border-zinc-700 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                    <span>Вернуть на доработку</span>
                  </button>
                  <button
                    onClick={() => approveDone(selectedTask.id)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-600 text-white text-xs font-semibold shadow-md shadow-teal-500/20 transition-all cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Принять и завершить</span>
                  </button>
                </>
              )}
            </div>

          </div>

          {/* Right Column: Dedicated Spacious Chat & Activity Stream (6 cols) */}
          <div className="lg:col-span-6 min-h-0 h-full flex flex-col bg-zinc-950 overflow-hidden">
            
            {/* Chat Header */}
            <div className="px-6 py-3.5 border-b border-zinc-800 flex items-center justify-between shrink-0 bg-zinc-950">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-teal-400" />
                <h3 className="text-sm font-bold text-white font-manrope">Обсуждение и история</h3>
              </div>
              <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400">
                {selectedTask.activity.length} сообщений
              </span>
            </div>

            {/* Feed: Spacious message scroll view */}
            <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-3.5">
              {selectedTask.activity.length > 0 ? (
                selectedTask.activity.map((item) => {
                  if (item.type === 'system') {
                    return (
                      <div
                        key={item.id}
                        className="text-xs text-zinc-400 bg-zinc-900/40 p-3 rounded-xl border border-zinc-850 flex items-start gap-2"
                      >
                        <Activity className="w-3.5 h-3.5 text-teal-400 mt-0.5 shrink-0" />
                        <div>
                          <span className="font-semibold text-zinc-200 mr-1.5">
                            {item.author_name}
                          </span>
                          <span>{item.content}</span>
                        </div>
                      </div>
                    );
                  }

                  const isMe = currentUser?.nickname.toLowerCase() === item.author_name.toLowerCase();

                  return (
                    <div
                      key={item.id}
                      className={`flex flex-col rounded-xl p-3.5 border transition-all ${
                        isMe
                          ? 'bg-zinc-900 border-teal-500/30'
                          : 'bg-zinc-900/80 border-zinc-800'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold text-white"
                            style={{
                              backgroundColor:
                                item.author_name === 'NetzRoute'
                                  ? '#38aafb'
                                  : item.author_name === 'Avrin'
                                  ? '#10b981'
                                  : '#8b5cf6',
                            }}
                          >
                            {item.author_name.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-semibold text-xs text-white font-manrope">
                            {item.author_name}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-400 font-mono">
                            {item.author_role === 'admin' ? 'Тимлид' : 'Разработчик'}
                          </span>
                        </div>
                        <span className="text-[11px] text-zinc-500 font-mono">
                          {formatRelativeTime(item.created_at)}
                        </span>
                      </div>
                      <div className="text-xs text-zinc-200 leading-relaxed pl-8">
                        <MarkdownRenderer content={item.content} />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center p-8 text-zinc-500">
                  <MessageSquare className="w-8 h-8 text-zinc-700 mb-2" />
                  <p className="text-xs">В этой задаче пока нет комментариев</p>
                  <p className="text-[11px] text-zinc-600 mt-1">Оставьте первое сообщение ниже</p>
                </div>
              )}
              <div ref={chatBottomRef} />
            </div>

            {/* Chat Input: Spacious expanding textarea */}
            <div className="p-4 border-t border-zinc-800 bg-zinc-950 shrink-0">
              <form onSubmit={handleSendComment} className="flex flex-col gap-2">
                <textarea
                  rows={3}
                  placeholder={`Сообщение от ${currentUser?.nickname || 'вас'}... (Enter для отправки, Shift+Enter для новой строки)`}
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  onKeyDown={handleKeyDownComment}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-500 transition-colors resize-none leading-relaxed"
                />
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-zinc-500">
                    Поддерживается Markdown: <code className="text-zinc-400">`код`</code>, **жирный**, ссылки
                  </span>
                  <button
                    type="submit"
                    disabled={!commentInput.trim()}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold shadow-md shadow-teal-500/20 transition-all cursor-pointer"
                  >
                    <span>Отправить</span>
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
};
