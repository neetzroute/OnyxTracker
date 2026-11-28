import { ConnectionConfig } from '../../types';
import { StorageAdapter } from './types';
import { LocalStorageAdapter } from './localStorageAdapter';
import { SupabaseAdapter } from './supabaseAdapter';

const CONFIG_KEY = 'onyx_connection_config';

export const DEFAULT_CONFIG: ConnectionConfig = {
  mode: 'local',
  supabaseUrl: (import.meta as any).env?.VITE_SUPABASE_URL || '',
  supabaseAnonKey: (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '',
  adminPin: (import.meta as any).env?.VITE_ADMIN_PIN || '1337',
};

class StorageManager {
  private currentAdapter: StorageAdapter;
  private currentConfig: ConnectionConfig;

  constructor() {
    this.currentConfig = this.loadConfig();
    this.currentAdapter = this.createAdapter(this.currentConfig);
  }

  public loadConfig(): ConnectionConfig {
    try {
      const stored = localStorage.getItem(CONFIG_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          ...DEFAULT_CONFIG,
          ...parsed,
        };
      }
    } catch (e) {
      console.warn('Failed to parse connection config:', e);
    }

    // Auto-detect if .env has Supabase credentials
    if (DEFAULT_CONFIG.supabaseUrl && DEFAULT_CONFIG.supabaseAnonKey) {
      return {
        ...DEFAULT_CONFIG,
        mode: 'supabase',
      };
    }

    return DEFAULT_CONFIG;
  }

  public saveConfig(config: ConnectionConfig): void {
    this.currentConfig = config;
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  }

  private createAdapter(config: ConnectionConfig): StorageAdapter {
    if (config.mode === 'supabase' && config.supabaseUrl && config.supabaseAnonKey) {
      try {
        return new SupabaseAdapter(config.supabaseUrl, config.supabaseAnonKey);
      } catch (err) {
        console.error('Failed to instantiate Supabase adapter, falling back to local:', err);
      }
    }
    return new LocalStorageAdapter();
  }

  public getAdapter(): StorageAdapter {
    return this.currentAdapter;
  }

  public getConfig(): ConnectionConfig {
    return this.currentConfig;
  }

  public async switchAdapter(newConfig: ConnectionConfig): Promise<StorageAdapter> {
    this.saveConfig(newConfig);
    const adapter = this.createAdapter(newConfig);
    await adapter.init();
    this.currentAdapter = adapter;
    return adapter;
  }
}

export const storageManager = new StorageManager();
