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
  getPendingTaskId(): Promise<{ taskId: string | null }>;
  triggerCheckNow(): Promise<void>;
  addListener(
    eventName: 'taskOpen',
    listenerFunc: (data: { taskId: string }) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

const OnyxBackgroundSync = registerPlugin<OnyxBackgroundSyncPlugin>('OnyxBackgroundSync');

const NOTIF_ENABLED_KEY = 'onyx_android_notifications_enabled_v1';
const CHANNEL_TASKS = 'onyx_tasks';
const CHANNEL_CHAT = 'onyx_chat';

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
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display === 'granted') return true;
    const req = await LocalNotifications.requestPermissions();
    return req.display === 'granted';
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
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display === 'granted') return 'granted';
    if (perm.display === 'denied') return 'denied';
    return 'prompt';
  } catch {
    return 'prompt';
  }
}

export async function setupNativeChannels(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_TASKS,
      name: 'Задачи и дедлайны',
      description: 'Новые задачи, назначения и напоминания о сроках',
      importance: 4,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: '#14b8a6',
    });

    await LocalNotifications.createChannel({
      id: CHANNEL_CHAT,
      name: 'Чат и упоминания',
      description: 'Новые комментарии в задачах и @упоминания',
      importance: 4,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: '#14b8a6',
    });
  } catch (err) {
    console.warn('[NativeNotif] Failed to create channels:', err);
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

export async function initNativeAndroidShell(
  onOpenTask: (taskId: string) => void
): Promise<() => void> {
  if (!isNativeApp()) return () => {};

  const removers: Array<() => void> = [];

  if (!shellInitialized) {
    shellInitialized = true;
    await configureNativeStatusBar();
    await setupNativeChannels();
    if (getNativeNotificationsEnabled()) {
      await requestNativeNotificationPermission();
    }
  }

  // 1. Handle tap on LocalNotification
  try {
    const handle = await LocalNotifications.addListener(
      'localNotificationActionPerformed',
      (action) => {
        const taskId = action.notification?.extra?.taskId;
        if (taskId && typeof taskId === 'string') {
          onOpenTask(taskId);
        }
      }
    );
    removers.push(() => {
      handle.remove();
    });
  } catch {}

  // 2. Handle deep links (onyxtracker://task/TASK-8 or https://.../?task=TASK-8)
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

  // 3. Handle tap on native background WorkManager notifications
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
 * Syncs current user & Supabase credentials to the native Android WorkManager
 * background worker so notifications arrive even when the app is closed.
 */
export async function syncAndroidBackgroundWorker(username: string | null): Promise<void> {
  if (!isNativeApp()) return;

  const enabled = getNativeNotificationsEnabled();
  const config = storageManager.getConfig();

  if (!username || !enabled || config.mode !== 'supabase' || !config.supabaseUrl || !config.supabaseAnonKey) {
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
    console.warn('[NativeNotif] Failed to schedule background worker:', err);
  }
}

let notifIdCounter = Math.floor(Date.now() % 100000);

export async function showNativeNotification(options: {
  title: string;
  body: string;
  taskId?: string;
  channel?: 'tasks' | 'chat';
}): Promise<boolean> {
  if (!isNativeApp()) return false;
  if (!getNativeNotificationsEnabled()) return false;

  try {
    const granted = await requestNativeNotificationPermission();
    if (!granted) return false;

    notifIdCounter = (notifIdCounter + 1) % 2147483000;
    const cleanBody = options.body
      .replace(/!\[[^\]]*\]\([^)]+\)/g, '[Скриншот]')
      .trim()
      .slice(0, 220);

    await LocalNotifications.schedule({
      notifications: [
        {
          id: notifIdCounter,
          title: options.title,
          body: cleanBody || 'Откройте OnyxTracker, чтобы посмотреть подробности',
          channelId: options.channel === 'chat' ? CHANNEL_CHAT : CHANNEL_TASKS,
          smallIcon: 'ic_stat_onyx',
          iconColor: '#14b8a6',
          extra: options.taskId ? { taskId: options.taskId } : undefined,
        },
      ],
    });
    return true;
  } catch (err) {
    console.warn('[NativeNotif] Schedule error:', err);
    return false;
  }
}

export async function sendTestNativeNotification(): Promise<boolean> {
  return showNativeNotification({
    title: 'OnyxTracker — Уведомления работают!',
    body: 'Теперь вы будете получать оповещения о задачах, упоминаниях и комментариях на этом устройстве.',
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
