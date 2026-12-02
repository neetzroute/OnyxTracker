package com.onyxtracker.app;

import android.content.Context;

import androidx.annotation.NonNull;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

/**
 * WorkManager safety-net worker that continues checking Supabase in the background
 * if Android ever stops OnyxRealtimeService (e.g., after reboot or Android 15 6h limit).
 */
public class OnyxNotificationWorker extends Worker {
    public OnyxNotificationWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    @NonNull
    @Override
    public Result doWork() {
        boolean ok = OnyxNotificationHelper.pollOnce(getApplicationContext());
        return ok ? Result.success() : Result.retry();
    }
}
