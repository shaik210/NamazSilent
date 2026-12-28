package com.namazsilent.silent

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class SilentWindowData(
    val id: String,
    val prayer: String,
    val label: String,
    val startMs: Long,
    val endMs: Long,
    val enabled: Boolean,
    val mode: String,
    val muteMedia: Boolean,
    val restorePolicy: String,
    val notify: Boolean,
)

data class ReminderEventData(
    val id: String,
    val type: String, // "prayer" | "sehri" | "iftar"
    val triggerAtMs: Long,
    val title: String,
    val body: String,
)

data class ActiveSessionData(
    val prayer: String,
    val label: String,
    val startMs: Long,
    val endMs: Long,
    val mode: String,
    val prevRingerMode: Int,
    val prevInterruptionFilter: Int,
    val prevRingVolume: Int,
    val prevNotificationVolume: Int,
    val prevMediaVolume: Int,
    val muteMedia: Boolean,
    val restorePolicy: String,
    val isTest: Boolean,
) {
    fun toJson(): JSONObject = JSONObject().apply {
        put("prayer", prayer)
        put("label", label)
        put("startMs", startMs)
        put("endMs", endMs)
        put("mode", mode)
        put("prevRingerMode", prevRingerMode)
        put("prevInterruptionFilter", prevInterruptionFilter)
        put("prevRingVolume", prevRingVolume)
        put("prevNotificationVolume", prevNotificationVolume)
        put("prevMediaVolume", prevMediaVolume)
        put("muteMedia", muteMedia)
        put("restorePolicy", restorePolicy)
        put("isTest", isTest)
    }

    companion object {
        fun fromJson(obj: JSONObject): ActiveSessionData = ActiveSessionData(
            prayer = obj.optString("prayer", "manual"),
            label = obj.optString("label", "Namaz"),
            startMs = obj.optLong("startMs", 0L),
            endMs = obj.optLong("endMs", 0L),
            mode = obj.optString("mode", "silent"),
            prevRingerMode = obj.optInt("prevRingerMode", 2),
            prevInterruptionFilter = obj.optInt("prevInterruptionFilter", 1),
            prevRingVolume = obj.optInt("prevRingVolume", 5),
            prevNotificationVolume = obj.optInt("prevNotificationVolume", 5),
            prevMediaVolume = obj.optInt("prevMediaVolume", 8),
            muteMedia = obj.optBoolean("muteMedia", true),
            restorePolicy = obj.optString("restorePolicy", "always_normal"),
            isTest = obj.optBoolean("isTest", false),
        )
    }
}

object NamazScheduleStore {
    private const val PREFS_NAME = "namaz_silent_prefs"
    private const val KEY_SETTINGS_JSON = "settings_json"
    private const val KEY_WINDOWS_JSON = "windows_json"
    private const val KEY_REMINDERS_JSON = "reminders_json"
    private const val KEY_ACTIVE_SESSION = "active_session_json"
    private const val KEY_PAUSED_UNTIL_MS = "paused_until_ms"
    private const val KEY_NEXT_ACTION = "next_action"
    private const val KEY_NEXT_TRIGGER_MS = "next_trigger_ms"
    private const val KEY_NEXT_LABEL = "next_label"
    private const val KEY_NEXT_PRAYER = "next_prayer"

    private fun prefs(context: Context) =
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun saveSettingsJson(context: Context, json: String) {
        prefs(context).edit().putString(KEY_SETTINGS_JSON, json).apply()
    }

    fun getSettingsJson(context: Context): String? =
        prefs(context).getString(KEY_SETTINGS_JSON, null)

    fun saveWindowsJson(context: Context, json: String) {
        prefs(context).edit().putString(KEY_WINDOWS_JSON, json).apply()
    }

