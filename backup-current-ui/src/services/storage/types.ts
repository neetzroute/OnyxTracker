import { Task, TaskActivity } from '../../types';

export interface StorageAdapter {
  readonly mode: 'local' | 'supabase';
  
  /** Initialize connection / load local state */
  init(): Promise<void>;
  
  /** Fetch all tasks */
  getTasks(): Promise<Task[]>;
  
  /** Create a new task */
  createTask(
    newTask: Omit<Task, 'id' | 'numeric_id' | 'created_at' | 'updated_at' | 'completed_at' | 'activity'> & {
      activity?: TaskActivity[];
    }
  ): Promise<Task>;
  
  /** Update existing task fields */
  updateTask(id: string, updates: Partial<Task>): Promise<Task>;
  
  /** Delete a task (admin action) */
  deleteTask(id: string): Promise<void>;
  
  /** Add a comment or system log to a task */
  addActivity(
    taskId: string,
    activity: Omit<TaskActivity, 'id' | 'created_at'>
  ): Promise<TaskActivity>;
  
  /** Subscribe to live changes across tabs or realtime Supabase */
  subscribe(callback: (tasks: Task[]) => void): () => void;
  
  /** Reset local data back to initial demo seeds */
  resetToDefaults(): Promise<Task[]>;
  
  /** Bulk import tasks from JSON backup */
  importTasks(tasks: Task[]): Promise<Task[]>;
}
