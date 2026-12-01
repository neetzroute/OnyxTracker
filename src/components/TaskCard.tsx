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
  Link as LinkIcon,
  MoreVertical,
  Trash2,
  CheckSquare,
  Calendar,
  Share2,
} from 'lucide-react';
import { Task, TaskPriority } from '../types';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TaskContext';
import { formatFullDateTime, formatRelativeTime, getDeadlineInfo } from '../utils/date';
import { parseAssignees, hasAssignee } from '../utils/assignees';

interface TaskCardProps {
  task: Task;
  onDragStartTask?: (taskId: string) => void;
  onDragEndTask?: () => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  onDragStartTask,
  onDragEndTask,
}) => {
  const { currentUser } = useAuth();
  const {
    setSelectedTaskId,
    setCompleteModalTaskId,
    claimTask,
    approveDone,
    reopenTask,
    deleteTask,
    getUnreadCommentCount,
  } = useTasks();

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedDeepLink, setCopiedDeepLink] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const handleCopyDeepLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = new URL(window.location.href);
    url.searchParams.set('task', task.id);
    navigator.clipboard.writeText(url.toString());
    setCopiedDeepLink(true);
    setTimeout(() => {
      setCopiedDeepLink(false);
      setShowMenu(false);
    }, 1000);
  };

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

  const priorityConfig: Record<
    TaskPriority,
    { label: string; badge: string; dot: string }
  > = {
    urgent: {
      label: 'Срочно',
      badge: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
      dot: 'bg-rose-400',
    },
    high: {
      label: 'Высокий',
      badge: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
      dot: 'bg-amber-400',
    },
    medium: {
      label: 'Средний',
      badge: 'bg-teal-500/10 text-teal-400 border-teal-500/20',
      dot: 'bg-teal-400',
    },
    low: {
      label: 'Низкий',
      badge: 'bg-zinc-800 text-zinc-400 border-zinc-700/60',
      dot: 'bg-zinc-500',
    },
  };

  const prio = priorityConfig[task.priority] || priorityConfig.medium;
  const assignees = parseAssignees(task.assignee_name);
  const commentCount = task.activity.filter((a) => a.type === 'comment').length;
  const unreadCount = getUnreadCommentCount(task);
  const deadlineInfo = getDeadlineInfo(task.due_date, task.status === 'done');
  const checklistMatches = task.description ? task.description.match(/^(\s*)(?:[-*]\s*)?\[([ xX])\]/gm) || [] : [];
  const checklistTotal = checklistMatches.length;
  const checklistDone = task.description ? (task.description.match(/^(\s*)(?:[-*]\s*)?\[[xX]\]/gm) || []).length : 0;

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('text/plain', task.id);
    e.dataTransfer.effectAllowed = 'move';
    setIsDragging(true);
    onDragStartTask?.(task.id);
  };

  const handleDragEnd = () => {
    setIsDragging(false);
    onDragEndTask?.();
  };

  const cardBorderClass =
    deadlineInfo?.urgency === 'overdue'
      ? 'border-rose-500/45 hover:border-rose-500/70'
      : deadlineInfo?.urgency === 'soon'
      ? 'border-amber-500/40 hover:border-amber-500/70'
      : 'border-zinc-800 hover:border-zinc-700';

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={() => setSelectedTaskId(task.id)}
      className={`group relative bg-zinc-900/80 hover:bg-zinc-900 border ${cardBorderClass} rounded-xl p-4 transition-all duration-150 cursor-grab active:cursor-grabbing shadow-sm flex flex-col justify-between ${
        isDragging ? 'opacity-40 scale-[0.98]' : ''
      }`}
    >
      <div>
        {/* Header: ID, Priority, Unread, More menu */}
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-xs font-semibold text-zinc-400 group-hover:text-teal-400 transition-colors">
              {task.id}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border ${prio.badge}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${prio.dot}`} />
              {prio.label}
            </span>
            {unreadCount > 0 && (
              <span
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-bold animate-pulse"
                title={`Непрочитанных сообщений: ${unreadCount}`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                +{unreadCount}
              </span>
            )}
          </div>

          {currentUser && (
            <div className="relative">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMenu(!showMenu);
                }}
                className="p-1 rounded-md hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                title="Опции"
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </button>
              {showMenu && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-0 top-6 z-20 w-40 bg-zinc-950 border border-zinc-800 rounded-xl shadow-xl py-1"
                >
                  <button
                    onClick={handleCopyDeepLink}
                    className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 transition-colors"
                  >
                    {copiedDeepLink ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Share2 className="w-3 h-3 text-teal-400" />
                    )}
                    <span>{copiedDeepLink ? 'Скопировано' : 'Ссылка на задачу'}</span>
                  </button>
                  <button
                    onClick={handleDelete}
                    className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-rose-400 hover:bg-rose-950/40 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Удалить</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Title */}
        <h3 className="text-sm font-semibold text-zinc-100 group-hover:text-white leading-snug line-clamp-2 mb-2 font-manrope">
          {task.title}
        </h3>

        {/* Deadline Badge */}
        {deadlineInfo && (
          <div className="mb-2.5">
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                deadlineInfo.urgency === 'overdue'
                  ? 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                  : deadlineInfo.urgency === 'soon'
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                  : 'bg-zinc-800/80 text-zinc-400 border-zinc-700/60'
              }`}
              title={`Срок сдачи: ${deadlineInfo.shortDate}`}
            >
              <Calendar className="w-3 h-3 shrink-0" />
              <span>{deadlineInfo.label}</span>
            </span>
          </div>
        )}

        {/* Tags */}
        {task.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {task.tags.map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded-md bg-zinc-800/60 border border-zinc-700/40 text-[11px] text-zinc-400"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Release URL preview */}
        {task.release_url && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-between gap-1.5 px-3 py-1.5 rounded-lg bg-teal-500/10 border border-teal-500/20 text-teal-300 text-xs font-mono mb-3"
          >
            <div className="flex items-center gap-1.5 truncate">
              <LinkIcon className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              <span className="truncate">{task.release_url}</span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={handleCopyRelease}
                className="p-1 hover:text-white rounded transition-colors"
                title="Копировать"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={handleOpenRelease}
                className="p-1 hover:text-white rounded transition-colors"
                title="Открыть"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer: Assignee & Date & Actions */}
      <div className="pt-3 border-t border-zinc-800/80 flex flex-col gap-2.5">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          
          {/* Assignees */}
          <div
            className="flex items-center gap-2 min-w-0"
            title={assignees.length > 0 ? assignees.join(', ') : 'Не назначен'}
          >
            <div className="flex items-center -space-x-1.5 shrink-0">
              {assignees.length > 0 ? (
                assignees.slice(0, 3).map((name) => (
                  <div
                    key={name}
                    className="w-5 h-5 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[10px] font-bold text-zinc-300 ring-1 ring-zinc-900"
                  >
                    {name.charAt(0).toUpperCase()}
                  </div>
                ))
              ) : (
                <div className="w-5 h-5 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[10px] font-bold text-zinc-500">
                  ?
                </div>
              )}
              {assignees.length > 3 && (
                <div className="w-5 h-5 rounded-full bg-teal-500/20 border border-teal-500/40 flex items-center justify-center text-[9px] font-bold text-teal-300 ring-1 ring-zinc-900">
                  +{assignees.length - 3}
                </div>
              )}
            </div>
            <span className="text-xs text-zinc-300 truncate max-w-[125px]">
              {assignees.length > 0 ? assignees.join(', ') : 'Не назначен'}
            </span>
          </div>

          {/* Comments & Date */}
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            {checklistTotal > 0 && (
              <span
                className={`flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded border transition-colors ${
                  checklistDone === checklistTotal
                    ? 'bg-teal-500/15 text-teal-300 border-teal-500/30'
                    : 'bg-zinc-800 text-zinc-300 border-zinc-700/60'
                }`}
                title={`Чек-лист: выполнено ${checklistDone} из ${checklistTotal}`}
              >
                <CheckSquare className="w-3 h-3 text-teal-400" />
                <span>{checklistDone}/{checklistTotal}</span>
              </span>
            )}
            {commentCount > 0 && (
              <span className="flex items-center gap-1 text-zinc-400">
                <MessageSquare className="w-3 h-3" />
                <span>{commentCount}</span>
              </span>
            )}
            <span
              className="flex items-center gap-1 hover:text-zinc-300 transition-colors"
              title={`Создана: ${formatFullDateTime(task.created_at)}`}
            >
              <Clock className="w-3 h-3" />
              <span>{formatRelativeTime(task.updated_at)}</span>
            </span>
          </div>
        </div>

        {/* Action Button */}
        {task.status === 'todo' && !hasAssignee(task.assignee_name, currentUser?.nickname) && (
          <button
            onClick={handleClaim}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium border border-zinc-700 transition-colors"
          >
            <Play className="w-3.5 h-3.5 text-teal-400 fill-teal-400/20" />
            <span>Взять в работу</span>
          </button>
        )}

        {task.status === 'in_progress' && (
          <button
            onClick={handleComplete}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-600 text-white text-xs font-semibold shadow-sm shadow-teal-500/20 transition-all active:scale-98"
          >
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Завершить (Релиз)</span>
          </button>
        )}

        {task.status === 'review' && (
          <div className="w-full flex items-center gap-2">
            <button
              onClick={handleReopen}
              className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium border border-zinc-700 transition-colors"
            >
              <RotateCcw className="w-3 h-3 text-amber-400" />
              <span>Доработать</span>
            </button>
            <button
              onClick={handleApprove}
              className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-600 text-white text-xs font-semibold shadow-sm transition-all"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Принять</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