    fun getWindows(context: Context): List<SilentWindowData> {
        val raw = prefs(context).getString(KEY_WINDOWS_JSON, null) ?: return emptyList()
        return try {
            val arr = JSONArray(raw)
            val result = ArrayList<SilentWindowData>(arr.length())
            for (i in 0 until arr.length()) {
                val obj = arr.getJSONObject(i)
                result.add(
                    SilentWindowData(
                        id = obj.optString("id"),
                        prayer = obj.optString("prayer"),
                        label = obj.optString("label"),
                        startMs = obj.optLong("startMs"),
                        endMs = obj.optLong("endMs"),
                        enabled = obj.optBoolean("enabled", true),
                        mode = obj.optString("mode", "silent"),
                        muteMedia = obj.optBoolean("muteMedia", true),
                        restorePolicy = obj.optString("restorePolicy", "always_normal"),
                        notify = obj.optBoolean("notify", true),
                    )
                )
            }
            result.sortBy { it.startMs }
            result
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun saveRemindersJson(context: Context, json: String) {
        prefs(context).edit().putString(KEY_REMINDERS_JSON, json).apply()
    }

    fun getReminders(context: Context): List<ReminderEventData> {
        val raw = prefs(context).getString(KEY_REMINDERS_JSON, null) ?: return emptyList()
        return try {
            val arr = JSONArray(raw)
            val result = ArrayList<ReminderEventData>(arr.length())
            for (i in 0 until arr.length()) {
                val obj = arr.getJSONObject(i)
                result.add(
                    ReminderEventData(
                        id = obj.optString("id"),
                        type = obj.optString("type", "prayer"),
                        triggerAtMs = obj.optLong("triggerAtMs"),
                        title = obj.optString("title"),
                        body = obj.optString("body"),
                    )
                )
            }
            result.sortBy { it.triggerAtMs }
            result
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun saveActiveSession(context: Context, session: ActiveSessionData?) {
        val editor = prefs(context).edit()
        if (session == null) {
            editor.remove(KEY_ACTIVE_SESSION)
        } else {
            editor.putString(KEY_ACTIVE_SESSION, session.toJson().toString())
        }
        editor.apply()
    }

    fun getActiveSession(context: Context): ActiveSessionData? {
        val raw = prefs(context).getString(KEY_ACTIVE_SESSION, null) ?: return null
        return try {
            ActiveSessionData.fromJson(JSONObject(raw))
        } catch (_: Exception) {
            null
        }
    }

    fun setPausedUntilMs(context: Context, ts: Long) {
        prefs(context).edit().putLong(KEY_PAUSED_UNTIL_MS, ts).apply()
    }

    fun getPausedUntilMs(context: Context): Long =
        prefs(context).getLong(KEY_PAUSED_UNTIL_MS, 0L)

    fun saveNextTransition(
        context: Context,
        action: String?,
        triggerAtMs: Long,
        label: String?,
        prayer: String?,
    ) {
        val editor = prefs(context).edit()
        if (action == null) {
            editor.remove(KEY_NEXT_ACTION)
                .remove(KEY_NEXT_TRIGGER_MS)
                .remove(KEY_NEXT_LABEL)
                .remove(KEY_NEXT_PRAYER)
        } else {
            editor.putString(KEY_NEXT_ACTION, action)
                .putLong(KEY_NEXT_TRIGGER_MS, triggerAtMs)
                .putString(KEY_NEXT_LABEL, label ?: "")
                .putString(KEY_NEXT_PRAYER, prayer ?: "")
        }
        editor.apply()
    }

    fun getNextTransitionJson(context: Context): JSONObject? {
        val p = prefs(context)
        val action = p.getString(KEY_NEXT_ACTION, null) ?: return null
        val triggerAtMs = p.getLong(KEY_NEXT_TRIGGER_MS, 0L)
        if (triggerAtMs <= 0L) return null
        return JSONObject().apply {
            put("action", action)
            put("triggerAtMs", triggerAtMs)
            put("label", p.getString(KEY_NEXT_LABEL, "") ?: "")
            put("prayer", p.getString(KEY_NEXT_PRAYER, "") ?: "")
        }
    }
}
