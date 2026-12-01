import React, { useState, useMemo } from 'react';
import { Plus, X, CheckSquare, Image as ImageIcon, Loader2, Calendar, Users } from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import { useAuth } from '../context/AuthContext';
import { TaskPriority } from '../types';
import { uploadTaskImage, extractImageFromPaste } from '../services/imageUpload';
import { fromDateInputValue } from '../utils/date';
import { formatAssignees } from '../utils/assignees';

export const CreateTaskModal: React.FC = () => {
  const { isCreateModalOpen, setIsCreateModalOpen, createTask, tasks } = useTasks();
  const { registeredUsers } = useAuth();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [tagInput, setTagInput] = useState('');
  // No tags by default as requested:
  const [tags, setTags] = useState<string[]>([]);
  const [assignees, setAssignees] = useState<string[]>([]);
  const [customAssigneeInput, setCustomAssigneeInput] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [loading, setLoading] = useState(false);

  const teamMembers = useMemo(() => {
    const map = new Map<string, string>();
    registeredUsers.forEach((u) => {
      if (u.username) map.set(u.username.toLowerCase(), u.username);
    });
    tasks.forEach((t) => {
      if (t.creator_name) map.set(t.creator_name.toLowerCase(), t.creator_name);
    });
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [registeredUsers, tasks]);

  if (!isCreateModalOpen) return null;

  const handleClose = () => {
    setIsCreateModalOpen(false);
    setTitle('');
    setDescription('');
    setTags([]);
    setAssignees([]);
    setCustomAssigneeInput('');
    setDueDate('');
  };

  const toggleAssignee = (name: string) => {
    const lower = name.toLowerCase();
    setAssignees((prev) =>
      prev.some((a) => a.toLowerCase() === lower)
        ? prev.filter((a) => a.toLowerCase() !== lower)
        : [...prev, name]
    );
  };

  const handleAddCustomAssignee = () => {
    const clean = customAssigneeInput.trim().replace(/,/g, '');
    if (!clean) return;
    if (!assignees.some((a) => a.toLowerCase() === clean.toLowerCase())) {
      setAssignees((prev) => [...prev, clean]);
    }
    setCustomAssigneeInput('');
  };

  const handleInsertImageFile = async (file: File) => {
    setUploadingImg(true);
    try {
      const { url } = await uploadTaskImage(file);
      setDescription((prev) => {
        const trimmed = prev.trimEnd();
        const imgMd = `![screenshot](${url})`;
        return trimmed ? `${trimmed}\n${imgMd}\n` : `${imgMd}\n`;
      });
    } catch (err: any) {
      alert(err.message || 'Ошибка загрузки изображения');
    } finally {
      setUploadingImg(false);
    }
  };

  const handlePasteDescription = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const file = extractImageFromPaste(e);
    if (!file) return;
    e.preventDefault();
    await handleInsertImageFile(file);
  };

  const handleAddTag = () => {
    const clean = tagInput.trim().replace(/^#/, '');
    if (clean && !tags.includes(clean)) {
      setTags([...tags, clean]);
    }
    setTagInput('');
  };

  const handleRemoveTag = (t: string) => {
    setTags(tags.filter((item) => item !== t));
  };

  const handleAddCheckbox = () => {
    setDescription((prev) => {
      const trimmed = prev.trimEnd();
      return trimmed ? `${trimmed}\n- [ ] ` : '- [ ] ';
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setLoading(true);
    try {
      const finalAssignees = [...assignees];
      const pendingCustom = customAssigneeInput.trim().replace(/,/g, '');
      if (pendingCustom && !finalAssignees.some((a) => a.toLowerCase() === pendingCustom.toLowerCase())) {
        finalAssignees.push(pendingCustom);
      }

      await createTask({
        title: title.trim(),
        description: description.trim(),
        priority,
        tags,
        assignee_name: formatAssignees(finalAssignees),
        due_date: fromDateInputValue(dueDate),
      });
      handleClose();
    } catch (err: any) {
      alert(err.message || 'Ошибка создания задачи');
    } finally {
      setLoading(false);
    }
  };

  // Only the required suggestions: Bug, Bot, Plugin
  const requiredTags = ['Bug', 'Bot', 'Plugin'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl p-6 space-y-5 animate-scale-in"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white font-manrope">Новая задача</h2>
              <span className="text-xs text-zinc-400">Добавление задачи в трекер команды</span>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-850 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Title */}
          <div className="space-y-1.5">
            <label className="font-semibold text-zinc-300">
              Заголовок задачи <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              placeholder="Например: Исправить баг с авторизацией"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-500 font-manrope"
              autoFocus
              required
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="font-semibold text-zinc-300">
                Подробное описание (Markdown)
              </label>
              <div className="flex items-center gap-1.5">
                <label
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-850 hover:bg-zinc-800 text-zinc-300 hover:text-white text-xs font-medium border border-zinc-750 transition-colors cursor-pointer"
                  title="Прикрепить скриншот (или вставьте Ctrl+V)"
                >
                  {uploadingImg ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-400" />
                  ) : (
                    <ImageIcon className="w-3.5 h-3.5 text-teal-400" />
                  )}
                  <span>{uploadingImg ? 'Загрузка...' : '+ Фото'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingImg}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleInsertImageFile(f);
                      e.target.value = '';
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={handleAddCheckbox}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-850 hover:bg-zinc-800 text-teal-400 text-xs font-medium border border-zinc-750 transition-colors"
                  title="Добавить чекбокс"
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>+ Чекбокс</span>
                </button>
              </div>
            </div>
            <textarea
              rows={4}
              placeholder="Подробности, требования, чек-лист (- [ ] пункт) или вставьте скриншот через Ctrl+V..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onPaste={handlePasteDescription}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-teal-500"
            />
            <div className="text-[11px] text-zinc-500 flex flex-wrap items-center gap-1.5">
              <span>💡</span>
              <code className="text-teal-400 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800 font-mono">
                - [ ] Задача
              </code>
              <span>— чекбокс,</span>
              <code className="text-teal-400 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800 font-mono">
                Ctrl+V
              </code>
              <span>— вставить скриншот</span>
            </div>
          </div>

          {/* Priority & Deadline Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="font-semibold text-zinc-300">Приоритет</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-200 focus:outline-none focus:border-teal-500 cursor-pointer"
              >
                <option value="urgent">Срочный</option>
                <option value="high">Высокий</option>
                <option value="medium">Средний</option>
                <option value="low">Низкий</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-zinc-300 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-teal-400" />
                <span>Дедлайн</span>
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2.5 text-xs text-zinc-200 focus:outline-none focus:border-teal-500 [color-scheme:dark]"
              />
            </div>
          </div>

          {/* Multi-Assignees Selector */}
          <div className="space-y-2">
            <label className="font-semibold text-zinc-300 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-teal-400" />
              <span>Исполнители ({assignees.length})</span>
            </label>

            {assignees.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {assignees.map((name) => (
                  <span
                    key={name}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-500/15 border border-teal-500/35 text-teal-200 text-xs font-medium"
                  >
                    <span className="w-4 h-4 rounded-full bg-teal-500/30 flex items-center justify-center text-[10px] font-bold">
                      {name.charAt(0).toUpperCase()}
                    </span>
                    <span>{name}</span>
                    <button
                      type="button"
                      onClick={() => toggleAssignee(name)}
                      className="text-teal-300/70 hover:text-rose-400"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5">
              {teamMembers.map((member) => {
                const isSelected = assignees.some((a) => a.toLowerCase() === member.toLowerCase());
                return (
                  <button
                    key={member}
                    type="button"
                    onClick={() => toggleAssignee(member)}
                    className={`px-2.5 py-1 rounded-xl border text-xs font-medium transition-all ${
                      isSelected
                        ? 'bg-teal-500/20 border-teal-500/50 text-teal-300'
                        : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white'
                    }`}
                  >
                    {isSelected ? '✓ ' : '+'}
                    {member}
                  </button>
                );
              })}

              <div className="flex items-center gap-1">
                <input
                  type="text"
                  placeholder="Другой ник..."
                  value={customAssigneeInput}
                  onChange={(e) => setCustomAssigneeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomAssignee();
                    }
                  }}
                  className="w-28 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-1 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-teal-500"
                />
                <button
                  type="button"
                  onClick={handleAddCustomAssignee}
                  className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-xl text-xs font-semibold"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Tags: No default tags, suggested +Bug, +Bot, +Plugin and custom tag */}
          <div className="space-y-2">
            <label className="font-semibold text-zinc-300">Теги</label>
            
            {tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 mb-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-850 border border-zinc-750 text-zinc-200 text-xs"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="text-zinc-500 hover:text-rose-400"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Quick tag buttons + custom tag input */}
            <div className="flex flex-wrap items-center gap-2">
              {requiredTags.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    if (!tags.includes(t)) {
                      setTags([...tags, t]);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition-all ${
                    tags.includes(t)
                      ? 'bg-teal-500/20 border-teal-500/50 text-teal-300'
                      : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white'
                  }`}
                >
                  +{t}
                </button>
              ))}

              {/* Custom tag input */}
              <div className="flex items-center gap-1 ml-1">
                <input
                  type="text"
                  placeholder="Свой тег..."
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  className="w-28 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-teal-500"
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  className="px-2.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-xl text-xs font-semibold"
                >
                  Добавить
                </button>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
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
              disabled={loading || !title.trim()}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-600 active:scale-95 text-white text-xs font-semibold shadow-md shadow-teal-500/20 transition-all disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>{loading ? 'Создание...' : 'Создать задачу'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
