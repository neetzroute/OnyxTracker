package com.onyxtracker.app;

import android.content.Intent;
import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    public static final String EXTRA_TASK_ID = "onyx_task_id";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(OnyxBackgroundSyncPlugin.class);
        super.onCreate(savedInstanceState);
        handleNotificationIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleNotificationIntent(intent);
    }

    private void handleNotificationIntent(Intent intent) {
        if (intent == null) return;
        String taskId = intent.getStringExtra(EXTRA_TASK_ID);
        if (taskId != null && !taskId.isEmpty()) {
            OnyxBackgroundSyncPlugin.dispatchTaskOpen(taskId);
            intent.removeExtra(EXTRA_TASK_ID);
        }
    }
}
