import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  BarChart3,
  Users,
  Calendar,
  AlertTriangle,
  PlayCircle,
  Search,
  Link as LinkIcon,
  ExternalLink,
  Archive,
  X,
} from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import { useAuth } from '../context/AuthContext';
import { TaskPriority } from '../types';
import { formatFullDateTime, formatShortDate } from '../utils/date';
import { parseAssignees, hasAssignee } from '../utils/assignees';

type DatePreset = 'all' | '7d' | '30d' | 'custom';

export const AnalyticsView: React.FC = () => {
  const { tasks, setSelectedTaskId } = useTasks();
  const { registeredUsers } = useAuth();

  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const now = Date.now();
  const weekAgoMs = now - 7 * 24 * 60 * 60 * 1000;

  // Date boundaries for selected range
  const { rangeStartMs, rangeEndMs } = useMemo(() => {
    if (datePreset === '7d') {
      return { rangeStartMs: now - 7 * 24 * 60 * 60 * 1000, rangeEndMs: null };
    }
    if (datePreset === '30d') {
      return { rangeStartMs: now - 30 * 24 * 60 * 60 * 1000, rangeEndMs: null };
    }
    if (datePreset === 'custom') {
      const start = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
      const end = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null;
      return {
        rangeStartMs: start && !isNaN(start) ? start : null,
        rangeEndMs: end && !isNaN(end) ? end : null,
      };
    }
    return { rangeStartMs: null, rangeEndMs: null };
  }, [datePreset, dateFrom, dateTo, now]);

  // All done tasks
  const doneTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.status === 'done')
        .sort((a, b) => {
          const aTime = new Date(a.completed_at || a.updated_at).getTime();
          const bTime = new Date(b.completed_at || b.updated_at).getTime();
          return bTime - aTime;
        }),
    [tasks]
  );

  // Filtered archive tasks
  const filteredDoneTasks = useMemo(() => {
    return doneTasks.filter((task) => {
      const completedTime = new Date(task.completed_at || task.updated_at).getTime();
      if (rangeStartMs !== null && completedTime < rangeStartMs) return false;
      if (rangeEndMs !== null && completedTime > rangeEndMs) return false;

      if (assigneeFilter !== 'all') {
        if (assigneeFilter === 'unassigned') {
          if (parseAssignees(task.assignee_name).length > 0) return false;
        } else if (!hasAssignee(task.assignee_name, assigneeFilter)) {
          return false;
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          task.title.toLowerCase().includes(q) ||
          task.id.toLowerCase().includes(q) ||
          task.tags.some((tag) => tag.toLowerCase().includes(q));
        if (!match) return false;
      }

      return true;
    });
  }, [doneTasks, rangeStartMs, rangeEndMs, assigneeFilter, searchQuery]);

  // Summary metrics
  const metrics = useMemo(() => {
    const closedThisWeek = doneTasks.filter((t) => {
      const ts = new Date(t.completed_at || t.updated_at).getTime();
      return ts >= weekAgoMs;
    }).length;

    const activeTasks = tasks.filter((t) => t.status !== 'done');
    const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
    const overdue = activeTasks.filter((t) => {
      if (!t.due_date) return false;
      const due = new Date(t.due_date).getTime();
      return !isNaN(due) && due < now;
    }).length;

    return {
      closedThisWeek,
      totalDone: doneTasks.length,
      activeCount: activeTasks.length,
      inProgress,
      overdue,
    };
  }, [tasks, doneTasks, weekAgoMs, now]);

  // Team workload statistics
  const teamStats = useMemo(() => {
    const map = new Map<
      string,
      {
        username: string;
        todo: number;
        inProgress: number;
        review: number;
        doneInRange: number;
        doneTotal: number;
      }
    >();

    const ensure = (name: string) => {
      const key = name.trim().toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          username: name.trim(),
          todo: 0,
          inProgress: 0,
          review: 0,
          doneInRange: 0,
          doneTotal: 0,
        });
      }
      return map.get(key)!;
    };

    registeredUsers.forEach((u) => {
      if (u.username) ensure(u.username);
    });

    tasks.forEach((t) => {
      const assignees = parseAssignees(t.assignee_name);
      if (assignees.length === 0) return;
      for (const name of assignees) {
        const entry = ensure(name);
        if (t.status === 'todo') entry.todo++;
        else if (t.status === 'in_progress') entry.inProgress++;
        else if (t.status === 'review') entry.review++;
        else if (t.status === 'done') {
          entry.doneTotal++;
          const ts = new Date(t.completed_at || t.updated_at).getTime();
          const inRange =
            (rangeStartMs === null || ts >= rangeStartMs) &&
            (rangeEndMs === null || ts <= rangeEndMs);
          if (inRange) entry.doneInRange++;
        }
      }
    });

    return Array.from(map.values()).sort(
      (a, b) =>
        b.inProgress + b.review + b.doneInRange - (a.inProgress + a.review + a.doneInRange)
    );
  }, [registeredUsers, tasks, rangeStartMs, rangeEndMs]);

  const allAssignees = useMemo(() => {
    const names = new Set<string>();
    doneTasks.forEach((t) => {
      parseAssignees(t.assignee_name).forEach((name) => names.add(name));
    });
    return Array.from(names).sort();
  }, [doneTasks]);

  const priorityBadges: Record<TaskPriority, { label: string; class: string }> = {
    urgent: { label: 'Срочно', class: 'text-rose-400 bg-rose-500/10 border-rose-500/20' },
    high: { label: 'Высокий', class: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
    medium: { label: 'Средний', class: 'text-teal-400 bg-teal-500/10 border-teal-500/20' },
    low: { label: 'Низкий', class: 'text-zinc-400 bg-zinc-800 border-zinc-700/60' },
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-400 mb-1">Закрыто за 7 дней</p>
            <p className="text-2xl font-bold text-emerald-400 font-manrope">
              {metrics.closedThisWeek}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-400 mb-1">Всего завершено</p>
            <p className="text-2xl font-bold text-white font-manrope">{metrics.totalDone}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-300">
            <Archive className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-400 mb-1">Активных / В работе</p>
            <p className="text-2xl font-bold text-teal-400 font-manrope">
              {metrics.activeCount}{' '}
              <span className="text-sm font-normal text-zinc-500">/ {metrics.inProgress}</span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
            <PlayCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-400 mb-1">Просрочено дедлайнов</p>
            <p
              className={`text-2xl font-bold font-manrope ${
                metrics.overdue > 0 ? 'text-rose-400' : 'text-zinc-300'
              }`}
            >
              {metrics.overdue}
            </p>
          </div>
          <div
            className={`w-10 h-10 rounded-xl border flex items-center justify-center ${
              metrics.overdue > 0
                ? 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                : 'bg-zinc-800 border-zinc-700 text-zinc-400'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Team Workload */}
      <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-teal-400" />
            <h2 className="text-sm font-bold text-white font-manrope">
              Загрузка и статистика по разработчикам
            </h2>
          </div>
          <span className="text-[11px] text-zinc-500">
            {datePreset === 'all'
              ? 'За всё время'
              : datePreset === '7d'
              ? 'За последние 7 дней'
              : datePreset === '30d'
              ? 'За последние 30 дней'
              : 'За выбранный период'}
          </span>
        </div>

        {teamStats.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {teamStats.map((member) => {
              const activeLoad = member.todo + member.inProgress + member.review;
              const maxBar = Math.max(activeLoad, 5);
              const inProgPct = Math.min(100, Math.round((member.inProgress / maxBar) * 100));
              const reviewPct = Math.min(100 - inProgPct, Math.round((member.review / maxBar) * 100));
              const todoPct = Math.min(
                100 - inProgPct - reviewPct,
                Math.round((member.todo / maxBar) * 100)
              );

              return (
                <div
                  key={member.username}
                  className="bg-zinc-950/70 border border-zinc-800/80 rounded-xl p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs font-bold text-teal-400">
                        {member.username.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-white">{member.username}</div>
                        <div className="text-[10px] text-zinc-500">
                          Активных: {activeLoad}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold text-emerald-400">
                        {member.doneInRange} закрыто
                      </div>
                      {datePreset !== 'all' && (
                        <div className="text-[10px] text-zinc-500">
                          всего: {member.doneTotal}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Active workload bar */}
                  <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden flex">
                    {inProgPct > 0 && (
                      <div
                        className="h-full bg-teal-400"
                        style={{ width: `${inProgPct}%` }}
                        title={`В работе: ${member.inProgress}`}
                      />
                    )}
                    {reviewPct > 0 && (
                      <div
                        className="h-full bg-amber-400"
                        style={{ width: `${reviewPct}%` }}
                        title={`На проверке: ${member.review}`}
                      />
                    )}
                    {todoPct > 0 && (
                      <div
                        className="h-full bg-zinc-500"
                        style={{ width: `${todoPct}%` }}
                        title={`К выполнению: ${member.todo}`}
                      />
                    )}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-0.5">
                    <span>К вып.: <b className="text-zinc-200">{member.todo}</b></span>
                    <span>В работе: <b className="text-teal-400">{member.inProgress}</b></span>
                    <span>Проверка: <b className="text-amber-400">{member.review}</b></span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-zinc-500">Нет данных о команде</p>
        )}
      </div>

      {/* Archive of Completed Tasks */}
      <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
        {/* Archive Toolbar */}
        <div className="p-4 border-b border-zinc-800 bg-zinc-950/60 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-bold text-white font-manrope">
              Архив завершённых задач
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-mono">
              {filteredDoneTasks.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
              <input
                type="text"
                placeholder="Поиск в архиве..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-7 py-1.5 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-teal-500 w-44"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Assignee Filter */}
            <select
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-300 focus:outline-none focus:border-teal-500 cursor-pointer"
            >
              <option value="all">Все исполнители</option>
              {allAssignees.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>

            {/* Date Presets */}
            <div className="flex items-center p-0.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs">
              {(
                [
                  { id: 'all', label: 'Всё время' },
                  { id: '7d', label: '7 дней' },
                  { id: '30d', label: '30 дней' },
                  { id: 'custom', label: 'Период' },
                ] as { id: DatePreset; label: string }[]
              ).map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => setDatePreset(preset.id)}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                    datePreset === preset.id
                      ? 'bg-zinc-800 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {datePreset === 'custom' && (
              <div className="flex items-center gap-1.5 text-xs">
                <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="px-2.5 py-1 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-200 focus:outline-none focus:border-teal-500 [color-scheme:dark]"
                />
                <span className="text-zinc-500">—</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="px-2.5 py-1 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-200 focus:outline-none focus:border-teal-500 [color-scheme:dark]"
                />
              </div>
            )}
          </div>
        </div>

        {/* Mobile Archive Cards (< md) */}
        <div className="md:hidden divide-y divide-zinc-800/60">
          {filteredDoneTasks.length > 0 ? (
            filteredDoneTasks.map((task) => {
              const prio = priorityBadges[task.priority] || priorityBadges.medium;
              const completedIso = task.completed_at || task.updated_at;
              const assignees = parseAssignees(task.assignee_name);

              return (
                <div
                  key={task.id}
                  onClick={() => setSelectedTaskId(task.id)}
                  className="p-3.5 space-y-2 active:bg-zinc-850/60 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-semibold text-teal-400">
                        {task.id}
                      </span>
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-medium border ${prio.class}`}
                      >
                        {prio.label}
                      </span>
                    </div>
                    <span className="text-[11px] text-zinc-400 font-mono">
                      {formatShortDate(completedIso)}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-zinc-100 font-manrope leading-snug">
                    {task.title}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                    <span className="truncate">
                      {assignees.length > 0 ? assignees.join(', ') : 'Не назначен'}
                    </span>
                    {task.release_url && (
                      <a
                        href={task.release_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 text-teal-400 font-mono shrink-0"
                      >
                        <LinkIcon className="w-3 h-3" />
                        <span>Релиз</span>
                      </a>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-10 text-center text-xs text-zinc-500">
              Завершённых задач за выбранный период нет
            </div>
          )}
        </div>

        {/* Desktop Table (md+) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-950/70 text-zinc-400 font-medium">
                <th className="py-3 px-4 w-24">ID</th>
                <th className="py-3 px-3 w-28">Приоритет</th>
                <th className="py-3 px-3">Задача</th>
                <th className="py-3 px-3 w-36">Исполнитель</th>
                <th className="py-3 px-3 w-32">Релиз / PR</th>
                <th className="py-3 px-4 w-36 text-right">Завершена</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {filteredDoneTasks.length > 0 ? (
                filteredDoneTasks.map((task) => {
                  const prio = priorityBadges[task.priority] || priorityBadges.medium;
                  const completedIso = task.completed_at || task.updated_at;

                  return (
                    <tr
                      key={task.id}
                      onClick={() => setSelectedTaskId(task.id)}
                      className="hover:bg-zinc-850/60 cursor-pointer transition-colors group"
                    >
                      <td className="py-3 px-4 font-mono font-semibold text-zinc-400 group-hover:text-teal-400">
                        {task.id}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-medium border ${prio.class}`}
                        >
                          {prio.label}
                        </span>
                      </td>
                      <td className="py-3 px-3 max-w-md">
                        <div className="font-semibold text-zinc-200 group-hover:text-white truncate font-manrope">
                          {task.title}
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
                      <td className="py-3 px-3">
                        {(() => {
                          const assignees = parseAssignees(task.assignee_name);
                          return (
                            <div
                              className="flex items-center gap-1.5 text-zinc-300"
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
                              </div>
                              <span className="truncate">
                                {assignees.length > 0 ? assignees.join(', ') : 'Не назначен'}
                              </span>
                            </div>
                          );
                        })()}
                      </td>
                      <td className="py-3 px-3">
                        {task.release_url ? (
                          <a
                            href={task.release_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-teal-400 hover:text-teal-300 text-xs font-mono underline underline-offset-2"
                            title={task.release_url}
                          >
                            <LinkIcon className="w-3 h-3 shrink-0" />
                            <span>Ссылка</span>
                            <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                          </a>
                        ) : (
                          <span className="text-zinc-600 font-mono">—</span>
                        )}
                      </td>
                      <td
                        className="py-3 px-4 text-right text-zinc-400 font-mono text-[11px]"
                        title={formatFullDateTime(completedIso)}
                      >
                        {formatShortDate(completedIso)}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-zinc-500">
                    Завершённых задач за выбранный период нет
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
