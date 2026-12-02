import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { Task, TaskPriority, TaskStatus, FilterState, ViewMode, ConnectionConfig } from '../types';
import { StorageAdapter } from '../services/storage/types';
import { storageManager } from '../services/storage/storageManager';
import { useAuth } from './AuthContext';
import { formatTimeOnly } from '../utils/date';
import { hasAssignee, addAssigneeName, parseAssignees } from '../utils/assignees';
import {
  initNativeAndroidShell,
  syncAndroidBackgroundWorker,
  showNativeNotification,
  triggerHaptic,
  isNativeApp,
} from '../services/nativeNotifications';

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
    due_date?: string | null;
  }) => Promise<void>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  claimTask: (taskId: string) => Promise<void>;
  submitReview: (taskId: string, releaseUrl?: string, comment?: string) => Promise<void>;
  approveDone: (taskId: string) => Promise<void>;
  reopenTask: (taskId: string) => Promise<void>;
  addComment: (taskId: string, content: string) => Promise<void>;
  changeTaskStatus: (taskId: string, newStatus: TaskStatus) => Promise<void>;

  // Unread comment tracking
  getUnreadCommentCount: (task: Task) => number;
  markTaskAsRead: (taskId: string) => void;
  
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
  const [selectedTaskId, setSelectedTaskIdState] = useState<string | null>(null);
  const [completeModalTaskId, setCompleteModalTaskId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Per-user unread comments state stored in localStorage
  const readStorageKey = currentUser
    ? `onyx_task_reads_v1_${currentUser.nickname.trim().toLowerCase()}`
    : null;

  const [readState, setReadState] = useState<{
    initializedAt: string;
    readMap: Record<string, string>;
  }>(() => ({
    initializedAt: new Date().toISOString(),
    readMap: {},
  }));

  useEffect(() => {
    if (!readStorageKey) return;
    try {
      const saved = localStorage.getItem(readStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.initializedAt === 'string' && parsed.readMap) {
          setReadState(parsed);
          return;
        }
      }
    } catch {}
    const fresh = {
      initializedAt: new Date().toISOString(),
      readMap: {},
    };
    setReadState(fresh);
    try {
      localStorage.setItem(readStorageKey, JSON.stringify(fresh));
    } catch {}
  }, [readStorageKey]);

  const markTaskAsRead = useCallback(
    (taskId: string) => {
      if (!readStorageKey) return;
      const now = new Date().toISOString();
      setReadState((prev) => {
        const next = {
          ...prev,
          readMap: {
            ...prev.readMap,
            [taskId]: now,
          },
        };
        try {
          localStorage.setItem(readStorageKey, JSON.stringify(next));
        } catch {}
        return next;
      });
    },
    [readStorageKey]
  );

  const getUnreadCommentCount = useCallback(
    (task: Task): number => {
      if (!currentUser || !task.activity || task.activity.length === 0) return 0;
      if (selectedTaskId === task.id) return 0;

      const lastReadIso = readState.readMap[task.id] || readState.initializedAt;
      const lastReadTs = new Date(lastReadIso).getTime();
      const myName = currentUser.nickname.trim().toLowerCase();

      return task.activity.filter((item) => {
        if (item.type !== 'comment') return false;
        if ((item.author_name || '').trim().toLowerCase() === myName) return false;
        const createdTs = new Date(item.created_at).getTime();
        return !isNaN(createdTs) && createdTs > lastReadTs;
      }).length;
    },
    [currentUser, readState, selectedTaskId]
  );

  // Sync ?task=TASK-X query param with selectedTaskId
  const setSelectedTaskId = useCallback(
    (id: string | null) => {
      setSelectedTaskIdState(id);
      if (id) {
        markTaskAsRead(id);
      }
      try {
        const url = new URL(window.location.href);
        if (id) {
          url.searchParams.set('task', id);
        } else {
          url.searchParams.delete('task');
        }
        window.history.replaceState({}, '', url.toString());
      } catch {}
    },
    [markTaskAsRead]
  );

  // Open task from URL deep link (?task=TASK-8 or ?task=8) once tasks are loaded
  const deepLinkAppliedRef = React.useRef(false);
  useEffect(() => {
    if (loading || tasks.length === 0) return;

    const openFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const taskParam = params.get('task')?.trim();
      if (!taskParam) return;

      const normalized = taskParam.toLowerCase();
      const matched = tasks.find(
        (t) =>
          t.id.toLowerCase() === normalized ||
          `task-${t.numeric_id}` === normalized ||
          String(t.numeric_id) === normalized
      );
      if (matched) {
        setSelectedTaskIdState(matched.id);
        markTaskAsRead(matched.id);
      }
    };

    if (!deepLinkAppliedRef.current) {
      deepLinkAppliedRef.current = true;
      openFromUrl();
    }

    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const taskParam = params.get('task')?.trim();
      if (!taskParam) {
        setSelectedTaskIdState(null);
      } else {
        openFromUrl();
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [loading, tasks, markTaskAsRead]);

  // Keep currently open task marked as read when new comments arrive live
  const selectedTaskActivityLen = useMemo(() => {
    if (!selectedTaskId) return 0;
    const t = tasks.find((item) => item.id === selectedTaskId);
    return t?.activity?.length || 0;
  }, [tasks, selectedTaskId]);

  useEffect(() => {
    if (selectedTaskId && selectedTaskActivityLen > 0) {
      markTaskAsRead(selectedTaskId);
    }
  }, [selectedTaskId, selectedTaskActivityLen, markTaskAsRead]);

  // Native Android: initialize StatusBar, notification channels, tap-to-open task, and deep links
  useEffect(() => {
    if (!isNativeApp()) return;
    let cleanup: (() => void) | undefined;
    initNativeAndroidShell((taskId) => {
      setSelectedTaskId(taskId);
    }).then((dispose) => {
      cleanup = dispose;
    });
    return () => {
      if (cleanup) cleanup();
    };
  }, [setSelectedTaskId]);

  // Native Android: sync logged-in user & Supabase credentials to background WorkManager worker
  useEffect(() => {
    if (!isNativeApp()) return;
    syncAndroidBackgroundWorker(currentUser?.nickname || null);
  }, [currentUser?.nickname, adapter]);

  // Native Android: real-time instant notifications when tasks/comments update while app is alive
  const nativeSnapshotRef = React.useRef<
    Map<string, { assigneesLower: Set<string>; activityIds: Set<string> }> | null
  >(null);

  useEffect(() => {
    if (!isNativeApp() || loading || !currentUser) return;

    const myNameLower = currentUser.nickname.trim().toLowerCase();

    // Seed baseline on first load without firing alerts for historical items
    if (nativeSnapshotRef.current === null) {
      const seed = new Map<string, { assigneesLower: Set<string>; activityIds: Set<string> }>();
      for (const t of tasks) {
        seed.set(t.id, {
          assigneesLower: new Set(parseAssignees(t.assignee_name).map((a) => a.toLowerCase())),
          activityIds: new Set((t.activity || []).map((a) => a.id)),
        });
      }
      nativeSnapshotRef.current = seed;
      return;
    }

    const prevMap = nativeSnapshotRef.current;
    const nextMap = new Map<string, { assigneesLower: Set<string>; activityIds: Set<string> }>();
    const mentionRegex = /(?:^|[\s(,.:;])@([a-zA-Z0-9_.-]{2,32})/g;

    for (const task of tasks) {
      const currAssignees = new Set(parseAssignees(task.assignee_name).map((a) => a.toLowerCase()));
      const currActivityIds = new Set((task.activity || []).map((a) => a.id));
      nextMap.set(task.id, { assigneesLower: currAssignees, activityIds: currActivityIds });

      const prev = prevMap.get(task.id);
      const isAssignedToMe = currAssignees.has(myNameLower);
      const isCreatedByMe = (task.creator_name || '').trim().toLowerCase() === myNameLower;

      if (!prev) {
        if (isAssignedToMe && !isCreatedByMe) {
          showNativeNotification({
            title: `Новая задача ${task.id}`,
            body: task.title,
            taskId: task.id,
            channel: 'tasks',
            eventKey: `new_task:${task.id}:${myNameLower}`,
          });
        }
        continue;
      }

      // Newly assigned to current user
      if (isAssignedToMe && !prev.assigneesLower.has(myNameLower)) {
        showNativeNotification({
          title: `Вас назначили на ${task.id}`,
          body: task.title,
          taskId: task.id,
          channel: 'tasks',
          eventKey: `assign:${task.id}:${myNameLower}`,
        });
      }

      // Newly added comments
      for (const act of task.activity || []) {
        if (act.type !== 'comment' || prev.activityIds.has(act.id)) continue;
        const authorLower = (act.author_name || '').trim().toLowerCase();
        if (authorLower === myNameLower) continue;

        // Don't interrupt with a push banner if user is already viewing this exact task
        if (selectedTaskId === task.id) continue;

        const contentNoLinks = (act.content || '').replace(/!?\[[^\]]*\]\([^)]+\)/g, ' ');
        let mentionedMe = false;
        mentionRegex.lastIndex = 0;
        let m: RegExpExecArray | null;
        while ((m = mentionRegex.exec(contentNoLinks)) !== null) {
          if (m[1]?.toLowerCase() === myNameLower) {
            mentionedMe = true;
            break;
          }
        }

        if (mentionedMe) {
          showNativeNotification({
            title: `Вас упомянули в ${task.id}`,
            body: `${act.author_name}: ${act.content}`,
            taskId: task.id,
            channel: 'chat',
            eventKey: `comment:${act.id}`,
          });
        } else if (isAssignedToMe || isCreatedByMe) {
          showNativeNotification({
            title: `Новое сообщение в ${task.id}`,
            body: `${act.author_name}: ${act.content}`,
            taskId: task.id,
            channel: 'chat',
            eventKey: `comment:${act.id}`,
          });
        }
      }
    }

    nativeSnapshotRef.current = nextMap;
  }, [tasks, loading, currentUser, selectedTaskId]);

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
          if (parseAssignees(task.assignee_name).length > 0) return false;
        } else if (!hasAssignee(task.assignee_name, filter.assignee)) {
          return false;
        }
      }

      // Only mine
      if (filter.onlyMine && currentUser) {
        if (!hasAssignee(task.assignee_name, currentUser.nickname)) {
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
      due_date?: string | null;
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
        due_date: data.due_date || null,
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
        assignee_name: addAssigneeName(task.assignee_name, currentUser.nickname),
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
      triggerHaptic('medium');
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
      triggerHaptic('medium');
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
      triggerHaptic('success');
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
      if (newStatus === 'done') {
        await approveDone(taskId);
        return;
      }

      const updateFields: Partial<Task> = {
        status: newStatus,
        completed_at: null,
      };
      if (newStatus === 'in_progress' && !task.assignee_name) {
        updateFields.assignee_name = currentUser.nickname;
        updateFields.assignee_role = currentUser.role;
      }

      await adapter.updateTask(taskId, updateFields);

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
        getUnreadCommentCount,
        markTaskAsRead,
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
