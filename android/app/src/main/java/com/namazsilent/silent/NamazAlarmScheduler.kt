package com.namazsilent.silent

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build

object NamazAlarmScheduler {
    private const val REQ_START = 1001
    private const val REQ_END = 1002
    private const val REQ_REMINDER = 1003

    fun canScheduleExactAlarms(context: Context): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
            return true
        }
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        return am.canScheduleExactAlarms()
    }

    fun cancelAll(context: Context) {
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        am.cancel(startPendingIntent(context, null))
        am.cancel(endPendingIntent(context, null))
        am.cancel(reminderPendingIntent(context, null))
        NamazScheduleStore.saveNextTransition(context, null, 0L, null, null)
    }

    fun scheduleExact(context: Context, triggerAtMs: Long, pendingIntent: PendingIntent) {
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !am.canScheduleExactAlarms()) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pendingIntent)
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pendingIntent)
            } else {
                am.setExact(AlarmManager.RTC_WAKEUP, triggerAtMs, pendingIntent)
            }
        } catch (_: SecurityException) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pendingIntent)
            } else {
                am.set(AlarmManager.RTC_WAKEUP, triggerAtMs, pendingIntent)
            }
        }
    }

    fun scheduleEndOnly(context: Context, endMs: Long, label: String, prayer: String) {
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        am.cancel(startPendingIntent(context, null))
        val endIntent = endPendingIntent(context, label, prayer)
        scheduleExact(context, endMs, endIntent)
        NamazScheduleStore.saveNextTransition(context, "end", endMs, label, prayer)
    }

    fun scheduleNextReminder(context: Context) {
        val now = System.currentTimeMillis()
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val reminders = NamazScheduleStore.getReminders(context)
        val next = reminders.firstOrNull { it.triggerAtMs > now + 1000L }

        if (next == null) {
            am.cancel(reminderPendingIntent(context, null))
            return
        }

        scheduleExact(context, next.triggerAtMs, reminderPendingIntent(context, next))
    }

    fun reconcileAndSchedule(context: Context) {
        val now = System.currentTimeMillis()
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val activeSession = NamazScheduleStore.getActiveSession(context)

        // Schedule next independent prayer / Sehri / Iftar reminder
        scheduleNextReminder(context)

        // 1. If a silent session is currently active, handle expiration or schedule its end.
        if (activeSession != null) {
            if (now >= activeSession.endMs) {
                AudioModeHelper.restoreSound(context, notify = true)
            } else {
                am.cancel(startPendingIntent(context, null))
                scheduleExact(
                    context,
                    activeSession.endMs,
                    endPendingIntent(context, activeSession.label, activeSession.prayer),
                )
                NamazScheduleStore.saveNextTransition(
                    context,
                    "end",
                    activeSession.endMs,
                    activeSession.label,
                    activeSession.prayer,
                )
                return
            }
        }

        // 2. No active session — cancel any leftover end alarm.
        am.cancel(endPendingIntent(context, null))

        val pausedUntil = NamazScheduleStore.getPausedUntilMs(context)
        val windows = NamazScheduleStore.getWindows(context)
        val effectiveStartAfter = if (pausedUntil > now) pausedUntil else now

        val nextWindow = windows.firstOrNull { w ->
            w.enabled && w.endMs > now && w.startMs >= effectiveStartAfter
        }

        if (nextWindow == null) {
            NamazScheduleStore.saveNextTransition(context, null, 0L, null, null)
            return
        }

        val startIntent = startPendingIntent(context, nextWindow)
        scheduleExact(context, nextWindow.startMs, startIntent)
        NamazScheduleStore.saveNextTransition(
            context,
            "start",
            nextWindow.startMs,
            nextWindow.label,
            nextWindow.prayer,
        )
    }

    private fun startPendingIntent(context: Context, window: SilentWindowData?): PendingIntent {
        val intent = Intent(context, NamazAlarmReceiver::class.java).apply {
            action = NamazAlarmReceiver.ACTION_START_SILENT
            if (window != null) {
                putExtra(NamazAlarmReceiver.EXTRA_PRAYER, window.prayer)
                putExtra(NamazAlarmReceiver.EXTRA_LABEL, window.label)
                putExtra(NamazAlarmReceiver.EXTRA_END_MS, window.endMs)
                putExtra(NamazAlarmReceiver.EXTRA_MODE, window.mode)
                putExtra(NamazAlarmReceiver.EXTRA_MUTE_MEDIA, window.muteMedia)
                putExtra(NamazAlarmReceiver.EXTRA_RESTORE_POLICY, window.restorePolicy)
                putExtra(NamazAlarmReceiver.EXTRA_NOTIFY, window.notify)
            }
        }
        return PendingIntent.getBroadcast(
            context,
            REQ_START,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
    }

    private fun endPendingIntent(
        context: Context,
        label: String?,
        prayer: String? = null,
    ): PendingIntent {
        val intent = Intent(context, NamazAlarmReceiver::class.java).apply {
            action = NamazAlarmReceiver.ACTION_END_SILENT
            if (label != null) {
                putExtra(NamazAlarmReceiver.EXTRA_LABEL, label)
            }
            if (prayer != null) {
                putExtra(NamazAlarmReceiver.EXTRA_PRAYER, prayer)
            }
        }
        return PendingIntent.getBroadcast(
            context,
            REQ_END,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
    }

    private fun reminderPendingIntent(
        context: Context,
        reminder: ReminderEventData?,
    ): PendingIntent {
        val intent = Intent(context, NamazAlarmReceiver::class.java).apply {
            action = NamazAlarmReceiver.ACTION_FIRE_REMINDER
            if (reminder != null) {
                putExtra(NamazAlarmReceiver.EXTRA_REMINDER_TYPE, reminder.type)
                putExtra(NamazAlarmReceiver.EXTRA_REMINDER_TITLE, reminder.title)
                putExtra(NamazAlarmReceiver.EXTRA_REMINDER_BODY, reminder.body)
            }
        }
        return PendingIntent.getBroadcast(
            context,
            REQ_REMINDER,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
    }
}
