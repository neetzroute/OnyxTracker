import { Capacitor, registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { storageManager } from './storage/storageManager';

export interface OnyxBackgroundSyncPlugin {
  configure(options: {
    username: string;
    supabaseUrl: string;
    supabaseAnonKey: string;
    enabled: boolean;
  }): Promise<{ scheduled: boolean }>;
  clear(): Promise<void>;
  showNotification(options: {
    title: string;
    body: string;
    taskId?: string;
    channel?: 'tasks' | 'chat';
    eventKey?: string;
  }): Promise<{ shown: boolean }>;
  hasPermission(): Promise<{ granted: boolean }>;
  getPendingTaskId(): Promise<{ taskId: string | null }>;
  triggerCheckNow(): Promise<void>;
  addListener(
    eventName: 'taskOpen',
    listenerFunc: (data: { taskId: string }) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

const OnyxBackgroundSync = registerPlugin<OnyxBackgroundSyncPlugin>('OnyxBackgroundSync');

const NOTIF_ENABLED_KEY = 'onyx_android_notifications_enabled_v1';

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

export function getNativeNotificationsEnabled(): boolean {
  try {
    const raw = localStorage.getItem(NOTIF_ENABLED_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export function setNativeNotificationsEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(NOTIF_ENABLED_KEY, enabled ? 'true' : 'false');
  } catch {}
}

export async function requestNativeNotificationPermission(): Promise<boolean> {
  if (!isNativeApp()) return false;
  try {
    const nativeCheck = await OnyxBackgroundSync.hasPermission();
    if (nativeCheck?.granted) return true;

    const req = await LocalNotifications.requestPermissions();
    if (req.display === 'granted') return true;

    const recheck = await OnyxBackgroundSync.hasPermission();
    return Boolean(recheck?.granted);
  } catch (err) {
    console.warn('[NativeNotif] Permission check failed:', err);
    return false;
  }
}

export async function getNativeNotificationPermissionStatus(): Promise<
  'granted' | 'denied' | 'prompt' | 'web'
> {
  if (!isNativeApp()) return 'web';
  try {
    const nativeCheck = await OnyxBackgroundSync.hasPermission();
    if (nativeCheck?.granted) return 'granted';
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display === 'granted') return 'granted';
    if (perm.display === 'denied') return 'denied';
    return 'prompt';
  } catch {
    return 'prompt';
  }
}

export async function configureNativeStatusBar(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#09090b' });
    await StatusBar.setOverlaysWebView({ overlay: false });
  } catch (err) {
    console.warn('[NativeNotif] StatusBar config error:', err);
  }
}

function extractTaskIdFromUrl(urlStr: string): string | null {
  try {
    if (urlStr.startsWith('onyxtracker://task/')) {
      return decodeURIComponent(urlStr.replace('onyxtracker://task/', '').split(/[?#]/)[0]);
    }
    const url = new URL(urlStr);
    const param = url.searchParams.get('task');
    return param ? param.trim() : null;
  } catch {
    return null;
  }
}

let shellInitialized = false;
let lastSyncedUsername: string | null = null;

export async function initNativeAndroidShell(
  onOpenTask: (taskId: string) => void
): Promise<() => void> {
  if (!isNativeApp()) return () => {};

  const removers: Array<() => void> = [];

  if (!shellInitialized) {
    shellInitialized = true;
    await configureNativeStatusBar();
    if (getNativeNotificationsEnabled()) {
      await requestNativeNotificationPermission();
    }
  }

  // 1. Handle deep links (onyxtracker://task/TASK-8 or https://.../?task=TASK-8)
  try {
    const handle = await CapApp.addListener('appUrlOpen', (event) => {
      if (event.url) {
        const taskId = extractTaskIdFromUrl(event.url);
        if (taskId) {
          onOpenTask(taskId);
        }
      }
    });
    removers.push(() => {
      handle.remove();
    });
  } catch {}

  // 2. Restart background sync service cleanly whenever user returns to app
  try {
    const handle = await CapApp.addListener('appStateChange', (state) => {
      if (state.isActive && lastSyncedUsername) {
        syncAndroidBackgroundWorker(lastSyncedUsername);
      }
    });
    removers.push(() => {
      handle.remove();
    });
  } catch {}

  // 3. Handle tap on native Android notifications (foreground & background)
  try {
    const pending = await OnyxBackgroundSync.getPendingTaskId();
    if (pending?.taskId) {
      onOpenTask(pending.taskId);
    }
    const handle = await OnyxBackgroundSync.addListener('taskOpen', (data) => {
      if (data?.taskId) {
        onOpenTask(data.taskId);
      }
    });
    removers.push(() => {
      handle.remove();
    });
  } catch {}

  return () => {
    removers.forEach((fn) => {
      try {
        fn();
      } catch {}
    });
  };
}

/**
 * Syncs current user & Supabase credentials to the native Android RealtimeService
 * (10s background checks) + WorkManager safety net.
 */
export async function syncAndroidBackgroundWorker(username: string | null): Promise<void> {
  if (!isNativeApp()) return;
  lastSyncedUsername = username;

  const enabled = getNativeNotificationsEnabled();
  const config = storageManager.getConfig();

  if (
    !username ||
    !enabled ||
    config.mode !== 'supabase' ||
    !config.supabaseUrl ||
    !config.supabaseAnonKey
  ) {
    try {
      await OnyxBackgroundSync.clear();
    } catch {}
    return;
  }

  try {
    await OnyxBackgroundSync.configure({
      username,
      supabaseUrl: config.supabaseUrl,
      supabaseAnonKey: config.supabaseAnonKey,
      enabled: true,
    });
  } catch (err) {
    console.warn('[NativeNotif] Failed to schedule background sync:', err);
  }
}

export async function showNativeNotification(options: {
  title: string;
  body: string;
  taskId?: string;
  channel?: 'tasks' | 'chat';
  eventKey?: string;
}): Promise<boolean> {
  if (!isNativeApp()) return false;
  if (!getNativeNotificationsEnabled()) return false;

  try {
    const granted = await requestNativeNotificationPermission();
    if (!granted) return false;

    const res = await OnyxBackgroundSync.showNotification({
      title: options.title,
      body: options.body,
      taskId: options.taskId || '',
      channel: options.channel || 'tasks',
      eventKey: options.eventKey || '',
    });
    return Boolean(res?.shown);
  } catch (err) {
    console.warn('[NativeNotif] showNotification error:', err);
    return false;
  }
}

export async function sendTestNativeNotification(): Promise<boolean> {
  return showNativeNotification({
    title: 'OnyxTracker — Уведомления работают!',
    body: 'Теперь вы будете получать оповещения о задачах, упоминаниях и комментариях даже в фоне.',
    channel: 'tasks',
  });
}

export async function triggerHaptic(
  kind: 'light' | 'medium' | 'success' = 'light'
): Promise<void> {
  if (!isNativeApp()) return;
  try {
    if (kind === 'success') {
      await Haptics.notification({ type: NotificationType.Success });
    } else if (kind === 'medium') {
      await Haptics.impact({ style: ImpactStyle.Medium });
    } else {
      await Haptics.impact({ style: ImpactStyle.Light });
    }
  } catch {}
}
