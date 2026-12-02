package com.onyxtracker.app;

import android.content.Context;
import android.content.SharedPreferences;

import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.concurrent.TimeUnit;

@CapacitorPlugin(name = "OnyxBackgroundSync")
public class OnyxBackgroundSyncPlugin extends Plugin {
    private static final String UNIQUE_WORK_NAME = "onyx_bg_notifications";
    private static OnyxBackgroundSyncPlugin activeInstance = null;
    private static String pendingTaskId = null;

    @Override
    public void load() {
        super.load();
        activeInstance = this;
        OnyxNotificationHelper.ensureChannels(getContext());
    }

    @Override
    protected void handleOnDestroy() {
        super.handleOnDestroy();
        if (activeInstance == this) {
            activeInstance = null;
        }
    }

    public static void dispatchTaskOpen(String taskId) {
        if (taskId == null || taskId.trim().isEmpty()) return;
        pendingTaskId = taskId.trim();
        if (activeInstance != null) {
            JSObject payload = new JSObject();
            payload.put("taskId", pendingTaskId);
            activeInstance.notifyListeners("taskOpen", payload, true);
        }
    }

    @PluginMethod
    public void configure(PluginCall call) {
        String username = call.getString("username", "");
        String supabaseUrl = call.getString("supabaseUrl", "");
        String supabaseAnonKey = call.getString("supabaseAnonKey", "");
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", true));

        Context ctx = getContext();
        SharedPreferences prefs = ctx.getSharedPreferences(
                OnyxNotificationHelper.PREFS_NAME,
                Context.MODE_PRIVATE
        );

        String prevUser = prefs.getString(OnyxNotificationHelper.KEY_USERNAME, "");
        SharedPreferences.Editor editor = prefs.edit()
                .putString(OnyxNotificationHelper.KEY_USERNAME, username)
                .putString(OnyxNotificationHelper.KEY_SUPABASE_URL, supabaseUrl)
                .putString(OnyxNotificationHelper.KEY_SUPABASE_KEY, supabaseAnonKey)
                .putBoolean(OnyxNotificationHelper.KEY_ENABLED, enabled);

        if (!prevUser.equalsIgnoreCase(username)) {
            editor.remove(OnyxNotificationHelper.KEY_SEEN_STATE);
            editor.remove(OnyxNotificationHelper.KEY_SENT_EVENTS);
        }
        editor.apply();

        WorkManager wm = WorkManager.getInstance(ctx);
        if (!enabled || username.isEmpty() || supabaseUrl.isEmpty() || supabaseAnonKey.isEmpty()) {
            wm.cancelUniqueWork(UNIQUE_WORK_NAME);
            JSObject res = new JSObject();
            res.put("scheduled", false);
            call.resolve(res);
            return;
        }

        // Schedule silent background WorkManager checks (no persistent notification)
        Constraints constraints = new Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build();

        // Immediate one-time seed/check right now
        OneTimeWorkRequest immediateCheck = new OneTimeWorkRequest.Builder(
                OnyxNotificationWorker.class
        )
                .setConstraints(constraints)
                .build();
        wm.enqueue(immediateCheck);

        PeriodicWorkRequest periodicRequest = new PeriodicWorkRequest.Builder(
                OnyxNotificationWorker.class,
                15,
                TimeUnit.MINUTES
        )
                .setConstraints(constraints)
                .build();

        wm.enqueueUniquePeriodicWork(
                UNIQUE_WORK_NAME,
                ExistingPeriodicWorkPolicy.UPDATE,
                periodicRequest
        );

        JSObject res = new JSObject();
        res.put("scheduled", true);
        call.resolve(res);
    }

    @PluginMethod
    public void clear(PluginCall call) {
        Context ctx = getContext();
        SharedPreferences prefs = ctx.getSharedPreferences(
                OnyxNotificationHelper.PREFS_NAME,
                Context.MODE_PRIVATE
        );
        prefs.edit().clear().apply();
        WorkManager.getInstance(ctx).cancelUniqueWork(UNIQUE_WORK_NAME);
        call.resolve();
    }

    @PluginMethod
    public void showNotification(PluginCall call) {
        String title = call.getString("title", "OnyxTracker");
        String body = call.getString("body", "");
        String taskId = call.getString("taskId", "");
        String channel = call.getString("channel", "tasks");
        String eventKey = call.getString("eventKey", "");

        boolean shown = OnyxNotificationHelper.postNotification(
                getContext(),
                channel,
                title,
                body,
                taskId,
                eventKey
        );

        JSObject res = new JSObject();
        res.put("shown", shown);
        call.resolve(res);
    }

    @PluginMethod
    public void hasPermission(PluginCall call) {
        JSObject res = new JSObject();
        res.put("granted", OnyxNotificationHelper.hasNotificationPermission(getContext()));
        call.resolve(res);
    }

    @PluginMethod
    public void getPendingTaskId(PluginCall call) {
        JSObject res = new JSObject();
        res.put("taskId", pendingTaskId);
        pendingTaskId = null;
        call.resolve(res);
    }

    @PluginMethod
    public void triggerCheckNow(PluginCall call) {
        Constraints constraints = new Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build();
        OneTimeWorkRequest req = new OneTimeWorkRequest.Builder(OnyxNotificationWorker.class)
                .setConstraints(constraints)
                .build();
        WorkManager.getInstance(getContext()).enqueue(req);
        call.resolve();
    }
}
