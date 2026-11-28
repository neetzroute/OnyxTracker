import React, { useState } from 'react';
import {
  ExternalLink,
  Copy,
  Check,
  MessageSquare,
  Clock,
  Play,
  CheckCircle2,
  RotateCcw,
  User as UserIcon,
  Link as LinkIcon,
  MoreVertical,
  Trash2,
} from 'lucide-react';
import { Task, TaskPriority } from '../types';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TaskContext';
import { formatFullDateTime, formatRelativeTime } from '../utils/date';

interface TaskCardProps {
  task: Task;
}

export const TaskCard: React.FC<TaskCardProps> = ({ task }) => {
  const { currentUser, isAdmin } = useAuth();
  const {
    setSelectedTaskId,
    setCompleteModalTaskId,
    claimTask,
    approveDone,
    reopenTask,
    deleteTask,
  } = useTasks();

  const [copiedLink, setCopiedLink] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const handleCopyRelease = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!task.release_url) return;
    navigator.clipboard.writeText(task.release_url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleOpenRelease = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!task.release_url) return;
    window.open(task.release_url, '_blank', 'noopener,noreferrer');
  };

  const handleClaim = (e: React.MouseEvent) => {
    e.stopPropagation();
    claimTask(task.id);
  };

  const handleComplete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCompleteModalTaskId(task.id);
  };

  const handleApprove = (e: React.MouseEvent) => {
    e.stopPropagation();
    approveDone(task.id);
  };

  const handleReopen = (e: React.MouseEvent) => {
    e.stopPropagation();
    reopenTask(task.id);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(`Удалить задачу ${task.id}?`)) {
      deleteTask(task.id);
    }
  };

  // Priority badge styling
  const priorityConfig: Record<
    TaskPriority,
    { label: string; bg: string; text: string; dot: string; pulse?: boolean }
  > = {
    urgent: {
      label: 'Urgent',
      bg: 'bg-rose-950/40 border-rose-800/60',
      text: 'text-rose-400',
      dot: 'bg-rose-500',
      pulse: true,
    },
    high: {
      label: 'High',
      bg: 'bg-amber-950/40 border-amber-800/60',
      text: 'text-amber-400',
      dot: 'bg-amber-400',
    },
    medium: {
      label: 'Medium',
      bg: 'bg-blue-950/40 border-blue-800/60',
      text: 'text-blue-400',
      dot: 'bg-blue-400',
    },
    low: {
      label: 'Low',
      bg: 'bg-onyx-800/80 border-onyx-700/60',
      text: 'text-onyx-400',
      dot: 'bg-onyx-500',
    },
  };

  const prio = priorityConfig[task.priority] || priorityConfig.medium;
  const commentCount = task.activity.filter((a) => a.type === 'comment').length;

  return (
    <div
      onClick={() => setSelectedTaskId(task.id)}
      className="group relative bg-onyx-900/90 hover:bg-onyx-850 border border-onyx-800/80 hover:border-onyx-700 rounded-xl p-3.5 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md flex flex-col justify-between"
    >
      <div>
        {/* Top Header: ID & Priority & Menu */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-onyx-400 group-hover:text-indigo-400 transition-colors">
              {task.id}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium border ${prio.bg} ${prio.text}`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${prio.dot} ${
                  prio.pulse ? 'animate-ping inline-block' : ''
                }`}
              />
              {prio.label}
            </span>
          </div>

          <div className="flex items-center gap-1">
            {isAdmin && (
              <div className="relative">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowMenu(!showMenu);
                  }}
                  className="p-1 rounded hover:bg-onyx-800 text-onyx-500 hover:text-onyx-300 opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Опции задачи"
                >
                  <MoreVertical className="w-3.5 h-3.5" />
                </button>
                {showMenu && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-0 top-6 z-20 w-32 bg-onyx-900 border border-onyx-700 rounded-lg shadow-xl py-1"
                  >
                    <button
                      onClick={handleDelete}
                      className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-rose-400 hover:bg-rose-950/30 transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Удалить</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Title */}
        <h3 className="text-xs sm:text-sm font-medium text-onyx-100 group-hover:text-white leading-snug line-clamp-2 mb-2">
          {task.title}
        </h3>

        {/* Tags */}
        {task.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2.5">
            {task.tags.map((tag) => (
              <span
                key={tag}
                className="px-1.5 py-0.5 rounded bg-onyx-800/80 border border-onyx-700/50 text-[10px] font-mono text-onyx-400"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Release URL preview badge (prominent field requested by user) */}
        {task.release_url && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-md bg-indigo-950/30 border border-indigo-800/40 text-indigo-300 text-[11px] font-mono mb-3 group/link hover:bg-indigo-950/50 transition-colors"
          >
            <div className="flex items-center gap-1.5 truncate">
              <LinkIcon className="w-3 h-3 text-indigo-400 shrink-0" />
              <span className="truncate">{task.release_url}</span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={handleCopyRelease}
                className="p-1 hover:text-white rounded transition-colors"
                title="Скопировать ссылку"
              >
                {copiedLink ? (
                  <Check className="w-3 h-3 text-emerald-400" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
              </button>
              <button
                onClick={handleOpenRelease}
                className="p-1 hover:text-white rounded transition-colors"
                title="Открыть в новой вкладке"
              >
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer: Assignee & Timestamp & Action Buttons */}
      <div className="pt-2 border-t border-onyx-800/60 mt-1 flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs text-onyx-400">
          
          {/* Assignee */}
          <div className="flex items-center gap-1.5">
            <div
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                task.assignee_name
                  ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40'
                  : 'bg-onyx-800 text-onyx-500 border border-onyx-700'
              }`}
            >
              {task.assignee_name ? task.assignee_name.charAt(0).toUpperCase() : '?'}
            </div>
            <span className="text-[11px] truncate max-w-[100px]">
              {task.assignee_name || 'Не назначен'}
            </span>
          </div>

          {/* Timestamp and Comment counter */}
          <div className="flex items-center gap-2 text-[11px] text-onyx-500">
            {commentCount > 0 && (
              <span className="flex items-center gap-1 text-onyx-400">
                <MessageSquare className="w-3 h-3" />
                <span>{commentCount}</span>
              </span>
            )}
            <span
              className="flex items-center gap-1 cursor-help hover:text-onyx-300 transition-colors"
              title={`Создана: ${formatFullDateTime(task.created_at)}\nОбновлена: ${formatFullDateTime(
                task.updated_at
              )}`}
            >
              <Clock className="w-3 h-3" />
              <span>{formatRelativeTime(task.updated_at)}</span>
            </span>
          </div>
        </div>

        {/* Quick Action button bar */}
        <div className="flex items-center justify-end gap-1.5 pt-1">
          {/* Developer: Claim task */}
          {task.status === 'todo' && (!task.assignee_name || task.assignee_name !== currentUser?.nickname) && (
            <button
              onClick={handleClaim}
              className="w-full flex items-center justify-center gap-1 px-2.5 py-1 rounded bg-onyx-800 hover:bg-onyx-700 text-onyx-200 text-xs font-medium border border-onyx-700/60 transition-colors"
            >
              <Play className="w-3 h-3 text-indigo-400 fill-indigo-400/20" />
              <span>Взять в работу</span>
            </button>
          )}

          {/* Developer: Complete task */}
          {task.status === 'in_progress' && (
            <button
              onClick={handleComplete}
              className="w-full flex items-center justify-center gap-1 px-2.5 py-1 rounded bg-emerald-950/40 hover:bg-emerald-900/50 text-emerald-300 text-xs font-medium border border-emerald-800/60 transition-colors"
            >
              <Check className="w-3 h-3 text-emerald-400" />
              <span>Завершить задачу</span>
            </button>
          )}

          {/* Admin: Review controls */}
          {task.status === 'review' && (
            <div className="w-full flex items-center gap-1.5">
              {isAdmin && (
                <button
                  onClick={handleReopen}
                  className="flex-1 flex items-center justify-center gap-1 px-2 py-1 rounded bg-onyx-800 hover:bg-onyx-700 text-onyx-300 text-xs font-medium border border-onyx-700"
                  title="Отправить обратно в работу"
                >
                  <RotateCcw className="w-3 h-3 text-amber-400" />
                  <span>Доработать</span>
                </button>
              )}
              {isAdmin && (
                <button
                  onClick={handleApprove}
                  className="flex-1 flex items-center justify-center gap-1 px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shadow-sm transition-colors"
                  title="Принять и закрыть задачу"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Принять</span>
                </button>
              )}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
