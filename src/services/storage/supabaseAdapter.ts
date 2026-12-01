import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Task, TaskActivity } from '../../types';
import { StorageAdapter } from './types';
import { INITIAL_TASKS } from './initialData';

export class SupabaseAdapter implements StorageAdapter {
  readonly mode = 'supabase' as const;
  private client: SupabaseClient;
  private subscribers: Set<(tasks: Task[]) => void> = new Set();
  private channel: ReturnType<SupabaseClient['channel']> | null = null;

  constructor(url: string, anonKey: string) {
    this.client = createClient(url, anonKey);
  }

  async init(): Promise<void> {
    // Test connection
    const { error } = await this.client.from('tasks').select('id').limit(1);
    if (error) {
      console.warn('Supabase tasks table query issue:', error.message);
    }

    // Set up Realtime subscription
    this.channel = this.client
      .channel('tasks-realtime-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks' },
        async () => {
          const freshTasks = await this.getTasks();
          this.subscribers.forEach((cb) => cb(freshTasks));
        }
      )
      .subscribe();
  }

  async getTasks(): Promise<Task[]> {
    const { data, error } = await this.client
      .from('tasks')
      .select('*')
      .order('numeric_id', { ascending: false });

    if (error) {
      throw new Error(`Supabase error: ${error.message}`);
    }

    return (data || []).map(this.normalizeTask);
  }

  private normalizeTask(row: any): Task {
    return {
      id: row.id,
      numeric_id: Number(row.numeric_id) || 1,
      title: row.title || '',
      description: row.description || '',
      status: row.status || 'todo',
      priority: row.priority || 'medium',
      tags: Array.isArray(row.tags) ? row.tags : [],
      creator_name: row.creator_name || 'Anonymous',
      creator_role: row.creator_role || 'developer',
      assignee_name: row.assignee_name || null,
      assignee_role: row.assignee_role || null,
      created_at: row.created_at || new Date().toISOString(),
      updated_at: row.updated_at || new Date().toISOString(),
      completed_at: row.completed_at || null,
      due_date: row.due_date || null,
      release_url: row.release_url || null,
      activity: Array.isArray(row.activity) ? row.activity : [],
    };
  }

  async createTask(
    newTask: Omit<Task, 'id' | 'numeric_id' | 'created_at' | 'updated_at' | 'completed_at' | 'activity'> & {
      activity?: TaskActivity[];
    }
  ): Promise<Task> {
    // Get highest numeric_id
    const { data: maxRow } = await this.client
      .from('tasks')
      .select('numeric_id')
      .order('numeric_id', { ascending: false })
      .limit(1)
      .single();

    const nextNum = (maxRow?.numeric_id || 0) + 1;
    const now = new Date().toISOString();
    const taskId = `TASK-${nextNum}`;

    const initialActivity: TaskActivity[] = newTask.activity || [
      {
        id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        type: 'system',
        author_name: newTask.creator_name,
        author_role: newTask.creator_role,
        content: 'создал задачу',
        created_at: now,
      },
    ];

    const taskPayload: Record<string, any> = {
      id: taskId,
      numeric_id: nextNum,
      title: newTask.title,
      description: newTask.description,
      status: newTask.status,
      priority: newTask.priority,
      tags: newTask.tags,
      creator_name: newTask.creator_name,
      creator_role: newTask.creator_role,
      assignee_name: newTask.assignee_name,
      assignee_role: newTask.assignee_role,
      created_at: now,
      updated_at: now,
      completed_at: null,
      due_date: newTask.due_date ?? null,
      release_url: newTask.release_url,
      activity: initialActivity,
    };

    let { data, error } = await this.client
      .from('tasks')
      .insert(taskPayload)
      .select()
      .single();

    // Fallback if due_date column hasn't been added to Supabase yet
    if (error && error.message?.includes('due_date')) {
      const { due_date: _ignored, ...payloadWithoutDue } = taskPayload;
      const retry = await this.client
        .from('tasks')
        .insert(payloadWithoutDue)
        .select()
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      throw new Error(`Failed to create task in Supabase: ${error.message}`);
    }

    return this.normalizeTask(data);
  }

  async updateTask(id: string, updates: Partial<Task>): Promise<Task> {
    const now = new Date().toISOString();
    const payload: Record<string, any> = {
      ...updates,
      updated_at: now,
    };

    let { data, error } = await this.client
      .from('tasks')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error && error.message?.includes('due_date')) {
      const { due_date: _ignored, ...payloadWithoutDue } = payload;
      const retry = await this.client
        .from('tasks')
        .update(payloadWithoutDue)
        .eq('id', id)
        .select()
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      throw new Error(`Failed to update task in Supabase: ${error.message}`);
    }

    return this.normalizeTask(data);
  }

  async deleteTask(id: string): Promise<void> {
    const { error } = await this.client.from('tasks').delete().eq('id', id);
    if (error) {
      throw new Error(`Failed to delete task in Supabase: ${error.message}`);
    }
  }

  async addActivity(
    taskId: string,
    activity: Omit<TaskActivity, 'id' | 'created_at'>
  ): Promise<TaskActivity> {
    // Fetch current activity
    const { data: current, error: fetchErr } = await this.client
      .from('tasks')
      .select('activity')
      .eq('id', taskId)
      .single();

    if (fetchErr) {
      throw new Error(`Failed to fetch task: ${fetchErr.message}`);
    }

    const currentActivities: TaskActivity[] = Array.isArray(current.activity) ? current.activity : [];
    const now = new Date().toISOString();
    const newActivity: TaskActivity = {
      ...activity,
      id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      created_at: now,
    };

    const updatedActivities = [...currentActivities, newActivity];

    const { error: updateErr } = await this.client
      .from('tasks')
      .update({
        activity: updatedActivities,
        updated_at: now,
      })
      .eq('id', taskId);

    if (updateErr) {
      throw new Error(`Failed to append activity: ${updateErr.message}`);
    }

    return newActivity;
  }

  subscribe(callback: (tasks: Task[]) => void): () => void {
    this.subscribers.add(callback);
    this.getTasks().then(callback).catch(console.error);
    return () => {
      this.subscribers.delete(callback);
    };
  }

  async resetToDefaults(): Promise<Task[]> {
    // Delete existing and insert INITIAL_TASKS
    await this.client.from('tasks').delete().neq('id', '');
    const { data, error } = await this.client
      .from('tasks')
      .insert(INITIAL_TASKS)
      .select();

    if (error) {
      throw new Error(`Failed to reset Supabase: ${error.message}`);
    }
    return (data || []).map(this.normalizeTask);
  }

  async importTasks(tasks: Task[]): Promise<Task[]> {
    if (!Array.isArray(tasks)) {
      throw new Error('Invalid JSON format for tasks');
    }
    await this.client.from('tasks').delete().neq('id', '');
    const { data, error } = await this.client
      .from('tasks')
      .insert(tasks)
      .select();

    if (error) {
      throw new Error(`Failed to import to Supabase: ${error.message}`);
    }
    return (data || []).map(this.normalizeTask);
  }
}
