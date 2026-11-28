import React, { useEffect } from 'react';
import { useTasks } from './context/TaskContext';
import { Header } from './components/Header';
import { FilterBar } from './components/FilterBar';
import { KanbanBoard } from './components/KanbanBoard';
import { ListView } from './components/ListView';
import { TaskDetailModal } from './components/TaskDetailModal';
import { CreateTaskModal } from './components/CreateTaskModal';
import { CompleteTaskModal } from './components/CompleteTaskModal';
import { SettingsModal } from './components/SettingsModal';
import { AuthModal } from './components/AuthModal';
import { Loader2 } from 'lucide-react';

export const App: React.FC = () => {
  const {
    viewMode,
    setViewMode,
    loading,
    setIsCreateModalOpen,
    setSelectedTaskId,
    setCompleteModalTaskId,
    setIsSettingsModalOpen,
    setIsAuthModalOpen,
  } = useTasks();

  // Global hotkeys (Linear / GitHub Issues style)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger shortcuts if user is typing in an input or textarea
      const target = e.target as HTMLElement;
      const isInput =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable;

      if (e.key === 'Escape') {
        setSelectedTaskId(null);
        setCompleteModalTaskId(null);
        setIsCreateModalOpen(false);
        setIsSettingsModalOpen(false);
        setIsAuthModalOpen(false);
        return;
      }

      if (isInput) return;

      if (e.key === '/' || (e.ctrlKey && e.key === 'k') || (e.metaKey && e.key === 'k')) {
        e.preventDefault();
        const searchInput = document.getElementById('search-input');
        if (searchInput) searchInput.focus();
        return;
      }

      if (e.key === 'c' || e.key === 'C' || e.key === 'с' || e.key === 'С') {
        e.preventDefault();
        setIsCreateModalOpen(true);
        return;
      }

      if (e.key === 'b' || e.key === 'B' || e.key === 'и' || e.key === 'И') {
        setViewMode('board');
        return;
      }

      if (e.key === 'l' || e.key === 'L' || e.key === 'д' || e.key === 'Д') {
        setViewMode('list');
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    setIsCreateModalOpen,
    setSelectedTaskId,
    setCompleteModalTaskId,
    setIsSettingsModalOpen,
    setIsAuthModalOpen,
    setViewMode,
  ]);

  return (
    <div className="min-h-screen bg-onyx-950 text-onyx-200 flex flex-col font-sans">
      <Header />
      <FilterBar />

      <main className="flex-1">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <Loader2 className="w-6 h-6 text-indigo-500 animate-spin" />
            <p className="text-xs text-onyx-500 font-mono">Синхронизация задач...</p>
          </div>
        ) : viewMode === 'board' ? (
          <KanbanBoard />
        ) : (
          <ListView />
        )}
      </main>

      {/* Modals & Dialogs */}
      <CreateTaskModal />
      <TaskDetailModal />
      <CompleteTaskModal />
      <SettingsModal />
      <AuthModal />
    </div>
  );
};
