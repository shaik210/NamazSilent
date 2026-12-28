package com.namazsilent.silent

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.os.Build
import android.text.format.DateFormat
import androidx.core.app.NotificationCompat
import com.namazsilent.MainActivity
import java.util.Date
import kotlin.math.ceil

object AudioModeHelper {
    const val CHANNEL_ID = "namaz_silent_status"
    private const val NOTIF_ACTIVE_ID = 4101
    private const val NOTIF_RESTORED_ID = 4102

    fun ensureChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            if (nm.getNotificationChannel(CHANNEL_ID) == null) {
                val channel = NotificationChannel(
                    CHANNEL_ID,
                    "Namaz Auto-Silent Status",
                    NotificationManager.IMPORTANCE_LOW,
                ).apply {
                    description = "Shows when your phone is silenced for namaz and provides quick restore."
                    setSound(null, null)
                    enableVibration(false)
                    setShowBadge(false)
                }
                nm.createNotificationChannel(channel)
            }
        }
    }

    fun hasDndAccess(context: Context): Boolean {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            nm.isNotificationPolicyAccessGranted
        } else {
            true
        }
    }

    fun ringerModeName(mode: Int): String = when (mode) {
        AudioManager.RINGER_MODE_SILENT -> "silent"
        AudioManager.RINGER_MODE_VIBRATE -> "vibrate"
        AudioManager.RINGER_MODE_NORMAL -> "normal"
        else -> "unknown"
    }

    fun activateSilence(
        context: Context,
        prayer: String,
        label: String,
        endMs: Long,
        mode: String,
        muteMedia: Boolean,
        restorePolicy: String,
        notify: Boolean,
        isTest: Boolean = false,
    ): Boolean {
        val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val existing = NamazScheduleStore.getActiveSession(context)

        // Preserve original pre-namaz volumes if chaining or re-applying
        val prevRingerMode = existing?.prevRingerMode ?: audioManager.ringerMode
        val prevInterruptionFilter = existing?.prevInterruptionFilter
            ?: if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                nm.currentInterruptionFilter
            } else {
                NotificationManager.INTERRUPTION_FILTER_ALL
            }
        val prevRingVol = existing?.prevRingVolume ?: audioManager.getStreamVolume(AudioManager.STREAM_RING)
        val prevNotifVol = existing?.prevNotificationVolume
            ?: audioManager.getStreamVolume(AudioManager.STREAM_NOTIFICATION)
        val prevMediaVol = existing?.prevMediaVolume ?: audioManager.getStreamVolume(AudioManager.STREAM_MUSIC)

        val dndOk = hasDndAccess(context)

        try {
            when (mode) {
                "vibrate" -> {
                    audioManager.ringerMode = AudioManager.RINGER_MODE_VIBRATE
                }
                "dnd" -> {
                    if (dndOk && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_PRIORITY)
                    } else {
                        audioManager.ringerMode = AudioManager.RINGER_MODE_VIBRATE
                    }
                }
                else -> {
                    // "silent"
                    if (dndOk) {
                        audioManager.ringerMode = AudioManager.RINGER_MODE_SILENT
                    } else {
                        // Graceful fallback if user hasn't granted DND access yet
                        audioManager.ringerMode = AudioManager.RINGER_MODE_VIBRATE
                    }
                }
            }

            if (muteMedia) {
                audioManager.setStreamVolume(AudioManager.STREAM_MUSIC, 0, 0)
            }
        } catch (_: SecurityException) {
            return false
        } catch (_: Exception) {
            return false
        }

        val session = ActiveSessionData(
            prayer = prayer,
            label = label,
            startMs = System.currentTimeMillis(),
            endMs = endMs,
            mode = mode,
            prevRingerMode = prevRingerMode,
            prevInterruptionFilter = prevInterruptionFilter,
            prevRingVolume = prevRingVol,
            prevNotificationVolume = prevNotifVol,
            prevMediaVolume = prevMediaVol,
            muteMedia = muteMedia,
            restorePolicy = restorePolicy,
            isTest = isTest,
        )
        NamazScheduleStore.saveActiveSession(context, session)

        if (notify) {
            postActiveNotification(context, session)
        }
        return true
    }

    fun restoreSound(
        context: Context,
        notify: Boolean = true,
        reason: String? = null,
    ): Boolean {
        val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val session = NamazScheduleStore.getActiveSession(context)
        val dndOk = hasDndAccess(context)

        try {
            val restorePolicy = session?.restorePolicy ?: "always_normal"

            if (restorePolicy == "always_normal") {
                if (dndOk && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_ALL)
                }
                audioManager.ringerMode = AudioManager.RINGER_MODE_NORMAL

                val maxRing = audioManager.getStreamMaxVolume(AudioManager.STREAM_RING)
                val targetRing = if (session != null && session.prevRingVolume > 0) {
                    session.prevRingVolume
                } else {
                    ceil(maxRing * 0.7).toInt().coerceAtLeast(1)
                }
                audioManager.setStreamVolume(AudioManager.STREAM_RING, targetRing, 0)

                val maxNotif = audioManager.getStreamMaxVolume(AudioManager.STREAM_NOTIFICATION)
                val targetNotif = if (session != null && session.prevNotificationVolume > 0) {
                    session.prevNotificationVolume
                } else {
                    ceil(maxNotif * 0.6).toInt().coerceAtLeast(1)
                }
                audioManager.setStreamVolume(AudioManager.STREAM_NOTIFICATION, targetNotif, 0)
            } else if (session != null) {
                if (dndOk && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    nm.setInterruptionFilter(session.prevInterruptionFilter)
                }
                if (dndOk || session.prevRingerMode != AudioManager.RINGER_MODE_SILENT) {
                    audioManager.ringerMode = session.prevRingerMode
                }
                if (session.prevRingerMode == AudioManager.RINGER_MODE_NORMAL) {
                    audioManager.setStreamVolume(AudioManager.STREAM_RING, session.prevRingVolume, 0)
                    audioManager.setStreamVolume(
                        AudioManager.STREAM_NOTIFICATION,
                        session.prevNotificationVolume,
                        0,
                    )
                }
            } else {
                if (dndOk && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_ALL)
                }
                audioManager.ringerMode = AudioManager.RINGER_MODE_NORMAL
            }

            if (session != null && session.muteMedia) {
                audioManager.setStreamVolume(AudioManager.STREAM_MUSIC, session.prevMediaVolume, 0)
            }
        } catch (_: SecurityException) {
            // Continue clearing session so UI stays consistent
        } catch (_: Exception) {
            // Ignore device-specific AudioManager quirks
        }

        val label = session?.label ?: "Namaz"
        NamazScheduleStore.saveActiveSession(context, null)
        cancelActiveNotification(context)

        if (notify) {
            postRestoredNotification(context, reason ?: "Sound restored after $label")
        }
        return true
    }

    private fun postActiveNotification(context: Context, session: ActiveSessionData) {
        try {
            ensureChannel(context)
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val timeText = DateFormat.getTimeFormat(context).format(Date(session.endMs))

            val openIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val openPending = PendingIntent.getActivity(
                context,
                4201,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
            )

            val restoreIntent = Intent(context, NamazAlarmReceiver::class.java).apply {
                action = NamazAlarmReceiver.ACTION_MANUAL_RESTORE
            }
            val restorePending = PendingIntent.getBroadcast(
                context,
                4202,
                restoreIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
            )

            val modeLabel = when (session.mode) {
                "vibrate" -> "Vibrate"
                "dnd" -> "Do Not Disturb"
                else -> "Silent"
            }

            val title = if (session.isTest) {
                "Test: $modeLabel active"
            } else {
                "$modeLabel for ${session.label}"
            }

            val body = "Sound returns automatically at $timeText"

            val notification = NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(android.R.drawable.ic_lock_silent_mode)
                .setContentTitle(title)
                .setContentText(body)
                .setOngoing(true)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setCategory(NotificationCompat.CATEGORY_STATUS)
                .setContentIntent(openPending)
                .addAction(0, "Restore Sound Now", restorePending)
                .build()

            nm.notify(NOTIF_ACTIVE_ID, notification)
            nm.cancel(NOTIF_RESTORED_ID)
        } catch (_: SecurityException) {
            // POST_NOTIFICATIONS denied on Android 13+
        }
    }

    private fun cancelActiveNotification(context: Context) {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.cancel(NOTIF_ACTIVE_ID)
    }

    private fun postRestoredNotification(context: Context, message: String) {
        try {
            ensureChannel(context)
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val openIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val openPending = PendingIntent.getActivity(
                context,
                4203,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
            )

            val notification = NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(android.R.drawable.ic_lock_silent_mode_off)
                .setContentTitle("NamazSilent")
                .setContentText(message)
                .setAutoCancel(true)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setContentIntent(openPending)
                .build()

            nm.notify(NOTIF_RESTORED_ID, notification)
        } catch (_: SecurityException) {
            // Ignore when notification permission not granted
        }
    }
}
