import React from 'react';
import { Circle, PlayCircle, Eye, Plus } from 'lucide-react';
import { TaskStatus } from '../types';
import { useTasks } from '../context/TaskContext';
import { TaskCard } from './TaskCard';

interface ColumnConfig {
  id: TaskStatus;
  title: string;
  icon: React.ReactNode;
  headerBorder: string;
  pillBg: string;
}

// 3 active stages — "Завершено" removed from board as requested
const COLUMNS: ColumnConfig[] = [
  {
    id: 'todo',
    title: 'К выполнению',
    icon: <Circle className="w-3.5 h-3.5 text-zinc-400" />,
    headerBorder: 'border-t-zinc-600',
    pillBg: 'bg-zinc-800 text-zinc-300',
  },
  {
    id: 'in_progress',
    title: 'В работе',
    icon: <PlayCircle className="w-3.5 h-3.5 text-teal-400" />,
    headerBorder: 'border-t-teal-500',
    pillBg: 'bg-teal-500/10 text-teal-400 border border-teal-500/20',
  },
  {
    id: 'review',
    title: 'На проверке / Релиз',
    icon: <Eye className="w-3.5 h-3.5 text-amber-400" />,
    headerBorder: 'border-t-amber-500',
    pillBg: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
  },
];

export const KanbanBoard: React.FC = () => {
  const { filteredTasks, setIsCreateModalOpen } = useTasks();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
        {COLUMNS.map((col) => {
          const colTasks = filteredTasks.filter((t) => t.status === col.id);

          return (
            <div
              key={col.id}
              className={`flex flex-col bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-4 border-t-2 ${col.headerBorder} min-h-[550px] shadow-sm`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between pb-3.5 border-b border-zinc-800/80 mb-4">
                <div className="flex items-center gap-2.5">
                  {col.icon}
                  <h2 className="text-sm font-semibold text-white tracking-tight font-manrope">
                    {col.title}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-medium ${col.pillBg}`}>
                    {colTasks.length}
                  </span>
                  {col.id === 'todo' && (
                    <button
                      onClick={() => setIsCreateModalOpen(true)}
                      className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
                      title="Добавить задачу в этот столбец"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Column Tasks */}
              <div className="flex flex-col gap-3 flex-1 overflow-y-auto">
                {colTasks.length > 0 ? (
                  colTasks.map((task) => <TaskCard key={task.id} task={task} />)
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-8 text-center border border-dashed border-zinc-800 rounded-xl">
                    <p className="text-xs text-zinc-500">Нет активных задач</p>
                    {col.id === 'todo' && (
                      <button
                        onClick={() => setIsCreateModalOpen(true)}
                        className="mt-2 text-xs font-medium text-teal-400 hover:text-teal-300 underline underline-offset-4"
                      >
                        Создать задачу
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
