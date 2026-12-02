package com.onyxtracker.app;

import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.Window;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    public static final String EXTRA_TASK_ID = "onyx_task_id";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(OnyxBackgroundSyncPlugin.class);
        super.onCreate(savedInstanceState);

        applyDarkSystemBarsAndSafeInsets();
        handleNotificationIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleNotificationIntent(intent);
    }

    private void applyDarkSystemBarsAndSafeInsets() {
        Window window = getWindow();
        int bgColor = Color.parseColor("#09090b");
        window.setStatusBarColor(bgColor);
        window.setNavigationBarColor(bgColor);
        window.getDecorView().setBackgroundColor(bgColor);

        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(window, window.getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(false);
            controller.setAppearanceLightNavigationBars(false);
        }

        // Handle Android 15/16 enforced edge-to-edge so header never hides under notch/status bar
        View rootView = findViewById(android.R.id.content);
        if (rootView != null) {
            rootView.setBackgroundColor(bgColor);
            ViewCompat.setOnApplyWindowInsetsListener(rootView, (v, windowInsets) -> {
                Insets barsAndCutout = windowInsets.getInsets(
                        WindowInsetsCompat.Type.systemBars()
                                | WindowInsetsCompat.Type.displayCutout()
                                | WindowInsetsCompat.Type.ime()
                );
                v.setPadding(
                        barsAndCutout.left,
                        barsAndCutout.top,
                        barsAndCutout.right,
                        barsAndCutout.bottom
                );
                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(rootView);
        }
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
