import React, { useState } from 'react';
import { Plus, X, Tag, UserCheck, AlertTriangle, Sparkles } from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import { TaskPriority } from '../types';

export const CreateTaskModal: React.FC = () => {
  const { isCreateModalOpen, setIsCreateModalOpen, createTask, tasks } = useTasks();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(['Frontend']);
  const [assigneeName, setAssigneeName] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isCreateModalOpen) return null;

  const handleClose = () => {
    setIsCreateModalOpen(false);
    setTitle('');
    setDescription('');
    setTags(['Frontend']);
    setAssigneeName('');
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setLoading(true);
    try {
      await createTask({
        title: title.trim(),
        description: description.trim(),
        priority,
        tags,
        assignee_name: assigneeName.trim() || null,
      });
      handleClose();
    } catch (err: any) {
      alert(err.message || 'Ошибка создания задачи');
    } finally {
      setLoading(false);
    }
  };

  // Popular default tag suggestions
  const defaultSuggestions = ['Backend', 'Frontend', 'Bot', 'Plugin', 'Bug', 'Feature', 'Security'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-onyx-900 border border-onyx-800 rounded-2xl shadow-2xl p-6 space-y-5 animate-scale-in"
      >
        <div className="flex items-center justify-between border-b border-onyx-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Новая задача</h2>
              <span className="text-xs text-onyx-400">Добавить задачу в трекер команды</span>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1 rounded-lg text-onyx-400 hover:text-white hover:bg-onyx-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Title */}
          <div className="space-y-1">
            <label className="font-medium text-onyx-300">
              Заголовок задачи <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              placeholder="Например: Добавить экспорт отчётов в PDF"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-onyx-950 border border-onyx-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-onyx-600 focus:outline-none focus:border-indigo-500"
              autoFocus
              required
            />
          </div>

          {/* Description */}
          <div className="space-y-1">
            <label className="font-medium text-onyx-300">
              Подробное описание (Markdown поддерживается)
            </label>
            <textarea
              rows={4}
              placeholder="### Требования&#10;- [ ] Реализовать метод API&#10;- [ ] Протестировать на стажировке"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-onyx-950 border border-onyx-800 rounded-xl px-3.5 py-2 text-xs font-mono text-onyx-200 placeholder-onyx-600 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Priority & Assignee Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-medium text-onyx-300">Приоритет</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full bg-onyx-950 border border-onyx-800 rounded-xl px-3 py-2 text-xs text-onyx-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="urgent">Срочный (Urgent)</option>
                <option value="high">Высокий (High)</option>
                <option value="medium">Средний (Medium)</option>
                <option value="low">Низкий (Low)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-medium text-onyx-300">Исполнитель (никнейм)</label>
              <input
                type="text"
                placeholder="Оставить пустым или имя разработчика"
                value={assigneeName}
                onChange={(e) => setAssigneeName(e.target.value)}
                className="w-full bg-onyx-950 border border-onyx-800 rounded-xl px-3 py-2 text-xs text-onyx-200 placeholder-onyx-600 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Tags */}
          <div className="space-y-1.5">
            <label className="font-medium text-onyx-300">Теги и категории</label>
            <div className="flex flex-wrap items-center gap-1.5 mb-2">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-onyx-800 border border-onyx-700 text-onyx-300 font-mono text-[11px]"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="text-onyx-500 hover:text-rose-400"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  placeholder="Добавить тег..."
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  className="w-28 bg-onyx-950 border border-onyx-800 rounded-lg px-2 py-1 text-[11px] text-onyx-200 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  className="px-2 py-1 bg-onyx-800 hover:bg-onyx-700 text-onyx-300 rounded-lg text-[11px]"
                >
                  +
                </button>
              </div>
            </div>

            {/* Popular quick tags */}
            <div className="flex flex-wrap items-center gap-1 pt-1 text-[10px] text-onyx-500">
              <span>Быстрые теги:</span>
              {defaultSuggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    if (!tags.includes(s)) setTags([...tags, s]);
                  }}
                  className="px-1.5 py-0.5 rounded bg-onyx-950 border border-onyx-850 hover:border-onyx-700 hover:text-onyx-300 transition-colors"
                >
                  +{s}
                </button>
              ))}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-onyx-800/80">
            <button
              type="button"
              onClick={handleClose}
              className="px-3.5 py-2 rounded-xl bg-onyx-800 hover:bg-onyx-700 text-onyx-300 text-xs font-medium transition-colors"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={loading || !title.trim()}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/30 transition-all active:scale-95 disabled:opacity-50"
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
