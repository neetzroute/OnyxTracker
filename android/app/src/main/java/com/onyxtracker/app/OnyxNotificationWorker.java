package com.onyxtracker.app;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Build;
import android.util.Log;

import androidx.annotation.NonNull;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.TimeZone;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Native Android WorkManager worker that periodically checks Supabase for
 * newly assigned tasks, comments, @mentions, and deadlines even when the app is closed.
 */
public class OnyxNotificationWorker extends Worker {
    private static final String TAG = "OnyxNotifWorker";
    public static final String PREFS_NAME = "onyx_bg_sync";
    public static final String KEY_USERNAME = "username";
    public static final String KEY_SUPABASE_URL = "supabase_url";
    public static final String KEY_SUPABASE_KEY = "supabase_key";
    public static final String KEY_ENABLED = "enabled";
    public static final String KEY_SEEN_STATE = "seen_tasks_state";
    public static final String KEY_DEADLINE_SENT = "deadline_reminders_sent";

    private static final String CHANNEL_TASKS = "onyx_tasks";
    private static final String CHANNEL_CHAT = "onyx_chat";
    private static final Pattern MENTION_PATTERN =
            Pattern.compile("(?:^|[\\s(,.:;])@([a-zA-Z0-9_.-]{2,32})");

    public OnyxNotificationWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    @NonNull
    @Override
    public Result doWork() {
        Context context = getApplicationContext();
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);

        boolean enabled = prefs.getBoolean(KEY_ENABLED, false);
        String username = prefs.getString(KEY_USERNAME, null);
        String supabaseUrl = prefs.getString(KEY_SUPABASE_URL, null);
        String supabaseKey = prefs.getString(KEY_SUPABASE_KEY, null);

        if (!enabled || username == null || username.trim().isEmpty()
                || supabaseUrl == null || supabaseUrl.trim().isEmpty()
                || supabaseKey == null || supabaseKey.trim().isEmpty()) {
            return Result.success();
        }

        ensureNotificationChannels(context);

