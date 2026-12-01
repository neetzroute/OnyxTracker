import React, { useMemo, useState } from 'react';
import { Search, X, UserCheck, Filter } from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import { useAuth } from '../context/AuthContext';
import { TaskPriority, TaskStatus } from '../types';
import { parseAssignees } from '../utils/assignees';

export const FilterBar: React.FC = () => {
  const { filter, setFilter, tasks } = useTasks();
  const { currentUser } = useAuth();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const { allTags, allAssignees } = useMemo(() => {
    const tagsSet = new Set<string>();
    const assigneesSet = new Set<string>();

    tasks.forEach((t) => {
      t.tags.forEach((tag) => tagsSet.add(tag));
      parseAssignees(t.assignee_name).forEach((name) => assigneesSet.add(name));
    });

    return {
      allTags: Array.from(tagsSet).sort(),
      allAssignees: Array.from(assigneesSet).sort(),
    };
  }, [tasks]);

  const activeDropdownCount =
    (filter.status !== 'all' ? 1 : 0) +
    (filter.priority !== 'all' ? 1 : 0) +
    (filter.tag !== 'all' ? 1 : 0) +
    (filter.assignee !== 'all' ? 1 : 0);

  const hasActiveFilters = filter.search !== '' || activeDropdownCount > 0 || filter.onlyMine;

  const handleClearFilters = () => {
    setFilter({
      search: '',
      status: 'all',
      priority: 'all',
      tag: 'all',
      assignee: 'all',
      onlyMine: false,
    });
  };

  return (
    <div className="bg-zinc-950 border-b border-zinc-800/80 py-2.5 sm:py-3 px-3 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 sm:gap-3">
        {/* Search Input + Mobile Quick Buttons */}
        <div className="flex items-center gap-2 flex-1 md:max-w-md">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              id="search-input"
              type="text"
              placeholder="Поиск задач или тегов..."
              value={filter.search}
              onChange={(e) => setFilter((prev) => ({ ...prev, search: e.target.value }))}
              className="w-full pl-9 pr-8 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/20 transition-colors"
            />
            {filter.search ? (
              <button
                onClick={() => setFilter((prev) => ({ ...prev, search: '' }))}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <kbd className="hidden sm:inline-block absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-zinc-800 text-[10px] font-mono text-zinc-400">
                /
              </kbd>
            )}
          </div>

          {/* Mobile "Мои" quick button */}
          {currentUser && (
            <button
              onClick={() => setFilter((prev) => ({ ...prev, onlyMine: !prev.onlyMine }))}
              className={`md:hidden flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-medium border shrink-0 transition-colors ${
                filter.onlyMine
                  ? 'bg-teal-500/15 border-teal-500/40 text-teal-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400'
              }`}
              title="Мои задачи"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Мои</span>
            </button>
          )}

          {/* Mobile Collapsible Filters Toggle */}
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className={`md:hidden flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-medium border shrink-0 transition-colors ${
              mobileFiltersOpen || activeDropdownCount > 0
                ? 'bg-zinc-800 border-teal-500/40 text-white'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400'
            }`}
          >
            <Filter className="w-3.5 h-3.5 text-teal-400" />
            {activeDropdownCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-teal-500/20 text-teal-300 text-[10px] font-bold">
                {activeDropdownCount}
              </span>
            )}
          </button>
        </div>

        {/* Filter Selectors (Collapsible grid on mobile, inline flex on md+) */}
        <div
          className={`${
            mobileFiltersOpen ? 'grid' : 'hidden'
          } md:flex grid-cols-2 sm:grid-cols-4 md:flex-wrap items-center gap-2`}
        >
          {/* Desktop Quick "Only Mine" */}
          {currentUser && (
            <button
              onClick={() => setFilter((prev) => ({ ...prev, onlyMine: !prev.onlyMine }))}
              className={`hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                filter.onlyMine
                  ? 'bg-teal-500/10 border-teal-500/30 text-teal-400'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Мои задачи</span>
            </button>
          )}

          {/* Status Filter */}
          <select
            value={filter.status}
            onChange={(e) =>
              setFilter((prev) => ({ ...prev, status: e.target.value as TaskStatus | 'all' }))
            }
            className="w-full md:w-auto px-2.5 sm:px-3 py-2 md:py-1.5 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-300 focus:outline-none focus:border-teal-500 cursor-pointer"
          >
            <option value="all">Все этапы</option>
            <option value="todo">К выполнению</option>
            <option value="in_progress">В работе</option>
            <option value="review">На проверке</option>
          </select>

          {/* Priority filter */}
          <select
            value={filter.priority}
            onChange={(e) =>
              setFilter((prev) => ({ ...prev, priority: e.target.value as TaskPriority | 'all' }))
            }
            className="w-full md:w-auto px-2.5 sm:px-3 py-2 md:py-1.5 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-300 focus:outline-none focus:border-teal-500 cursor-pointer"
          >
            <option value="all">Все приоритеты</option>
            <option value="urgent">Срочный</option>
            <option value="high">Высокий</option>
            <option value="medium">Средний</option>
            <option value="low">Низкий</option>
          </select>

          {/* Tag filter */}
          {allTags.length > 0 && (
            <select
              value={filter.tag}
              onChange={(e) => setFilter((prev) => ({ ...prev, tag: e.target.value }))}
              className="w-full md:w-auto px-2.5 sm:px-3 py-2 md:py-1.5 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-300 focus:outline-none focus:border-teal-500 cursor-pointer"
            >
              <option value="all">Все теги</option>
              {allTags.map((tag) => (
                <option key={tag} value={tag}>
                  #{tag}
                </option>
              ))}
            </select>
          )}

          {/* Assignee filter */}
          {allAssignees.length > 0 && (
            <select
              value={filter.assignee}
              onChange={(e) => setFilter((prev) => ({ ...prev, assignee: e.target.value }))}
              className="w-full md:w-auto px-2.5 sm:px-3 py-2 md:py-1.5 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-300 focus:outline-none focus:border-teal-500 cursor-pointer"
            >
              <option value="all">Все исполнители</option>
              <option value="unassigned">Не назначены</option>
              {allAssignees.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          )}

          {/* Clear button */}
          {hasActiveFilters && (
            <button
              onClick={handleClearFilters}
              className="col-span-2 sm:col-span-4 md:col-span-1 flex items-center justify-center gap-1 px-2.5 py-2 md:py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs transition-colors"
              title="Сбросить фильтры"
            >
              <X className="w-3.5 h-3.5" />
              <span>Сбросить</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
