import { Task, TaskActivity } from '../../types';
import { StorageAdapter } from './types';
import { INITIAL_TASKS } from './initialData';

const STORAGE_KEY = 'onyx_tasks_v1';
const EVENT_NAME = 'onyx_tasks_updated';

export class LocalStorageAdapter implements StorageAdapter {
  readonly mode = 'local' as const;
  private subscribers: Set<(tasks: Task[]) => void> = new Set();

  async init(): Promise<void> {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_TASKS));
    }

    // Listen to changes across tabs
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) {
        this.notifySubscribers();
      }
    });

    // Listen to local in-tab updates
    window.addEventListener(EVENT_NAME, () => {
      this.notifySubscribers();
    });
  }

  private getStoredTasks(): Task[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [...INITIAL_TASKS];
      return JSON.parse(raw) as Task[];
    } catch (e) {
      console.error('Failed to parse tasks from localStorage:', e);
      return [...INITIAL_TASKS];
    }
  }

  private saveStoredTasks(tasks: Task[]): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
    this.notifySubscribers();
  }

  private notifySubscribers(): void {
    const tasks = this.getStoredTasks();
    this.subscribers.forEach((cb) => {
      try {
        cb(tasks);
      } catch (err) {
        console.error('Error notifying subscriber:', err);
      }
    });
  }

  async getTasks(): Promise<Task[]> {
    return this.getStoredTasks();
  }

  async createTask(
    newTask: Omit<Task, 'id' | 'numeric_id' | 'created_at' | 'updated_at' | 'completed_at' | 'activity'> & {
      activity?: TaskActivity[];
    }
  ): Promise<Task> {
    const tasks = this.getStoredTasks();
    const highestNum = tasks.reduce((max, t) => Math.max(max, t.numeric_id || 0), 0);
    const nextNum = highestNum + 1;
    const now = new Date().toISOString();

    const createdTask: Task = {
      ...newTask,
      id: `TASK-${nextNum}`,
      numeric_id: nextNum,
      created_at: now,
      updated_at: now,
      completed_at: null,
      activity: newTask.activity || [
        {
          id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          type: 'system',
          author_name: newTask.creator_name,
          author_role: newTask.creator_role,
          content: 'создал задачу',
          created_at: now,
        },
      ],
    };

    tasks.unshift(createdTask);
    this.saveStoredTasks(tasks);
    return createdTask;
  }

  async updateTask(id: string, updates: Partial<Task>): Promise<Task> {
    const tasks = this.getStoredTasks();
    const index = tasks.findIndex((t) => t.id === id);
    if (index === -1) {
      throw new Error(`Task with id ${id} not found`);
    }

    const updatedTask: Task = {
      ...tasks[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };

    tasks[index] = updatedTask;
    this.saveStoredTasks(tasks);
    return updatedTask;
  }

  async deleteTask(id: string): Promise<void> {
    const tasks = this.getStoredTasks();
    const filtered = tasks.filter((t) => t.id !== id);
    this.saveStoredTasks(filtered);
  }

  async addActivity(
    taskId: string,
    activity: Omit<TaskActivity, 'id' | 'created_at'>
  ): Promise<TaskActivity> {
    const tasks = this.getStoredTasks();
    const index = tasks.findIndex((t) => t.id === taskId);
    if (index === -1) {
      throw new Error(`Task with id ${taskId} not found`);
    }

    const now = new Date().toISOString();
    const newActivity: TaskActivity = {
      ...activity,
      id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      created_at: now,
    };

    const updatedTask = {
      ...tasks[index],
      updated_at: now,
      activity: [...(tasks[index].activity || []), newActivity],
    };

    tasks[index] = updatedTask;
    this.saveStoredTasks(tasks);
    return newActivity;
  }

  subscribe(callback: (tasks: Task[]) => void): () => void {
    this.subscribers.add(callback);
    // Initial call
    callback(this.getStoredTasks());
    return () => {
      this.subscribers.delete(callback);
    };
  }

  async resetToDefaults(): Promise<Task[]> {
    this.saveStoredTasks(INITIAL_TASKS);
    return [...INITIAL_TASKS];
  }

  async importTasks(tasks: Task[]): Promise<Task[]> {
    if (!Array.isArray(tasks)) {
      throw new Error('Invalid JSON format for tasks');
    }
    this.saveStoredTasks(tasks);
    return tasks;
  }
}
