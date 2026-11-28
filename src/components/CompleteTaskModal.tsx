import React, { useState } from 'react';
import { Check, X, Link as LinkIcon, MessageSquare } from 'lucide-react';
import { useTasks } from '../context/TaskContext';

export const CompleteTaskModal: React.FC = () => {
  const { tasks, completeModalTaskId, setCompleteModalTaskId, submitReview } = useTasks();
  const [releaseUrl, setReleaseUrl] = useState('');
  const [finalComment, setFinalComment] = useState('');
  const [loading, setLoading] = useState(false);

  if (!completeModalTaskId) return null;

  const currentTask = tasks.find((t) => t.id === completeModalTaskId);
  if (!currentTask) return null;

  const handleClose = () => {
    setCompleteModalTaskId(null);
    setReleaseUrl('');
    setFinalComment('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await submitReview(completeModalTaskId, releaseUrl, finalComment);
      handleClose();
    } catch (err: any) {
      alert(err.message || 'Ошибка при завершении задачи');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl p-6 space-y-5 animate-scale-in"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
              <Check className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white font-manrope">Завершение задачи</h2>
              <span className="text-xs text-zinc-400 font-mono">{currentTask.id}: {currentTask.title}</span>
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
          {/* Release URL Input */}
          <div className="space-y-1.5">
            <label className="font-semibold text-zinc-300 flex items-center gap-1.5">
              <LinkIcon className="w-3.5 h-3.5 text-teal-400" />
              <span>Ссылка на результат / релиз / PR:</span>
            </label>
            <input
              type="url"
              placeholder="https://github.com/org/repo/pull/42 или ссылка на билд/диск"
              value={releaseUrl}
              onChange={(e) => setReleaseUrl(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-teal-500"
              autoFocus
            />
            <p className="text-[11px] text-zinc-500">
              GitHub Release, Pull Request, коммит или ссылка на артефакт.
            </p>
          </div>

          {/* Final Comment Input */}
          <div className="space-y-1.5">
            <label className="font-semibold text-zinc-300 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-zinc-400" />
              <span>Финальный комментарий (необязательно):</span>
            </label>
            <textarea
              rows={3}
              placeholder="Что сделано, на что обратить внимание при проверке..."
              value={finalComment}
              onChange={(e) => setFinalComment(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-teal-500"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-zinc-800">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-xl bg-zinc-850 hover:bg-zinc-800 text-zinc-300 text-xs font-medium transition-colors"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-600 active:scale-95 text-white text-xs font-semibold shadow-md shadow-teal-500/20 transition-all disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>{loading ? 'Отправка...' : 'Отправить на проверку'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
