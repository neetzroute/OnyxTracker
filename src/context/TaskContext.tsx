import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { Task, TaskPriority, TaskStatus, FilterState, ViewMode, ConnectionConfig } from '../types';
import { StorageAdapter } from '../services/storage/types';
import { storageManager } from '../services/storage/storageManager';
import { useAuth } from './AuthContext';
import { formatTimeOnly } from '../utils/date';

interface TaskContextType {
  tasks: Task[];
  filteredTasks: Task[];
  loading: boolean;
  error: string | null;
  storageMode: 'local' | 'supabase';
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  filter: FilterState;
  setFilter: React.Dispatch<React.SetStateAction<FilterState>>;
  selectedTask: Task | null;
  setSelectedTaskId: (id: string | null) => void;
  completeModalTaskId: string | null;
  setCompleteModalTaskId: (id: string | null) => void;
  isCreateModalOpen: boolean;
  setIsCreateModalOpen: (open: boolean) => void;
  isSettingsModalOpen: boolean;
  setIsSettingsModalOpen: (open: boolean) => void;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  
  // Task Actions
  createTask: (data: {
    title: string;
    description: string;
    priority: TaskPriority;
    tags: string[];
    assignee_name?: string | null;
  }) => Promise<void>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  claimTask: (taskId: string) => Promise<void>;
  submitReview: (taskId: string, releaseUrl?: string, comment?: string) => Promise<void>;
  approveDone: (taskId: string) => Promise<void>;
  reopenTask: (taskId: string) => Promise<void>;
  addComment: (taskId: string, content: string) => Promise<void>;
  changeTaskStatus: (taskId: string, newStatus: TaskStatus) => Promise<void>;
  
  // Management
  resetDefaults: () => Promise<void>;
  exportBackup: () => void;
  importBackup: (jsonData: string) => Promise<void>;
  updateConnectionConfig: (config: ConnectionConfig) => Promise<void>;
}

const TaskContext = createContext<TaskContextType | undefined>(undefined);

