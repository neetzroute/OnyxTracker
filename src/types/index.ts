export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export type UserRole = 'admin' | 'developer';

export interface User {
  nickname: 'NetzRoute' | 'Avrin' | 'Kirik' | string;
  role: UserRole;
  avatarColor?: string;
}

export interface StoredUserCredential {
  username: string;
  password: string | null;
  role: UserRole;
}

export type ActivityType = 'comment' | 'system';

export interface TaskActivity {
  id: string;
  type: ActivityType;
  author_name: string;
  author_role: UserRole | 'system';
  content: string;
  created_at: string;
}

export interface Task {
  id: string; // e.g. 'TASK-1'
  numeric_id: number;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  tags: string[];
  creator_name: string;
  creator_role: UserRole;
  assignee_name: string | null;
  assignee_role: UserRole | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  due_date?: string | null;
  release_url: string | null;
  activity: TaskActivity[];
}

export interface ConnectionConfig {
  mode: 'local' | 'supabase';
  supabaseUrl: string;
  supabaseAnonKey: string;
}

export type ViewMode = 'board' | 'list' | 'analytics';

export interface FilterState {
  search: string;
  status: TaskStatus | 'all';
  priority: TaskPriority | 'all';
  tag: string | 'all';
  assignee: string | 'all';
  onlyMine: boolean;
}
