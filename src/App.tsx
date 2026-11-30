import React, { useState, useEffect } from 'react';
import { useTasks } from './context/TaskContext';
import { useAuth } from './context/AuthContext';
import { Header } from './components/Header';
import { FilterBar } from './components/FilterBar';
import { KanbanBoard } from './components/KanbanBoard';
import { ListView } from './components/ListView';
import { TaskDetailModal } from './components/TaskDetailModal';
import { CreateTaskModal } from './components/CreateTaskModal';
import { CompleteTaskModal } from './components/CompleteTaskModal';
import { SettingsModal } from './components/SettingsModal';
import { AuthModal } from './components/AuthModal';
import { VariantLinear } from './variants/VariantLinear';
import { VariantStudio } from './variants/VariantStudio';
import { VariantConsole } from './variants/VariantConsole';
import { VariantSwitcher, UIConceptId } from './variants/VariantSwitcher';
import { Loader2 } from 'lucide-react';

export const App: React.FC = () => {
  const { currentUser } = useAuth();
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

  const [currentVariant, setCurrentVariant] = useState<UIConceptId>(() => {
    return (localStorage.getItem('onyx_ui_variant') as UIConceptId) || 'current';
  });

  const handleSelectVariant = (v: UIConceptId) => {
    setCurrentVariant(v);
    localStorage.setItem('onyx_ui_variant', v);
  };

  // Global hotkeys (active only when logged in)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!currentUser) return;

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
    currentUser,
    setIsCreateModalOpen,
    setSelectedTaskId,
    setCompleteModalTaskId,
    setIsSettingsModalOpen,
    setIsAuthModalOpen,
    setViewMode,
  ]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans">
      {/* 1. Main View depending on selected UI Concept */}
      {currentVariant === 'linear' ? (
        <VariantLinear />
      ) : currentVariant === 'studio' ? (
        <VariantStudio />
      ) : currentVariant === 'console' ? (
        <VariantConsole />
      ) : (
        /* Original / Current Classic Design */
        <>
          <Header />
          <FilterBar />

          <main className="flex-1 pb-16">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-24 gap-3">
                <Loader2 className="w-6 h-6 text-teal-400 animate-spin" />
                <p className="text-xs text-zinc-500">Загрузка задач...</p>
              </div>
            ) : viewMode === 'board' ? (
              <KanbanBoard />
            ) : (
              <ListView />
            )}
          </main>
        </>
      )}

      {/* 2. Floating Concept Switcher (1-click live preview of all designs) */}
      <VariantSwitcher currentVariant={currentVariant} onSelect={handleSelectVariant} />

      {/* 3. Global Modals & Dialogs (Active across all variants) */}
      <CreateTaskModal />
      <TaskDetailModal />
      <CompleteTaskModal />
      <SettingsModal />
      {/* AuthModal will appear mandatorily if !currentUser */}
      <AuthModal />
    </div>
  );
};
