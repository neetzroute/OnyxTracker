import React, { useState } from 'react';
import { Check, X, Link as LinkIcon, MessageSquare, Sparkles } from 'lucide-react';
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-onyx-900 border border-onyx-800 rounded-2xl shadow-2xl p-6 space-y-5 animate-scale-in"
      >
        <div className="flex items-center justify-between border-b border-onyx-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Завершение задачи</h2>
              <span className="text-xs text-onyx-400 font-mono">{currentTask.id}: {currentTask.title}</span>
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
          {/* Release URL Input */}
          <div className="space-y-1.5">
            <label className="font-medium text-onyx-300 flex items-center gap-1.5">
              <LinkIcon className="w-3.5 h-3.5 text-indigo-400" />
              <span>Ссылка на результат / релиз / PR:</span>
            </label>
            <input
              type="url"
              placeholder="https://github.com/org/repo/pull/42 или ссылка на билд/диск"
              value={releaseUrl}
              onChange={(e) => setReleaseUrl(e.target.value)}
              className="w-full bg-onyx-950 border border-onyx-800 rounded-xl px-3.5 py-2 text-xs text-onyx-100 placeholder-onyx-600 focus:outline-none focus:border-indigo-500"
              autoFocus
            />
            <p className="text-[11px] text-onyx-500">
              Ссылка на GitHub Release, Pull Request, Commit, Google Drive или артефакт.
            </p>
          </div>

          {/* Final Comment Input */}
          <div className="space-y-1.5">
            <label className="font-medium text-onyx-300 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-onyx-400" />
              <span>Финальный комментарий (необязательно):</span>
            </label>
            <textarea
              rows={3}
              placeholder="Что сделано, на что обратить внимание при проверке..."
              value={finalComment}
              onChange={(e) => setFinalComment(e.target.value)}
              className="w-full bg-onyx-950 border border-onyx-800 rounded-xl px-3.5 py-2 text-xs text-onyx-100 placeholder-onyx-600 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-onyx-800/80">
            <button
              type="button"
              onClick={handleClose}
              className="px-3.5 py-2 rounded-xl bg-onyx-800 hover:bg-onyx-700 text-onyx-300 text-xs font-medium transition-colors"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-600/20 transition-all active:scale-95 disabled:opacity-50"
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