export const TaskProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, isAdmin } = useAuth();
  const [adapter, setAdapter] = useState<StorageAdapter>(() => storageManager.getAdapter());
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>('board');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [completeModalTaskId, setCompleteModalTaskId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const [filter, setFilter] = useState<FilterState>({
    search: '',
    status: 'all',
    priority: 'all',
    tag: 'all',
    assignee: 'all',
    onlyMine: false,
  });

  // Initialize and subscribe to current storage adapter
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    setLoading(true);
    setError(null);

    const initStorage = async () => {
      try {
        await adapter.init();
        const initialTasks = await adapter.getTasks();
        setTasks(initialTasks);
        unsubscribe = adapter.subscribe((freshTasks) => {
          setTasks(freshTasks);
        });
      } catch (err: any) {
        console.error('Storage initialization error:', err);
        setError(err?.message || 'Failed to initialize storage');
      } finally {
        setLoading(false);
      }
    };

    initStorage();

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [adapter]);

  const selectedTask = useMemo(() => {
    if (!selectedTaskId) return null;
    return tasks.find((t) => t.id === selectedTaskId) || null;
  }, [tasks, selectedTaskId]);

  // Filter tasks based on search & filters
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      // Search in title, description, or id
      if (filter.search.trim()) {
        const query = filter.search.toLowerCase();
        const matchTitle = task.title.toLowerCase().includes(query);
        const matchDesc = task.description.toLowerCase().includes(query);
        const matchId = task.id.toLowerCase().includes(query);
        const matchTags = task.tags.some((t) => t.toLowerCase().includes(query));
        if (!matchTitle && !matchDesc && !matchId && !matchTags) return false;
      }

      // Status
      if (filter.status !== 'all' && task.status !== filter.status) {
        return false;
      }

      // Priority
      if (filter.priority !== 'all' && task.priority !== filter.priority) {
        return false;
      }

      // Tag
      if (filter.tag !== 'all' && !task.tags.includes(filter.tag)) {
        return false;
      }

      // Assignee
      if (filter.assignee !== 'all') {
        if (filter.assignee === 'unassigned') {
          if (task.assignee_name) return false;
        } else if (task.assignee_name !== filter.assignee) {
          return false;
        }
      }

      // Only mine
      if (filter.onlyMine && currentUser) {
        if (task.assignee_name !== currentUser.nickname) {
          return false;
        }
      }

      return true;
    });
  }, [tasks, filter, currentUser]);

  const createTask = useCallback(
    async (data: {
      title: string;
      description: string;
      priority: TaskPriority;
      tags: string[];
      assignee_name?: string | null;
    }) => {
      if (!currentUser) throw new Error('Not authenticated');

      const authorName = currentUser.nickname;
      const authorRole = currentUser.role;

      await adapter.createTask({
        title: data.title,
        description: data.description,
        status: 'todo',
        priority: data.priority,
        tags: data.tags,
        creator_name: authorName,
        creator_role: authorRole,
        assignee_name: data.assignee_name || null,
        assignee_role: data.assignee_name ? 'developer' : null,
        release_url: null,
      });

      const updated = await adapter.getTasks();
      setTasks(updated);
    },
    [adapter, currentUser]
  );

  const updateTask = useCallback(
    async (id: string, updates: Partial<Task>) => {
      await adapter.updateTask(id, updates);
      const updated = await adapter.getTasks();
      setTasks(updated);
    },
    [adapter]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      await adapter.deleteTask(id);
      if (selectedTaskId === id) {
        setSelectedTaskId(null);
      }
      const updated = await adapter.getTasks();
      setTasks(updated);
    },
    [adapter, selectedTaskId]
  );

  const claimTask = useCallback(
    async (taskId: string) => {
      if (!currentUser) return;
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;

      const now = new Date();
      const timeStr = formatTimeOnly(now);

      await adapter.updateTask(taskId, {
        status: 'in_progress',
        assignee_name: currentUser.nickname,
        assignee_role: currentUser.role,
      });

      await adapter.addActivity(taskId, {
        type: 'system',
        author_name: currentUser.nickname,
        author_role: currentUser.role,
        content: `взял задачу в работу • ${timeStr}`,
      });

      const updated = await adapter.getTasks();
      setTasks(updated);
    },
    [adapter, currentUser, tasks]
  );

  const submitReview = useCallback(
    async (taskId: string, releaseUrl?: string, comment?: string) => {
      if (!currentUser) return;
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;

      const now = new Date();
      const timeStr = formatTimeOnly(now);

      await adapter.updateTask(taskId, {
        status: 'review',
        release_url: releaseUrl?.trim() || task.release_url,
        completed_at: now.toISOString(),
      });

      const hasRelease = Boolean(releaseUrl?.trim() || task.release_url);
      const systemMsg = hasRelease
        ? `прикрепил ссылку на релиз и завершил задачу • ${timeStr}`
        : `отправил задачу на проверку • ${timeStr}`;

      await adapter.addActivity(taskId, {
        type: 'system',
        author_name: currentUser.nickname,
        author_role: currentUser.role,
        content: systemMsg,
      });

      if (comment?.trim()) {
        await adapter.addActivity(taskId, {
          type: 'comment',
          author_name: currentUser.nickname,
          author_role: currentUser.role,
          content: comment.trim(),
        });
      }

      const updated = await adapter.getTasks();
      setTasks(updated);
    },
    [adapter, currentUser, tasks]
  );

  const approveDone = useCallback(
    async (taskId: string) => {
      if (!currentUser) return;
      const now = new Date();
      const timeStr = formatTimeOnly(now);

      await adapter.updateTask(taskId, {
        status: 'done',
        completed_at: now.toISOString(),
      });

      await adapter.addActivity(taskId, {
        type: 'system',
        author_name: currentUser.nickname,
        author_role: currentUser.role,
        content: `принял задачу и перевёл в статус Завершено • ${timeStr}`,
      });

      // Celebration effect!
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#6366F1', '#10B981', '#38BDF8', '#F59E0B'],
      });

      const updated = await adapter.getTasks();
      setTasks(updated);
    },
    [adapter, currentUser]
  );

  const reopenTask = useCallback(
    async (taskId: string) => {
      if (!currentUser) return;
      const now = new Date();
      const timeStr = formatTimeOnly(now);

      await adapter.updateTask(taskId, {
        status: 'in_progress',
        completed_at: null,
      });

      await adapter.addActivity(taskId, {
        type: 'system',
        author_name: currentUser.nickname,
        author_role: currentUser.role,
        content: `переоткрыл задачу • ${timeStr}`,
      });

      const updated = await adapter.getTasks();
      setTasks(updated);
    },
    [adapter, currentUser]
  );

  const changeTaskStatus = useCallback(
    async (taskId: string, newStatus: TaskStatus) => {
      if (!currentUser) return;
      const task = tasks.find((t) => t.id === taskId);
      if (!task || task.status === newStatus) return;

      if (newStatus === 'review') {
        setCompleteModalTaskId(taskId);
        return;
      }
      if (newStatus === 'done' && isAdmin) {
        await approveDone(taskId);
        return;
      }

      await adapter.updateTask(taskId, {
        status: newStatus,
        completed_at: newStatus === 'done' ? new Date().toISOString() : task.completed_at,
      });

      const statusLabels: Record<TaskStatus, string> = {
        todo: 'К выполнению',
        in_progress: 'В работе',
        review: 'На проверке',
        done: 'Завершено',
      };

      await adapter.addActivity(taskId, {
        type: 'system',
        author_name: currentUser.nickname,
        author_role: currentUser.role,
        content: `изменил статус на «${statusLabels[newStatus]}»`,
      });

      const updated = await adapter.getTasks();
      setTasks(updated);
    },
    [adapter, currentUser, tasks, isAdmin, approveDone]
  );

  const addComment = useCallback(
    async (taskId: string, content: string) => {
      if (!currentUser || !content.trim()) return;

      await adapter.addActivity(taskId, {
        type: 'comment',
        author_name: currentUser.nickname,
        author_role: currentUser.role,
        content: content.trim(),
      });

      const updated = await adapter.getTasks();
      setTasks(updated);
    },
    [adapter, currentUser]
  );

  const resetDefaults = useCallback(async () => {
    const resetted = await adapter.resetToDefaults();
    setTasks(resetted);
  }, [adapter]);

  const exportBackup = useCallback(() => {
    const jsonStr = JSON.stringify(tasks, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `onyx-tasks-backup-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [tasks]);

  const importBackup = useCallback(
    async (jsonData: string) => {
      try {
        const parsed = JSON.parse(jsonData);
        const imported = await adapter.importTasks(parsed);
        setTasks(imported);
      } catch (e: any) {
        throw new Error(`Ошибка импорта JSON: ${e?.message || 'Неверный формат'}`);
      }
    },
    [adapter]
  );

  const updateConnectionConfig = useCallback(
    async (config: ConnectionConfig) => {
      const newAdapter = await storageManager.switchAdapter(config);
      setAdapter(newAdapter);
    },
    []
  );

  return (
    <TaskContext.Provider
      value={{
        tasks,
        filteredTasks,
        loading,
        error,
        storageMode: adapter.mode,
        viewMode,
        setViewMode,
        filter,
        setFilter,
        selectedTask,
        setSelectedTaskId,
        completeModalTaskId,
        setCompleteModalTaskId,
        isCreateModalOpen,
        setIsCreateModalOpen,
        isSettingsModalOpen,
        setIsSettingsModalOpen,
        isAuthModalOpen,
        setIsAuthModalOpen,
        createTask,
        updateTask,
        deleteTask,
        claimTask,
        submitReview,
        approveDone,
        reopenTask,
        addComment,
        changeTaskStatus,
        resetDefaults,
        exportBackup,
        importBackup,
        updateConnectionConfig,
      }}
    >
      {children}
    </TaskContext.Provider>
  );
};

export const useTasks = () => {
  const context = useContext(TaskContext);
  if (!context) {
    throw new Error('useTasks must be used within a TaskProvider');
  }
  return context;
};
