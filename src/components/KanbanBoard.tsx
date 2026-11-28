import React from 'react';
import { Circle, PlayCircle, Eye, CheckCircle2, Plus } from 'lucide-react';
import { Task, TaskStatus } from '../types';
import { useTasks } from '../context/TaskContext';
import { TaskCard } from './TaskCard';

interface ColumnConfig {
  id: TaskStatus;
  title: string;
  icon: React.ReactNode;
  headerBorder: string;
  pillBg: string;
}

const COLUMNS: ColumnConfig[] = [
  {
    id: 'todo',
    title: 'К выполнению (Todo)',
    icon: <Circle className="w-3.5 h-3.5 text-onyx-400" />,
    headerBorder: 'border-t-onyx-600',
    pillBg: 'bg-onyx-800 text-onyx-300',
  },
  {
    id: 'in_progress',
    title: 'В работе (In Progress)',
    icon: <PlayCircle className="w-3.5 h-3.5 text-blue-400" />,
    headerBorder: 'border-t-blue-500',
    pillBg: 'bg-blue-950/60 border border-blue-800/60 text-blue-300',
  },
  {
    id: 'review',
    title: 'На проверке (Review / Ready)',
    icon: <Eye className="w-3.5 h-3.5 text-amber-400" />,
    headerBorder: 'border-t-amber-500',
    pillBg: 'bg-amber-950/60 border border-amber-800/60 text-amber-300',
  },
  {
    id: 'done',
    title: 'Завершено (Done)',
    icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />,
    headerBorder: 'border-t-emerald-500',
    pillBg: 'bg-emerald-950/60 border border-emerald-800/60 text-emerald-300',
  },
];

export const KanbanBoard: React.FC = () => {
  const { filteredTasks, setIsCreateModalOpen } = useTasks();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
        {COLUMNS.map((col) => {
          const colTasks = filteredTasks.filter((t) => t.status === col.id);

          return (
            <div
              key={col.id}
              className={`flex flex-col bg-onyx-950/40 border border-onyx-800/80 rounded-xl p-3 border-t-2 ${col.headerBorder} min-h-[500px]`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between pb-3 border-b border-onyx-800/60 mb-3">
                <div className="flex items-center gap-2">
                  {col.icon}
                  <h2 className="text-xs font-semibold text-onyx-200 tracking-tight">
                    {col.title}
                  </h2>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-medium ${col.pillBg}`}>
                    {colTasks.length}
                  </span>
                  {col.id === 'todo' && (
                    <button
                      onClick={() => setIsCreateModalOpen(true)}
                      className="p-1 rounded hover:bg-onyx-800 text-onyx-400 hover:text-white transition-colors"
                      title="Создать задачу в Todo"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Column Tasks List */}
              <div className="flex flex-col gap-3 flex-1 overflow-y-auto">
                {colTasks.length > 0 ? (
                  colTasks.map((task) => <TaskCard key={task.id} task={task} />)
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-6 text-center border border-dashed border-onyx-800/60 rounded-xl">
                    <p className="text-xs text-onyx-500 font-mono">Нет задач</p>
                    {col.id === 'todo' && (
                      <button
                        onClick={() => setIsCreateModalOpen(true)}
                        className="mt-2 text-xs text-indigo-400 hover:text-indigo-300 underline"
                      >
                        Создать первую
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
