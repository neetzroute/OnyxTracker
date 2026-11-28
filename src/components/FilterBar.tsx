import React, { useMemo } from 'react';
import { Search, X, Filter, UserCheck, Tag, AlertCircle } from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import { useAuth } from '../context/AuthContext';
import { TaskPriority, TaskStatus } from '../types';

export const FilterBar: React.FC = () => {
  const { filter, setFilter, tasks } = useTasks();
  const { currentUser } = useAuth();

  // Extract all distinct tags and assignees from tasks
  const { allTags, allAssignees } = useMemo(() => {
    const tagsSet = new Set<string>();
    const assigneesSet = new Set<string>();

    tasks.forEach((t) => {
      t.tags.forEach((tag) => tagsSet.add(tag));
      if (t.assignee_name) {
        assigneesSet.add(t.assignee_name);
      }
    });

    return {
      allTags: Array.from(tagsSet).sort(),
      allAssignees: Array.from(assigneesSet).sort(),
    };
  }, [tasks]);

  const hasActiveFilters =
    filter.search !== '' ||
    filter.status !== 'all' ||
    filter.priority !== 'all' ||
    filter.tag !== 'all' ||
    filter.assignee !== 'all' ||
    filter.onlyMine;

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
    <div className="bg-onyx-950/60 border-b border-onyx-800/60 py-3 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        
        {/* Search input with hotkey hint */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-onyx-500" />
          <input
            id="search-input"
            type="text"
            placeholder="Поиск по названию, коду или тегам... (/)"
            value={filter.search}
            onChange={(e) => setFilter((prev) => ({ ...prev, search: e.target.value }))}
            className="w-full pl-9 pr-9 py-1.5 bg-onyx-900 border border-onyx-800 rounded-lg text-xs text-onyx-200 placeholder-onyx-500 focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/30 transition-colors"
          />
          {filter.search ? (
            <button
              onClick={() => setFilter((prev) => ({ ...prev, search: '' }))}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-onyx-500 hover:text-onyx-300"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-onyx-800 border border-onyx-700/60 text-[10px] font-mono text-onyx-400">
              /
            </kbd>
          )}
        </div>

        {/* Filters bar */}
        <div className="flex flex-wrap items-center gap-2">
          
          {/* Quick "Only Mine" toggle */}
          {currentUser && (
            <button
              onClick={() => setFilter((prev) => ({ ...prev, onlyMine: !prev.onlyMine }))}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                filter.onlyMine
                  ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-300'
                  : 'bg-onyx-900 border-onyx-800 text-onyx-400 hover:text-onyx-200 hover:border-onyx-700'
              }`}
            >
              <UserCheck className="w-3 h-3" />
              <span>Мои задачи</span>
            </button>
          )}

          {/* Priority filter */}
          <select
            value={filter.priority}
            onChange={(e) =>
              setFilter((prev) => ({ ...prev, priority: e.target.value as TaskPriority | 'all' }))
            }
            className="px-2.5 py-1 bg-onyx-900 border border-onyx-800 rounded-md text-xs text-onyx-300 focus:outline-none focus:border-indigo-500/80 cursor-pointer"
          >
            <option value="all">Все приоритеты</option>
            <option value="urgent">Срочный (Urgent)</option>
            <option value="high">Высокий (High)</option>
            <option value="medium">Средний (Medium)</option>
            <option value="low">Низкий (Low)</option>
          </select>

          {/* Tag filter */}
          {allTags.length > 0 && (
            <select
              value={filter.tag}
              onChange={(e) => setFilter((prev) => ({ ...prev, tag: e.target.value }))}
              className="px-2.5 py-1 bg-onyx-900 border border-onyx-800 rounded-md text-xs text-onyx-300 focus:outline-none focus:border-indigo-500/80 cursor-pointer"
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
              className="px-2.5 py-1 bg-onyx-900 border border-onyx-800 rounded-md text-xs text-onyx-300 focus:outline-none focus:border-indigo-500/80 cursor-pointer"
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

          {/* Clear button if active */}
          {hasActiveFilters && (
            <button
              onClick={handleClearFilters}
              className="flex items-center gap-1 px-2 py-1 rounded-md bg-rose-950/30 border border-rose-800/40 text-rose-300 hover:bg-rose-900/40 text-xs transition-colors"
              title="Сбросить все фильтры"
            >
              <X className="w-3 h-3" />
              <span>Сброс</span>
            </button>
          )}

        </div>

      </div>
    </div>
  );
};
