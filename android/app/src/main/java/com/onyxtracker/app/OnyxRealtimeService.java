package com.onyxtracker.app;

import android.app.Notification;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.util.Log;

import androidx.annotation.Nullable;

import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/**
 * Lightweight Foreground Service (dataSync) that checks Supabase every 10 seconds
 * so notifications arrive in near real-time even when the app is minimized or screen is off.
 */
public class OnyxRealtimeService extends Service {
    private static final String TAG = "OnyxRealtimeSvc";
    private static final int FOREGROUND_ID = 1001;
    private static final long POLL_INTERVAL_SECONDS = 10L;

    private ScheduledExecutorService scheduler;

    public static void start(Context context) {
        try {
            Intent intent = new Intent(context, OnyxRealtimeService.class);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent);
            } else {
                context.startService(intent);
            }
        } catch (Exception e) {
            // On Android 12+ if started while app is backgrounded, WorkManager handles fallback safely
            Log.w(TAG, "Cannot start foreground service right now: " + e.getMessage());
        }
    }

    public static void stop(Context context) {
        try {
            context.stopService(new Intent(context, OnyxRealtimeService.class));
        } catch (Exception ignored) {}
    }

    @Override
    public void onCreate() {
        super.onCreate();
        startInForeground();
        startPollingLoop();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        startInForeground();
        startPollingLoop();
        return START_STICKY;
    }

    private void startInForeground() {
        Notification notification = OnyxNotificationHelper.buildForegroundServiceNotification(this);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                    FOREGROUND_ID,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC
            );
        } else {
            startForeground(FOREGROUND_ID, notification);
        }
    }

    private synchronized void startPollingLoop() {
        if (scheduler != null && !scheduler.isShutdown()) return;
        scheduler = Executors.newSingleThreadScheduledExecutor();
        scheduler.scheduleWithFixedDelay(() -> {
            try {
                OnyxNotificationHelper.pollOnce(getApplicationContext());
            } catch (Exception e) {
                Log.w(TAG, "Poll error: " + e.getMessage());
            }
        }, 0L, POLL_INTERVAL_SECONDS, TimeUnit.SECONDS);
    }

    @Override
    public void onTimeout(int startId, int fgsType) {
        // Android 15+ dataSync 6-hour continuous limit: stop gracefully (WorkManager keeps checking)
        Log.i(TAG, "Foreground service reached Android 15 time limit, stopping gracefully.");
        stopSelf(startId);
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        if (scheduler != null) {
            scheduler.shutdownNow();
            scheduler = null;
        }
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
