package com.namazsilent.silent

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class NamazAlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val now = System.currentTimeMillis()
        when (intent.action) {
            ACTION_START_SILENT -> {
                val pausedUntil = NamazScheduleStore.getPausedUntilMs(context)
                if (pausedUntil > now) {
                    NamazAlarmScheduler.reconcileAndSchedule(context)
                    return
                }

                val prayer = intent.getStringExtra(EXTRA_PRAYER) ?: "namaz"
                val label = intent.getStringExtra(EXTRA_LABEL) ?: "Namaz"
                val endMs = intent.getLongExtra(EXTRA_END_MS, now + 16L * 60L * 1000L)
                val mode = intent.getStringExtra(EXTRA_MODE) ?: "silent"
                val muteMedia = intent.getBooleanExtra(EXTRA_MUTE_MEDIA, true)
                val restorePolicy = intent.getStringExtra(EXTRA_RESTORE_POLICY) ?: "always_normal"
                val notify = intent.getBooleanExtra(EXTRA_NOTIFY, true)

                if (endMs > now) {
                    AudioModeHelper.activateSilence(
                        context = context,
                        prayer = prayer,
                        label = label,
                        endMs = endMs,
                        mode = mode,
                        muteMedia = muteMedia,
                        restorePolicy = restorePolicy,
                        notify = notify,
                        isTest = false,
                    )
                    NamazAlarmScheduler.scheduleEndOnly(context, endMs, label, prayer)
                } else {
                    NamazAlarmScheduler.reconcileAndSchedule(context)
                }
            }

            ACTION_END_SILENT -> {
                AudioModeHelper.restoreSound(context, notify = true)
                NamazAlarmScheduler.reconcileAndSchedule(context)
            }

            ACTION_MANUAL_RESTORE -> {
                AudioModeHelper.restoreSound(context, notify = false)
                NamazAlarmScheduler.reconcileAndSchedule(context)
            }

            ACTION_FIRE_REMINDER -> {
                val type = intent.getStringExtra(EXTRA_REMINDER_TYPE) ?: "prayer"
                val title = intent.getStringExtra(EXTRA_REMINDER_TITLE) ?: "Namaz Reminder"
                val body = intent.getStringExtra(EXTRA_REMINDER_BODY) ?: ""
                if (type == "sehri") {
                    AudioModeHelper.triggerSehriAlarm(context, title, body)
                } else {
                    AudioModeHelper.showReminderNotification(context, title, body, type)
                }
                NamazAlarmScheduler.scheduleNextReminder(context)
            }

            ACTION_STOP_SEHRI_ALARM -> {
                AudioModeHelper.stopSehriAlarm(context)
            }
        }
    }

    companion object {
        const val ACTION_START_SILENT = "com.namazsilent.action.START_SILENT"
        const val ACTION_END_SILENT = "com.namazsilent.action.END_SILENT"
        const val ACTION_MANUAL_RESTORE = "com.namazsilent.action.MANUAL_RESTORE"
        const val ACTION_FIRE_REMINDER = "com.namazsilent.action.FIRE_REMINDER"
        const val ACTION_STOP_SEHRI_ALARM = "com.namazsilent.action.STOP_SEHRI_ALARM"

        const val EXTRA_PRAYER = "extra_prayer"
        const val EXTRA_LABEL = "extra_label"
        const val EXTRA_END_MS = "extra_end_ms"
        const val EXTRA_MODE = "extra_mode"
        const val EXTRA_MUTE_MEDIA = "extra_mute_media"
        const val EXTRA_RESTORE_POLICY = "extra_restore_policy"
        const val EXTRA_NOTIFY = "extra_notify"

        const val EXTRA_REMINDER_TYPE = "extra_reminder_type"
        const val EXTRA_REMINDER_TITLE = "extra_reminder_title"
        const val EXTRA_REMINDER_BODY = "extra_reminder_body"
    }
}
