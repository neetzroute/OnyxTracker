import React from 'react';
import {
  Link as LinkIcon,
  ExternalLink,
  MessageSquare,
  Clock,
  CheckCircle2,
  PlayCircle,
  Eye,
  Circle,
  Copy,
  Check,
} from 'lucide-react';
import { Task, TaskPriority, TaskStatus } from '../types';
import { useTasks } from '../context/TaskContext';
import { formatFullDateTime, formatRelativeTime } from '../utils/date';

export const ListView: React.FC = () => {
  const { filteredTasks, setSelectedTaskId } = useTasks();

  const statusIcons: Record<TaskStatus, { icon: React.ReactNode; label: string; text: string }> = {
    todo: {
      icon: <Circle className="w-3.5 h-3.5 text-onyx-400" />,
      label: 'Todo',
      text: 'text-onyx-400',
    },
    in_progress: {
      icon: <PlayCircle className="w-3.5 h-3.5 text-blue-400" />,
      label: 'In Progress',
      text: 'text-blue-400',
    },
    review: {
      icon: <Eye className="w-3.5 h-3.5 text-amber-400" />,
      label: 'Review',
      text: 'text-amber-400',
    },
    done: {
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />,
      label: 'Done',
      text: 'text-emerald-400',
    },
  };

  const priorityBadges: Record<TaskPriority, { label: string; class: string }> = {
    urgent: { label: 'Urgent', class: 'text-rose-400 bg-rose-950/40 border-rose-800/60' },
    high: { label: 'High', class: 'text-amber-400 bg-amber-950/40 border-amber-800/60' },
    medium: { label: 'Medium', class: 'text-blue-400 bg-blue-950/40 border-blue-800/60' },
    low: { label: 'Low', class: 'text-onyx-400 bg-onyx-800/60 border-onyx-700/60' },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="bg-onyx-900/90 border border-onyx-800/80 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-onyx-800 bg-onyx-950/60 text-onyx-400 font-medium">
                <th className="py-3 px-4 w-24">ID</th>
                <th className="py-3 px-3 w-28">Приоритет</th>
                <th className="py-3 px-3">Задача</th>
                <th className="py-3 px-3 w-36">Статус</th>
                <th className="py-3 px-3 w-36">Исполнитель</th>
                <th className="py-3 px-3 w-36">Релиз / PR</th>
                <th className="py-3 px-4 w-32 text-right">Обновлено</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-onyx-800/50">
              {filteredTasks.length > 0 ? (
                filteredTasks.map((task) => {
                  const prio = priorityBadges[task.priority] || priorityBadges.medium;
                  const st = statusIcons[task.status] || statusIcons.todo;
                  const commentCount = task.activity.filter((a) => a.type === 'comment').length;

                  return (
                    <tr
                      key={task.id}
                      onClick={() => setSelectedTaskId(task.id)}
                      className="hover:bg-onyx-850/80 cursor-pointer transition-colors group"
                    >
                      {/* ID */}
                      <td className="py-3 px-4 font-mono font-semibold text-onyx-400 group-hover:text-indigo-400">
                        {task.id}
                      </td>

                      {/* Priority */}
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-medium border ${prio.class}`}
                        >
                          {prio.label}
                        </span>
                      </td>

                      {/* Title & Tags */}
                      <td className="py-3 px-3 max-w-md">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-onyx-100 group-hover:text-white truncate">
                            {task.title}
                          </span>
                          {commentCount > 0 && (
                            <span className="flex items-center gap-1 text-[11px] text-onyx-500 shrink-0">
                              <MessageSquare className="w-3 h-3" />
                              <span>{commentCount}</span>
                            </span>
                          )}
                        </div>
                        {task.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {task.tags.map((tag) => (
                              <span
                                key={tag}
                                className="px-1 py-0.2 rounded bg-onyx-800 text-[10px] font-mono text-onyx-400"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5 font-medium">
                          {st.icon}
                          <span className={st.text}>{st.label}</span>
                        </div>
                      </td>

                      {/* Assignee */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5 text-onyx-300">
                          <div className="w-5 h-5 rounded-full bg-onyx-800 border border-onyx-700 flex items-center justify-center text-[10px] font-bold text-onyx-400">
                            {task.assignee_name ? task.assignee_name.charAt(0).toUpperCase() : '?'}
                          </div>
                          <span className="truncate">{task.assignee_name || 'Не назначен'}</span>
                        </div>
                      </td>

                      {/* Release URL */}
                      <td className="py-3 px-3">
                        {task.release_url ? (
                          <a
                            href={task.release_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 text-xs font-mono truncate max-w-[120px] underline underline-offset-2"
                            title={task.release_url}
                          >
                            <LinkIcon className="w-3 h-3 shrink-0" />
                            <span className="truncate">Ссылка</span>
                            <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                          </a>
                        ) : (
                          <span className="text-onyx-600 font-mono">—</span>
                        )}
                      </td>

                      {/* Updated Date */}
                      <td
                        className="py-3 px-4 text-right text-onyx-500 font-mono text-[11px] cursor-help"
                        title={formatFullDateTime(task.updated_at)}
                      >
                        {formatRelativeTime(task.updated_at)}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-onyx-500 font-mono">
                    Нет задач, удовлетворяющих условиям фильтрации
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
