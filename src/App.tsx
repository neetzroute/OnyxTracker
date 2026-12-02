import React, { useEffect, useState } from 'react';
import { useTasks } from './context/TaskContext';
import { useAuth } from './context/AuthContext';
import { Header } from './components/Header';
import { FilterBar } from './components/FilterBar';
import { KanbanBoard } from './components/KanbanBoard';
import { ListView } from './components/ListView';
import { AnalyticsView } from './components/AnalyticsView';
import { TaskDetailModal } from './components/TaskDetailModal';
import { CreateTaskModal } from './components/CreateTaskModal';
import { CompleteTaskModal } from './components/CompleteTaskModal';
import { SettingsModal } from './components/SettingsModal';
import { AuthModal } from './components/AuthModal';
import { Loader2 } from 'lucide-react';
import { App as CapApp } from '@capacitor/app';
import { isNativeApp } from './services/nativeNotifications';
import easterEggImg from '../111.webp';

export const App: React.FC = () => {
  const { currentUser } = useAuth();
  const [showEasterEgg, setShowEasterEgg] = useState(false);
  const {
    viewMode,
    setViewMode,
    loading,
    selectedTask,
    completeModalTaskId,
    isCreateModalOpen,
    isSettingsModalOpen,
    isAuthModalOpen,
    setIsCreateModalOpen,
    setSelectedTaskId,
    setCompleteModalTaskId,
    setIsSettingsModalOpen,
    setIsAuthModalOpen,
  } = useTasks();

  // Native Android hardware/gesture Back button handling
  useEffect(() => {
    if (!isNativeApp()) return;
    let listenerHandle: { remove: () => Promise<void> } | null = null;

    CapApp.addListener('backButton', () => {
      if (showEasterEgg) {
        setShowEasterEgg(false);
        return;
      }
      if (completeModalTaskId) {
        setCompleteModalTaskId(null);
        return;
      }
      if (isCreateModalOpen) {
        setIsCreateModalOpen(false);
        return;
      }
      if (isSettingsModalOpen) {
        setIsSettingsModalOpen(false);
        return;
      }
      if (isAuthModalOpen && currentUser) {
        setIsAuthModalOpen(false);
        return;
      }
      if (selectedTask) {
        setSelectedTaskId(null);
        return;
      }
      if (viewMode !== 'board') {
        setViewMode('board');
        return;
      }
      CapApp.minimizeApp();
    }).then((handle) => {
      listenerHandle = handle;
    });

    return () => {
      if (listenerHandle) listenerHandle.remove();
    };
  }, [
    showEasterEgg,
    completeModalTaskId,
    isCreateModalOpen,
    isSettingsModalOpen,
    isAuthModalOpen,
    selectedTask,
    viewMode,
    currentUser,
    setCompleteModalTaskId,
    setIsCreateModalOpen,
    setIsSettingsModalOpen,
    setIsAuthModalOpen,
    setSelectedTaskId,
    setViewMode,
  ]);

  // Global hotkeys (active only when logged in)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowEasterEgg(false);
      }

      if (!currentUser) return;

      const target = e.target as HTMLElement;
      const isInput =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable;

      if (e.key === 'Escape') {
        setShowEasterEgg(false);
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

      if (e.key === 'a' || e.key === 'A' || e.key === 'ф' || e.key === 'Ф') {
        setViewMode('analytics');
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
      <Header />
      {viewMode !== 'analytics' && <FilterBar />}

      <main className="flex-1 pb-16">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <Loader2 className="w-6 h-6 text-teal-400 animate-spin" />
            <p className="text-xs text-zinc-500">Загрузка задач...</p>
          </div>
        ) : viewMode === 'board' ? (
          <KanbanBoard />
        ) : viewMode === 'list' ? (
          <ListView />
        ) : (
          <AnalyticsView />
        )}
      </main>

      {/* Modals & Dialogs */}
      <CreateTaskModal />
      <TaskDetailModal />
      <CompleteTaskModal />
      <SettingsModal />
      {/* AuthModal will appear mandatorily if !currentUser */}
      <AuthModal />

      {/* Invisible secret button in top-left corner */}
      <button
        type="button"
        aria-hidden="true"
        tabIndex={-1}
        onClick={() => setShowEasterEgg(true)}
        className="fixed top-0 left-0 z-[60] w-6 h-6 opacity-0 bg-transparent border-0 p-0 cursor-default focus:outline-none select-none"
      />

      {/* Easter egg image overlay */}
      {showEasterEgg && (
        <div
          onClick={() => setShowEasterEgg(false)}
          className="fixed inset-0 z-[120] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in cursor-pointer"
        >
          <img
            src={easterEggImg}
            alt=""
            onClick={(e) => e.stopPropagation()}
            className="max-w-[92vw] max-h-[92vh] object-contain rounded-xl shadow-2xl cursor-default"
          />
        </div>
      )}
    </div>
  );
};
