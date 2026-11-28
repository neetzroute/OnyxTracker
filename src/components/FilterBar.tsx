import React, { useMemo } from 'react';
import { Search, X, UserCheck } from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import { useAuth } from '../context/AuthContext';
import { TaskPriority, TaskStatus } from '../types';

export const FilterBar: React.FC = () => {
  const { filter, setFilter, tasks } = useTasks();
  const { currentUser } = useAuth();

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
    <div className="bg-zinc-950 border-b border-zinc-800/80 py-3 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            id="search-input"
            type="text"
            placeholder="Поиск по названию или тегам... (/)"
            value={filter.search}
            onChange={(e) => setFilter((prev) => ({ ...prev, search: e.target.value }))}
            className="w-full pl-10 pr-9 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/20 transition-colors"
          />
          {filter.search ? (
            <button
              onClick={() => setFilter((prev) => ({ ...prev, search: '' }))}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-block absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-zinc-800 text-[10px] font-mono text-zinc-400">
              /
            </kbd>
          )}
        </div>

        {/* Filter Selectors */}
        <div className="flex flex-wrap items-center gap-2">
          
          {/* Quick "Only Mine" */}
          {currentUser && (
            <button
              onClick={() => setFilter((prev) => ({ ...prev, onlyMine: !prev.onlyMine }))}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                filter.onlyMine
                  ? 'bg-teal-500/10 border-teal-500/30 text-teal-400'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Мои задачи</span>
            </button>
          )}

          {/* Status Filter (Active stages or All) */}
          <select
            value={filter.status}
            onChange={(e) =>
              setFilter((prev) => ({ ...prev, status: e.target.value as TaskStatus | 'all' }))
            }
            className="px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-300 focus:outline-none focus:border-teal-500 cursor-pointer"
          >
            <option value="all">Все активные этапы</option>
            <option value="todo">К выполнению (Todo)</option>
            <option value="in_progress">В работе (In Progress)</option>
            <option value="review">На проверке (Review)</option>
          </select>

          {/* Priority filter */}
          <select
            value={filter.priority}
            onChange={(e) =>
              setFilter((prev) => ({ ...prev, priority: e.target.value as TaskPriority | 'all' }))
            }
            className="px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-300 focus:outline-none focus:border-teal-500 cursor-pointer"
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
              className="px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-300 focus:outline-none focus:border-teal-500 cursor-pointer"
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
              className="px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-300 focus:outline-none focus:border-teal-500 cursor-pointer"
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
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs transition-colors"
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