        try {
            String baseUrl = supabaseUrl.endsWith("/")
                    ? supabaseUrl.substring(0, supabaseUrl.length() - 1)
                    : supabaseUrl;
            String endpoint = baseUrl
                    + "/rest/v1/tasks?select=id,numeric_id,title,status,assignee_name,creator_name,due_date,activity"
                    + "&order=updated_at.desc&limit=50";

            String responseBody = httpGet(endpoint, supabaseKey);
            if (responseBody == null) {
                return Result.retry();
            }

            JSONArray tasks = new JSONArray(responseBody);
            String prevStateRaw = prefs.getString(KEY_SEEN_STATE, null);
            boolean isFirstSeed = (prevStateRaw == null || prevStateRaw.isEmpty());
            JSONObject prevState = isFirstSeed ? new JSONObject() : new JSONObject(prevStateRaw);
            JSONObject nextState = new JSONObject();

            String meLower = username.trim().toLowerCase(Locale.ROOT);
            Set<String> deadlineSent = new HashSet<>(
                    prefs.getStringSet(KEY_DEADLINE_SENT, new HashSet<>())
            );
            SimpleDateFormat dayFmt = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
            String todayKey = dayFmt.format(new Date());

            for (int i = 0; i < tasks.length(); i++) {
                JSONObject task = tasks.getJSONObject(i);
                String taskId = task.optString("id", "");
                if (taskId.isEmpty()) continue;

                int numericId = task.optInt("numeric_id", 0);
                String title = task.optString("title", "Задача");
                String status = task.optString("status", "todo");
                String assigneeRaw = task.isNull("assignee_name") ? "" : task.optString("assignee_name", "");
                String creator = task.isNull("creator_name") ? "" : task.optString("creator_name", "");
                String dueDateStr = task.isNull("due_date") ? "" : task.optString("due_date", "");
                JSONArray activities = task.optJSONArray("activity");
                if (activities == null) activities = new JSONArray();

                List<String> assignees = parseAssignees(assigneeRaw);
                boolean isAssignedToMe = containsIgnoreCase(assignees, meLower);
                boolean isCreatedByMe = creator.trim().toLowerCase(Locale.ROOT).equals(meLower);

                // Extract activity IDs
                JSONArray seenIdsArr = new JSONArray();
                for (int a = 0; a < activities.length(); a++) {
                    JSONObject act = activities.optJSONObject(a);
                    if (act != null) {
                        seenIdsArr.put(extractActivityId(act));
                    }
                }

                JSONObject taskSnapshot = new JSONObject();
                taskSnapshot.put("assignee", assigneeRaw);
                taskSnapshot.put("status", status);
                taskSnapshot.put("activityIds", seenIdsArr);
                nextState.put(taskId, taskSnapshot);

                if (isFirstSeed) {
                    continue;
                }

                JSONObject prevTask = prevState.optJSONObject(taskId);

                // 1. New task assigned to me OR newly added as assignee
                if (prevTask == null) {
                    if (isAssignedToMe && !isCreatedByMe) {
                        postNotification(
                                context,
                                CHANNEL_TASKS,
                                "Новая задача TASK-" + numericId,
                                title,
                                taskId
                        );
                    }
                } else {
                    String prevAssigneeRaw = prevTask.optString("assignee", "");
                    List<String> prevAssignees = parseAssignees(prevAssigneeRaw);
                    boolean wasAssignedToMe = containsIgnoreCase(prevAssignees, meLower);

                    if (isAssignedToMe && !wasAssignedToMe) {
                        postNotification(
                                context,
                                CHANNEL_TASKS,
                                "Вас назначили на TASK-" + numericId,
                                title,
                                taskId
                        );
                    }

                    // 2. Detect newly added comments
                    Set<String> prevActIds = new HashSet<>();
                    JSONArray prevIdsArr = prevTask.optJSONArray("activityIds");
                    if (prevIdsArr != null) {
                        for (int k = 0; k < prevIdsArr.length(); k++) {
                            prevActIds.add(prevIdsArr.optString(k, ""));
                        }
                    }

                    for (int a = 0; a < activities.length(); a++) {
                        JSONObject act = activities.optJSONObject(a);
                        if (act == null) continue;
                        if (!"comment".equals(act.optString("type", ""))) continue;

                        String aid = extractActivityId(act);
                        if (prevActIds.contains(aid)) continue;

                        String author = act.optString("author_name", "Участник");
                        if (author.trim().toLowerCase(Locale.ROOT).equals(meLower)) {
                            continue;
                        }

                        String content = act.optString("content", "");
                        String cleanSnippet = content
                                .replaceAll("!\\[[^\\]]*\\]\\([^)]+\\)", "[Скриншот]")
                                .trim();
                        if (cleanSnippet.length() > 160) {
                            cleanSnippet = cleanSnippet.substring(0, 160) + "...";
                        }

                        boolean mentionedMe = isMentioned(content, meLower);
                        if (mentionedMe) {
                            postNotification(
                                    context,
                                    CHANNEL_CHAT,
                                    "Вас упомянули в TASK-" + numericId,
                                    author + ": " + cleanSnippet,
                                    taskId
                            );
                        } else if (isAssignedToMe || isCreatedByMe) {
                            postNotification(
                                    context,
                                    CHANNEL_CHAT,
                                    "Новое сообщение в TASK-" + numericId,
                                    author + ": " + cleanSnippet,
                                    taskId
                            );
                        }
                    }
                }

                // 3. Deadline reminder (within 24h or overdue, once per day)
                if (!"done".equals(status) && isAssignedToMe && !dueDateStr.isEmpty()) {
                    long dueMs = parseIsoTimestamp(dueDateStr);
                    if (dueMs > 0) {
                        long diffMs = dueMs - System.currentTimeMillis();
                        double diffHours = diffMs / (1000.0 * 60.0 * 60.0);
                        if (diffHours < 0) {
                            String dKey = "overdue:" + taskId + ":" + todayKey;
                            if (!deadlineSent.contains(dKey)) {
                                deadlineSent.add(dKey);
                                postNotification(
                                        context,
                                        CHANNEL_TASKS,
                                        "Просрочен дедлайн TASK-" + numericId,
                                        title,
                                        taskId
                                );
                            }
                        } else if (diffHours <= 24.0) {
                            String dKey = "soon:" + taskId + ":" + todayKey;
                            if (!deadlineSent.contains(dKey)) {
                                deadlineSent.add(dKey);
                                postNotification(
                                        context,
                                        CHANNEL_TASKS,
                                        "Скоро дедлайн TASK-" + numericId,
                                        title,
                                        taskId
                                );
                            }
                        }
                    }
                }
            }

            prefs.edit()
                    .putString(KEY_SEEN_STATE, nextState.toString())
                    .putStringSet(KEY_DEADLINE_SENT, deadlineSent)
                    .apply();

            return Result.success();
        } catch (Exception e) {
            Log.w(TAG, "Background sync error: " + e.getMessage());
            return Result.retry();
        }
    }

    private String httpGet(String urlStr, String apiKey) {
        HttpURLConnection conn = null;
        try {
            URL url = new URL(urlStr);
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(10000);
            conn.setReadTimeout(12000);
            conn.setRequestProperty("apikey", apiKey);
            conn.setRequestProperty("Authorization", "Bearer " + apiKey);
            conn.setRequestProperty("Accept", "application/json");

            int code = conn.getResponseCode();
            if (code < 200 || code >= 300) {
                return null;
            }

            BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream()));
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line);
            }
            reader.close();
            return sb.toString();
        } catch (Exception e) {
            Log.w(TAG, "HTTP GET failed: " + e.getMessage());
            return null;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private void ensureNotificationChannels(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager manager = context.getSystemService(NotificationManager.class);
            if (manager == null) return;

            NotificationChannel tasksCh = new NotificationChannel(
                    CHANNEL_TASKS,
                    "Задачи и дедлайны",
                    NotificationManager.IMPORTANCE_HIGH
            );
            tasksCh.setDescription("Новые задачи, назначения и напоминания о сроках");
            tasksCh.enableLights(true);
            tasksCh.setLightColor(Color.parseColor("#14b8a6"));
            tasksCh.enableVibration(true);
            manager.createNotificationChannel(tasksCh);

            NotificationChannel chatCh = new NotificationChannel(
                    CHANNEL_CHAT,
                    "Чат и упоминания",
                    NotificationManager.IMPORTANCE_HIGH
            );
            chatCh.setDescription("Новые комментарии в задачах и @упоминания");
            chatCh.enableLights(true);
            chatCh.setLightColor(Color.parseColor("#14b8a6"));
            chatCh.enableVibration(true);
            manager.createNotificationChannel(chatCh);
        }
    }

    private void postNotification(
            Context context,
            String channelId,
            String title,
            String body,
            String taskId
    ) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ActivityCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                return;
            }
        }

        Intent intent = new Intent(context, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        intent.putExtra(MainActivity.EXTRA_TASK_ID, taskId);

        int notifId = (int) ((System.currentTimeMillis() + taskId.hashCode()) & 0x7fffffff);
        PendingIntent pendingIntent = PendingIntent.getActivity(
                context,
                notifId,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, channelId)
                .setSmallIcon(R.drawable.ic_stat_onyx)
                .setColor(Color.parseColor("#14b8a6"))
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setAutoCancel(true)
                .setContentIntent(pendingIntent);

        NotificationManagerCompat.from(context).notify(notifId, builder.build());
    }

    private List<String> parseAssignees(String raw) {
        List<String> list = new ArrayList<>();
        if (raw == null || raw.trim().isEmpty()) return list;
        for (String part : raw.split(",")) {
            String clean = part.trim();
            if (!clean.isEmpty()) list.add(clean);
        }
        return list;
    }

    private boolean containsIgnoreCase(List<String> list, String targetLower) {
        for (String item : list) {
            if (item.toLowerCase(Locale.ROOT).equals(targetLower)) return true;
        }
        return false;
    }

    private String extractActivityId(JSONObject act) {
        String id = act.optString("id", "");
        if (!id.isEmpty()) return id;
        return act.optString("author_name", "") + "-" + act.optString("created_at", "");
    }

    private boolean isMentioned(String text, String meLower) {
        if (text == null || text.isEmpty()) return false;
        String cleaned = text.replaceAll("!?\\[[^\\]]*\\]\\([^)]+\\)", " ");
        Matcher m = MENTION_PATTERN.matcher(cleaned);
        while (m.find()) {
            String mentioned = m.group(1);
            if (mentioned != null && mentioned.toLowerCase(Locale.ROOT).equals(meLower)) {
                return true;
            }
        }
        return false;
    }

    private long parseIsoTimestamp(String iso) {
        try {
            String normalized = iso.replace("Z", "+0000");
            if (normalized.matches(".*\\.\\d+.*")) {
                normalized = normalized.replaceFirst("\\.\\d+", "");
            }
            if (normalized.matches(".*[+-]\\d{2}:\\d{2}$")) {
                normalized = normalized.substring(0, normalized.length() - 3)
                        + normalized.substring(normalized.length() - 2);
            }
            SimpleDateFormat fmt = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ssZ", Locale.US);
            fmt.setTimeZone(TimeZone.getTimeZone("UTC"));
            Date parsed = fmt.parse(normalized);
            return parsed != null ? parsed.getTime() : -1L;
        } catch (Exception e) {
            return -1L;
        }
    }
}
