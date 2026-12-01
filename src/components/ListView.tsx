import React from 'react';
import {
  Link as LinkIcon,
  ExternalLink,
  MessageSquare,
  CheckCircle2,
  PlayCircle,
  Eye,
  Circle,
  CheckSquare,
  Calendar,
} from 'lucide-react';
import { TaskPriority, TaskStatus } from '../types';
import { useTasks } from '../context/TaskContext';
import { formatFullDateTime, formatRelativeTime, getDeadlineInfo } from '../utils/date';
import { parseAssignees } from '../utils/assignees';

export const ListView: React.FC = () => {
  const { filteredTasks, setSelectedTaskId, getUnreadCommentCount } = useTasks();

  const statusIcons: Record<TaskStatus, { icon: React.ReactNode; label: string; text: string }> = {
    todo: {
      icon: <Circle className="w-3.5 h-3.5 text-zinc-400" />,
      label: 'К выполнению',
      text: 'text-zinc-400',
    },
    in_progress: {
      icon: <PlayCircle className="w-3.5 h-3.5 text-teal-400" />,
      label: 'В работе',
      text: 'text-teal-400',
    },
    review: {
      icon: <Eye className="w-3.5 h-3.5 text-amber-400" />,
      label: 'На проверке',
      text: 'text-amber-400',
    },
    done: {
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />,
      label: 'Завершено',
      text: 'text-emerald-400',
    },
  };

  const priorityBadges: Record<TaskPriority, { label: string; class: string }> = {
    urgent: { label: 'Срочно', class: 'text-rose-400 bg-rose-500/10 border-rose-500/20' },
    high: { label: 'Высокий', class: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
    medium: { label: 'Средний', class: 'text-teal-400 bg-teal-500/10 border-teal-500/20' },
    low: { label: 'Низкий', class: 'text-zinc-400 bg-zinc-800 border-zinc-700/60' },
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
      {/* Mobile Card List (< md) */}
      <div className="md:hidden space-y-2.5">
        {filteredTasks.length > 0 ? (
          filteredTasks.map((task) => {
            const prio = priorityBadges[task.priority] || priorityBadges.medium;
            const st = statusIcons[task.status] || statusIcons.todo;
            const assignees = parseAssignees(task.assignee_name);
            const commentCount = task.activity.filter((a) => a.type === 'comment').length;
            const unreadCount = getUnreadCommentCount(task);
            const deadlineInfo = getDeadlineInfo(task.due_date, task.status === 'done');
            const checklistMatches = task.description
              ? task.description.match(/^(\s*)(?:[-*]\s*)?\[([ xX])\]/gm) || []
              : [];
            const checklistTotal = checklistMatches.length;
            const checklistDone = task.description
              ? (task.description.match(/^(\s*)(?:[-*]\s*)?\[[xX]\]/gm) || []).length
              : 0;

            return (
              <div
                key={task.id}
                onClick={() => setSelectedTaskId(task.id)}
                className="bg-zinc-900/70 active:bg-zinc-900 border border-zinc-800 rounded-xl p-3.5 space-y-2.5 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono text-xs font-semibold text-teal-400">{task.id}</span>
                    <span
                      className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-medium border ${prio.class}`}
                    >
                      {prio.label}
                    </span>
                    {unreadCount > 0 && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-bold">
                        +{unreadCount}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-[11px] font-medium shrink-0">
                    {st.icon}
                    <span className={st.text}>{st.label}</span>
                  </div>
                </div>

                <div className="text-sm font-semibold text-zinc-100 font-manrope leading-snug">
                  {task.title}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {deadlineInfo && (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium border ${
                        deadlineInfo.urgency === 'overdue'
                          ? 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                          : deadlineInfo.urgency === 'soon'
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                          : 'bg-zinc-800/80 text-zinc-400 border-zinc-700/60'
                      }`}
                    >
                      <Calendar className="w-2.5 h-2.5" />
                      <span>{deadlineInfo.label}</span>
                    </span>
                  )}
                  {checklistTotal > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700/60 text-[10px] text-zinc-300 font-medium">
                      <CheckSquare className="w-2.5 h-2.5 text-teal-400" />
                      <span>
                        {checklistDone}/{checklistTotal}
                      </span>
                    </span>
                  )}
                  {task.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-1.5 py-0.5 rounded bg-zinc-800/80 text-[10px] text-zinc-400"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80 text-[11px] text-zinc-400">
                  <div className="flex items-center gap-1.5 min-w-0">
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
                    </div>
                    <span className="truncate">
                      {assignees.length > 0 ? assignees.join(', ') : 'Не назначен'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-zinc-500 font-mono">
                    {commentCount > 0 && (
                      <span className="flex items-center gap-1 text-zinc-400">
                        <MessageSquare className="w-3 h-3" />
                        <span>{commentCount}</span>
                      </span>
                    )}
                    <span>{formatRelativeTime(task.updated_at)}</span>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="py-12 text-center text-xs text-zinc-500 bg-zinc-900/50 border border-zinc-800 rounded-2xl">
            Нет задач по заданным критериям
          </div>
        )}
      </div>

      {/* Desktop Table (md+) */}
      <div className="hidden md:block bg-zinc-900/60 border border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-950/70 text-zinc-400 font-medium">
                <th className="py-3.5 px-4 w-24">ID</th>
                <th className="py-3.5 px-3 w-28">Приоритет</th>
                <th className="py-3.5 px-3">Задача</th>
                <th className="py-3.5 px-3 w-36">Статус</th>
                <th className="py-3.5 px-3 w-44">Исполнители</th>
                <th className="py-3.5 px-3 w-32">Дедлайн</th>
                <th className="py-3.5 px-3 w-32">Релиз / PR</th>
                <th className="py-3.5 px-4 w-32 text-right">Обновлено</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {filteredTasks.length > 0 ? (
                filteredTasks.map((task) => {
                  const prio = priorityBadges[task.priority] || priorityBadges.medium;
                  const st = statusIcons[task.status] || statusIcons.todo;
                  const assignees = parseAssignees(task.assignee_name);
                  const commentCount = task.activity.filter((a) => a.type === 'comment').length;
                  const unreadCount = getUnreadCommentCount(task);
                  const deadlineInfo = getDeadlineInfo(task.due_date, task.status === 'done');
                  const checklistMatches = task.description
                    ? task.description.match(/^(\s*)(?:[-*]\s*)?\[([ xX])\]/gm) || []
                    : [];
                  const checklistTotal = checklistMatches.length;
                  const checklistDone = task.description
                    ? (task.description.match(/^(\s*)(?:[-*]\s*)?\[[xX]\]/gm) || []).length
                    : 0;

                  return (
                    <tr
                      key={task.id}
                      onClick={() => setSelectedTaskId(task.id)}
                      className="hover:bg-zinc-850/60 cursor-pointer transition-colors group"
                    >
                      {/* ID */}
                      <td className="py-3.5 px-4 font-mono font-semibold text-zinc-400 group-hover:text-teal-400">
                        {task.id}
                      </td>

                      {/* Priority */}
                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-medium border ${prio.class}`}
                        >
                          {prio.label}
                        </span>
                      </td>

                      {/* Title & Tags */}
                      <td className="py-3.5 px-3 max-w-md">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-zinc-100 group-hover:text-white truncate font-manrope">
                            {task.title}
                          </span>
                          {checklistTotal > 0 && (
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded border shrink-0 transition-colors ${
                                checklistDone === checklistTotal
                                  ? 'bg-teal-500/15 text-teal-300 border-teal-500/30'
                                  : 'bg-zinc-800 text-zinc-300 border-zinc-700/60'
                              }`}
                              title={`Чек-лист: выполнено ${checklistDone} из ${checklistTotal}`}
                            >
                              <CheckSquare className="w-2.5 h-2.5 text-teal-400" />
                              <span>
                                {checklistDone}/{checklistTotal}
                              </span>
                            </span>
                          )}
                          {commentCount > 0 && (
                            <span className="flex items-center gap-1 text-[11px] text-zinc-500 shrink-0">
                              <MessageSquare className="w-3 h-3" />
                              <span>{commentCount}</span>
                            </span>
                          )}
                          {unreadCount > 0 && (
                            <span
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-bold shrink-0"
                              title={`Непрочитанных сообщений: ${unreadCount}`}
                            >
                              +{unreadCount}
                            </span>
                          )}
                        </div>
                        {task.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {task.tags.map((tag) => (
                              <span
                                key={tag}
                                className="px-1.5 py-0.5 rounded bg-zinc-800 text-[10px] text-zinc-400"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-1.5 font-medium">
                          {st.icon}
                          <span className={st.text}>{st.label}</span>
                        </div>
                      </td>

                      {/* Assignees */}
                      <td className="py-3.5 px-3">
                        <div
                          className="flex items-center gap-1.5 text-zinc-300 max-w-[170px]"
                          title={assignees.length > 0 ? assignees.join(', ') : 'Не назначен'}
                        >
                          <div className="flex items-center -space-x-1.5 shrink-0">
                            {assignees.length > 0 ? (
                              assignees.slice(0, 3).map((name) => (
                                <div
                                  key={name}
                                  className="w-5 h-5 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[10px] font-bold text-zinc-300 ring-1 ring-zinc-950"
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
                              <div className="w-5 h-5 rounded-full bg-teal-500/20 border border-teal-500/40 flex items-center justify-center text-[9px] font-bold text-teal-300 ring-1 ring-zinc-950">
                                +{assignees.length - 3}
                              </div>
                            )}
                          </div>
                          <span className="truncate">
                            {assignees.length > 0 ? assignees.join(', ') : 'Не назначен'}
                          </span>
                        </div>
                      </td>

                      {/* Deadline */}
                      <td className="py-3.5 px-3">
                        {deadlineInfo ? (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border whitespace-nowrap ${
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
                        ) : (
                          <span className="text-zinc-600 font-mono">—</span>
                        )}
                      </td>

                      {/* Release URL */}
                      <td className="py-3.5 px-3">
                        {task.release_url ? (
                          <a
                            href={task.release_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-teal-400 hover:text-teal-300 text-xs font-mono truncate max-w-[120px] underline underline-offset-2"
                            title={task.release_url}
                          >
                            <LinkIcon className="w-3 h-3 shrink-0" />
                            <span className="truncate">Ссылка</span>
                            <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                          </a>
                        ) : (
                          <span className="text-zinc-600 font-mono">—</span>
                        )}
                      </td>

                      {/* Updated Date */}
                      <td
                        className="py-3.5 px-4 text-right text-zinc-500 font-mono text-[11px]"
                        title={formatFullDateTime(task.updated_at)}
                      >
                        {formatRelativeTime(task.updated_at)}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-zinc-500">
                    Нет задач по заданным критериям
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
