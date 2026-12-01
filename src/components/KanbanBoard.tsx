import React, { useState } from 'react';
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
  const { filteredTasks, setIsCreateModalOpen, changeTaskStatus } = useTasks();
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);

  const handleDragOver = (e: React.DragEvent, colId: TaskStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverCol !== colId) {
      setDragOverCol(colId);
    }
  };

  const handleDragLeave = (e: React.DragEvent, colId: TaskStatus) => {
    const related = e.relatedTarget as Node | null;
    if (!e.currentTarget.contains(related)) {
      if (dragOverCol === colId) {
        setDragOverCol(null);
      }
    }
  };

  const handleDrop = async (e: React.DragEvent, colId: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain') || draggingTaskId;
    setDragOverCol(null);
    setDraggingTaskId(null);
    if (taskId) {
      await changeTaskStatus(taskId, colId);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
        {COLUMNS.map((col) => {
          const colTasks = filteredTasks.filter((t) => t.status === col.id);
          const isDropTarget = dragOverCol === col.id;

          return (
            <div
              key={col.id}
              onDragOver={(e) => handleDragOver(e, col.id)}
              onDragLeave={(e) => handleDragLeave(e, col.id)}
              onDrop={(e) => handleDrop(e, col.id)}
              className={`flex flex-col bg-zinc-900/40 border rounded-2xl p-4 border-t-2 ${col.headerBorder} min-h-[550px] shadow-sm transition-all duration-150 ${
                isDropTarget
                  ? 'border-teal-500/70 bg-teal-500/5 ring-2 ring-teal-500/20'
                  : 'border-zinc-800/80'
              }`}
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
                  <>
                    {colTasks.map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        onDragStartTask={(id) => setDraggingTaskId(id)}
                        onDragEndTask={() => {
                          setDraggingTaskId(null);
                          setDragOverCol(null);
                        }}
                      />
                    ))}
                    {isDropTarget && (
                      <div className="py-4 text-center rounded-xl border-2 border-dashed border-teal-500/50 bg-teal-500/10 text-xs font-medium text-teal-300">
                        Переместить в «{col.title}»
                      </div>
                    )}
                  </>
                ) : (
                  <div
                    className={`flex-1 flex flex-col items-center justify-center p-8 text-center border border-dashed rounded-xl transition-colors ${
                      isDropTarget
                        ? 'border-teal-500/60 bg-teal-500/10 text-teal-300'
                        : 'border-zinc-800 text-zinc-500'
                    }`}
                  >
                    <p className="text-xs">
                      {isDropTarget ? `Отпустите для переноса в «${col.title}»` : 'Нет активных задач'}
                    </p>
                    {col.id === 'todo' && !isDropTarget && (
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
