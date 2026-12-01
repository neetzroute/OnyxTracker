import React, { useState, useRef, useEffect, useMemo } from 'react';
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
  Calendar,
  CheckSquare,
  Image as ImageIcon,
  Loader2,
  Share2,
  AtSign,
  UserPlus,
} from 'lucide-react';
import { TaskPriority, TaskStatus } from '../types';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TaskContext';
import { MarkdownRenderer } from './MarkdownRenderer';
import {
  formatFullDateTime,
  formatRelativeTime,
  toDateInputValue,
  fromDateInputValue,
  getDeadlineInfo,
} from '../utils/date';
import {
  parseAssignees,
  addAssigneeName,
  removeAssigneeName,
} from '../utils/assignees';
import { uploadTaskImage, extractImageFromPaste } from '../services/imageUpload';

export const TaskDetailModal: React.FC = () => {
  const { currentUser, registeredUsers } = useAuth();
  const {
    tasks,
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
  const [copiedDeepLink, setCopiedDeepLink] = useState(false);
  const [isEditingDesc, setIsEditingDesc] = useState(false);
  const [editedDesc, setEditedDesc] = useState('');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState('');
  const [newTagInput, setNewTagInput] = useState('');
  const [newAssigneeInput, setNewAssigneeInput] = useState('');
  const [uploadingDescImg, setUploadingDescImg] = useState(false);
  const [uploadingChatImg, setUploadingChatImg] = useState(false);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionIndex, setMentionIndex] = useState(0);
  const [mobileTab, setMobileTab] = useState<'details' | 'chat'>('details');
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const commentTextareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (selectedTask?.id) {
      setMobileTab('details');
    }
  }, [selectedTask?.id]);

  // Build deduplicated list of mentionable & assignable team members
  const teamUsernames = useMemo(() => {
    const map = new Map<string, string>();
    registeredUsers.forEach((u) => {
      if (u.username) map.set(u.username.toLowerCase(), u.username);
    });
    tasks.forEach((t) => {
      parseAssignees(t.assignee_name).forEach((name) =>
        map.set(name.toLowerCase(), name)
      );
      if (t.creator_name) map.set(t.creator_name.toLowerCase(), t.creator_name);
    });
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [registeredUsers, tasks]);

  const mentionCandidates = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = mentionQuery.toLowerCase();
    return teamUsernames
      .filter((u) => u.toLowerCase().includes(q))
      .slice(0, 6);
  }, [mentionQuery, teamUsernames]);

  // Auto-scroll chat to latest message on open and new messages
  useEffect(() => {
    if (selectedTask) {
      setTimeout(() => {
        chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    }
  }, [selectedTask?.activity?.length, selectedTask?.id]);

  if (!selectedTask) return null;

  const deadlineInfo = getDeadlineInfo(selectedTask.due_date, selectedTask.status === 'done');

  const handleClose = () => {
    setSelectedTaskId(null);
    setIsEditingDesc(false);
    setIsEditingTitle(false);
    setMentionQuery(null);
  };

  const handleCopyDeepLink = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('task', selectedTask.id);
    navigator.clipboard.writeText(url.toString());
    setCopiedDeepLink(true);
    setTimeout(() => setCopiedDeepLink(false), 2000);
  };

  const handleCopyRelease = () => {
    if (!selectedTask.release_url) return;
    navigator.clipboard.writeText(selectedTask.release_url);
    setCopiedRelease(true);
    setTimeout(() => setCopiedRelease(false), 2000);
  };

  const updateMentionState = (value: string, cursorPos: number) => {
    const beforeCursor = value.slice(0, cursorPos);
    const match = beforeCursor.match(/(?:^|\s)@([a-zA-Z0-9_.-]*)$/);
    if (match) {
      setMentionQuery(match[1]);
      setMentionIndex(0);
    } else {
      setMentionQuery(null);
    }
  };

  const handleCommentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setCommentInput(val);
    updateMentionState(val, e.target.selectionStart ?? val.length);
  };

  const insertMention = (username: string) => {
    const el = commentTextareaRef.current;
    const cursorPos = el?.selectionStart ?? commentInput.length;
    const beforeCursor = commentInput.slice(0, cursorPos);
    const afterCursor = commentInput.slice(cursorPos);
    const replacedBefore = beforeCursor.replace(/(^|\s)@[a-zA-Z0-9_.-]*$/, `$1@${username} `);
    setCommentInput(replacedBefore + afterCursor);
    setMentionQuery(null);
    setTimeout(() => {
      if (el) {
        el.focus();
        el.setSelectionRange(replacedBefore.length, replacedBefore.length);
      }
    }, 0);
  };

  const handleSendComment = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!commentInput.trim()) return;
    setMentionQuery(null);
    await addComment(selectedTask.id, commentInput);
    setCommentInput('');
  };

  const handleKeyDownComment = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (mentionQuery !== null && mentionCandidates.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setMentionIndex((prev) => (prev + 1) % mentionCandidates.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setMentionIndex((prev) => (prev - 1 + mentionCandidates.length) % mentionCandidates.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        insertMention(mentionCandidates[mentionIndex] || mentionCandidates[0]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setMentionQuery(null);
        return;
      }
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendComment();
    }
  };

  const handleInsertDescImage = async (file: File) => {
    setUploadingDescImg(true);
    try {
      const { url } = await uploadTaskImage(file);
      setEditedDesc((prev) => {
        const trimmed = prev.trimEnd();
        const imgMd = `![screenshot](${url})`;
        return trimmed ? `${trimmed}\n${imgMd}\n` : `${imgMd}\n`;
      });
    } catch (err: any) {
      alert(err.message || 'Ошибка загрузки изображения');
    } finally {
      setUploadingDescImg(false);
    }
  };

  const handlePasteDesc = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const file = extractImageFromPaste(e);
    if (!file) return;
    e.preventDefault();
    await handleInsertDescImage(file);
  };

  const handleInsertChatImage = async (file: File) => {
    setUploadingChatImg(true);
    try {
      const { url } = await uploadTaskImage(file);
      setCommentInput((prev) => {
        const trimmed = prev.trimEnd();
        const imgMd = `![screenshot](${url})`;
        return trimmed ? `${trimmed}\n${imgMd}\n` : `${imgMd}\n`;
      });
    } catch (err: any) {
      alert(err.message || 'Ошибка загрузки изображения');
    } finally {
      setUploadingChatImg(false);
    }
  };

  const handlePasteChat = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const file = extractImageFromPaste(e);
    if (!file) return;
    e.preventDefault();
    await handleInsertChatImage(file);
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 md:p-6 bg-black/80 backdrop-blur-md animate-fade-in">
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl h-[100dvh] sm:h-[92vh] bg-zinc-950 border-0 sm:border border-zinc-800 rounded-none sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-scale-in"
      >
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 sm:px-6 py-3 sm:py-4 border-b border-zinc-800 bg-zinc-950 shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-3 flex-wrap">
            <span className="font-mono text-xs sm:text-sm font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2 sm:px-2.5 py-1 rounded-lg">
              {selectedTask.id}
            </span>

            {/* Status Selector */}
            <select
              value={selectedTask.status}
              onChange={(e) => changeTaskStatus(selectedTask.id, e.target.value as TaskStatus)}
              className="bg-zinc-900 border border-zinc-750 rounded-lg text-xs font-semibold text-zinc-200 px-2 sm:px-3 py-1.5 focus:outline-none focus:border-teal-500 cursor-pointer"
            >
              <option value="todo">К выполнению</option>
              <option value="in_progress">В работе</option>
              <option value="review">На проверке</option>
              <option value="done">Принято / Архив</option>
            </select>

            {/* Priority Selector */}
            <select
              value={selectedTask.priority}
              onChange={(e) => updateTask(selectedTask.id, { priority: e.target.value as TaskPriority })}
              className="bg-zinc-900 border border-zinc-750 rounded-lg text-xs font-semibold text-zinc-200 px-2 sm:px-3 py-1.5 focus:outline-none focus:border-teal-500 cursor-pointer"
            >
              <option value="urgent">Срочно</option>
              <option value="high">Высокий</option>
              <option value="medium">Средний</option>
              <option value="low">Низкий</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={handleCopyDeepLink}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700 text-xs transition-colors"
              title="Скопировать прямую ссылку на задачу"
            >
              {copiedDeepLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="hidden sm:inline text-emerald-400">Скопировано</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-teal-400" />
                  <span className="hidden sm:inline">Ссылка</span>
                </>
              )}
            </button>
            <button
              onClick={handleDeleteTask}
              className="p-2 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
              title="Удалить задачу"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={handleClose}
              className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-850 transition-colors"
              title="Закрыть"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mobile Tab Switcher: Details vs Chat (< lg) */}
        <div className="lg:hidden grid grid-cols-2 border-b border-zinc-800 bg-zinc-950 shrink-0 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMobileTab('details')}
            className={`py-2.5 text-center border-b-2 transition-colors ${
              mobileTab === 'details'
                ? 'border-teal-400 text-white'
                : 'border-transparent text-zinc-400'
            }`}
          >
            Детали задачи
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('chat')}
            className={`py-2.5 text-center border-b-2 transition-colors flex items-center justify-center gap-1.5 ${
              mobileTab === 'chat'
                ? 'border-teal-400 text-white'
                : 'border-transparent text-zinc-400'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 text-teal-400" />
            <span>Чат ({selectedTask.activity.length})</span>
          </button>
        </div>

        {/* Modal Body: Left Side (Task details & properties) + Right Side (Spacious Chat) */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 lg:divide-x divide-zinc-800 overflow-hidden">
          
          {/* Left Column (Task details): 6 cols */}
          <div
            className={`${
              mobileTab === 'details' ? 'flex' : 'hidden lg:flex'
            } lg:col-span-6 min-h-0 h-full p-4 sm:p-6 flex-col space-y-4 sm:space-y-5 overflow-y-auto`}
          >
            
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
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <label
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-850 hover:bg-zinc-800 text-zinc-300 hover:text-white text-xs font-medium border border-zinc-750 transition-colors cursor-pointer"
                      title="Загрузить скриншот (или вставьте через Ctrl+V)"
                    >
                      {uploadingDescImg ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-400" />
                      ) : (
                        <ImageIcon className="w-3.5 h-3.5 text-teal-400" />
                      )}
                      <span>{uploadingDescImg ? 'Загрузка...' : '+ Фото'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingDescImg}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleInsertDescImage(f);
                          e.target.value = '';
                        }}
                      />
                    </label>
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
                    onPaste={handlePasteDesc}
                    rows={8}
                    className="w-full bg-zinc-900 border border-zinc-750 rounded-xl p-3.5 text-xs font-mono text-zinc-200 focus:outline-none focus:border-teal-500"
                    placeholder="Поддерживается Markdown... Используйте - [ ] для чекбоксов или Ctrl+V для скриншотов"
                  />
                  <div className="text-[11px] text-zinc-500 flex flex-wrap items-center gap-1.5">
                    <span>💡</span>
                    <code className="text-teal-400 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800 font-mono">
                      - [ ] Пункт
                    </code>
                    <span>— чекбокс,</span>
                    <code className="text-teal-400 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800 font-mono">
                      Ctrl+V
                    </code>
                    <span>— вставить скриншот</span>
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

            {/* Metadata (Assignees, Creator, Deadline, Tags, Dates) */}
            <div className="p-4 rounded-xl bg-zinc-900/50 border border-zinc-800 space-y-3 text-xs">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">Исполнители:</span>
                  <span className="text-[11px] text-zinc-500 font-mono">
                    {parseAssignees(selectedTask.assignee_name).length} чел.
                  </span>
                </div>

                {/* Assigned chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {parseAssignees(selectedTask.assignee_name).length > 0 ? (
                    parseAssignees(selectedTask.assignee_name).map((name) => (
                      <span
                        key={name}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-800 border border-zinc-700/80 text-zinc-200 text-xs font-medium"
                      >
                        <span className="w-4 h-4 rounded-full bg-teal-500/20 border border-teal-500/30 flex items-center justify-center text-[10px] font-bold text-teal-300">
                          {name.charAt(0).toUpperCase()}
                        </span>
                        <span>{name}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateTask(selectedTask.id, {
                              assignee_name: removeAssigneeName(selectedTask.assignee_name, name),
                            })
                          }
                          className="text-zinc-500 hover:text-rose-400 transition-colors"
                          title={`Убрать ${name}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))
                  ) : (
                    <span className="text-zinc-500 italic text-xs">Не назначены</span>
                  )}
                </div>

                {/* Add assignee controls: quick select from team + custom input */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <select
                    value=""
                    onChange={(e) => {
                      const chosen = e.target.value;
                      if (!chosen) return;
                      updateTask(selectedTask.id, {
                        assignee_name: addAssigneeName(selectedTask.assignee_name, chosen),
                      });
                    }}
                    className="bg-zinc-950 border border-zinc-750 rounded-lg px-2.5 py-1 text-xs text-zinc-300 focus:outline-none focus:border-teal-500 cursor-pointer"
                  >
                    <option value="">+ Выбрать из команды</option>
                    {teamUsernames
                      .filter(
                        (u) =>
                          !parseAssignees(selectedTask.assignee_name).some(
                            (a) => a.toLowerCase() === u.toLowerCase()
                          )
                      )
                      .map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                  </select>

                  <div className="inline-flex items-center gap-1">
                    <input
                      type="text"
                      placeholder="Другой ник..."
                      value={newAssigneeInput}
                      onChange={(e) => setNewAssigneeInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const clean = newAssigneeInput.trim().replace(/,/g, '');
                          if (!clean) return;
                          updateTask(selectedTask.id, {
                            assignee_name: addAssigneeName(selectedTask.assignee_name, clean),
                          });
                          setNewAssigneeInput('');
                        }
                      }}
                      className="w-28 bg-zinc-950 border border-zinc-750 rounded-lg px-2.5 py-1 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-teal-500"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean = newAssigneeInput.trim().replace(/,/g, '');
                        if (!clean) return;
                        updateTask(selectedTask.id, {
                          assignee_name: addAssigneeName(selectedTask.assignee_name, clean),
                        });
                        setNewAssigneeInput('');
                      }}
                      className="p-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-teal-400 transition-colors"
                      title="Добавить исполнителя"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Автор:</span>
                <span className="text-zinc-300 font-medium">
                  {selectedTask.creator_name} ({selectedTask.creator_role === 'admin' ? 'Тимлид' : 'Разработчик'})
                </span>
              </div>

              {/* Deadline */}
              <div className="flex items-center justify-between">
                <span className="text-zinc-400 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-teal-400" />
                  <span>Дедлайн:</span>
                </span>
                <div className="flex items-center gap-1.5">
                  {deadlineInfo && deadlineInfo.urgency !== 'normal' && (
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                        deadlineInfo.urgency === 'overdue'
                          ? 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                          : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                      }`}
                    >
                      {deadlineInfo.label}
                    </span>
                  )}
                  <input
                    type="date"
                    value={toDateInputValue(selectedTask.due_date)}
                    onChange={(e) =>
                      updateTask(selectedTask.id, {
                        due_date: fromDateInputValue(e.target.value),
                      })
                    }
                    className="bg-zinc-950 border border-zinc-750 rounded-lg px-2.5 py-1 text-xs text-zinc-200 focus:outline-none focus:border-teal-500 [color-scheme:dark]"
                  />
                  {selectedTask.due_date && (
                    <button
                      type="button"
                      onClick={() => updateTask(selectedTask.id, { due_date: null })}
                      className="p-1 rounded-md text-zinc-500 hover:text-rose-400 hover:bg-zinc-800 transition-colors"
                      title="Убрать дедлайн"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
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

              {selectedTask.status === 'review' && (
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
          <div
            className={`${
              mobileTab === 'chat' ? 'flex' : 'hidden lg:flex'
            } lg:col-span-6 min-h-0 h-full flex-col bg-zinc-950 overflow-hidden`}
          >
            
            {/* Chat Header (desktop only since mobile has tab header) */}
            <div className="hidden lg:flex px-6 py-3.5 border-b border-zinc-800 items-center justify-between shrink-0 bg-zinc-950">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-teal-400" />
                <h3 className="text-sm font-bold text-white font-manrope">Обсуждение и история</h3>
              </div>
              <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400">
                {selectedTask.activity.length} сообщений
              </span>
            </div>

            {/* Feed: Spacious message scroll view */}
            <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-6 space-y-3.5">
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

            {/* Chat Input: Spacious expanding textarea with @mentions & Ctrl+V screenshots */}
            <div className="relative p-4 border-t border-zinc-800 bg-zinc-950 shrink-0">
              {/* @Mention autocomplete popup */}
              {mentionQuery !== null && mentionCandidates.length > 0 && (
                <div className="absolute bottom-full left-4 right-4 mb-1.5 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden z-30">
                  <div className="px-3 py-1.5 bg-zinc-950/80 border-b border-zinc-800 text-[10px] font-medium text-zinc-400 flex items-center gap-1.5">
                    <AtSign className="w-3 h-3 text-teal-400" />
                    <span>Упомянуть участника (придёт уведомление в Telegram)</span>
                  </div>
                  <div className="py-1 max-h-40 overflow-y-auto">
                    {mentionCandidates.map((uname, idx) => (
                      <button
                        key={uname}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          insertMention(uname);
                        }}
                        className={`w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs transition-colors ${
                          idx === mentionIndex
                            ? 'bg-teal-500/20 text-teal-200'
                            : 'text-zinc-200 hover:bg-zinc-800'
                        }`}
                      >
                        <span className="w-5 h-5 rounded-md bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[10px] font-bold text-teal-400">
                          {uname.charAt(0).toUpperCase()}
                        </span>
                        <span className="font-medium">@{uname}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <form onSubmit={handleSendComment} className="flex flex-col gap-2">
                <textarea
                  ref={commentTextareaRef}
                  rows={3}
                  placeholder={`Сообщение от ${currentUser?.nickname || 'вас'}... (@ник — упомянуть, Ctrl+V — скриншот)`}
                  value={commentInput}
                  onChange={handleCommentChange}
                  onKeyDown={handleKeyDownComment}
                  onPaste={handlePasteChat}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-500 transition-colors resize-none leading-relaxed"
                />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <label
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white text-[11px] font-medium border border-zinc-800 transition-colors cursor-pointer"
                      title="Прикрепить скриншот (или вставьте через Ctrl+V)"
                    >
                      {uploadingChatImg ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-400" />
                      ) : (
                        <ImageIcon className="w-3.5 h-3.5 text-teal-400" />
                      )}
                      <span>{uploadingChatImg ? 'Загрузка...' : 'Скриншот'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingChatImg}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleInsertChatImage(f);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const next = commentInput && !commentInput.endsWith(' ')
                          ? `${commentInput} @`
                          : `${commentInput}@`;
                        setCommentInput(next);
                        setMentionQuery('');
                        setMentionIndex(0);
                        setTimeout(() => commentTextareaRef.current?.focus(), 0);
                      }}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white text-[11px] font-medium border border-zinc-800 transition-colors"
                      title="Упомянуть участника"
                    >
                      <AtSign className="w-3.5 h-3.5 text-teal-400" />
                      <span>Упомянуть</span>
                    </button>
                  </div>
                  <button
                    type="submit"
                    disabled={!commentInput.trim() || uploadingChatImg}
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
