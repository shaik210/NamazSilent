package com.namazsilent.silent

import android.Manifest
import android.annotation.SuppressLint
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.provider.Settings
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import org.json.JSONObject

class NamazSilentModule(
    private val reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "NamazSilent"

    @ReactMethod
    fun getSettingsJson(promise: Promise) {
        try {
            promise.resolve(NamazScheduleStore.getSettingsJson(reactContext))
        } catch (e: Exception) {
            promise.reject("SETTINGS_READ_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun saveSettingsJson(json: String, promise: Promise) {
        try {
            NamazScheduleStore.saveSettingsJson(reactContext, json)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("SETTINGS_SAVE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun syncSchedule(windowsJson: String, pausedUntilMs: Double, promise: Promise) {
        try {
            NamazScheduleStore.saveWindowsJson(reactContext, windowsJson)
            NamazScheduleStore.setPausedUntilMs(reactContext, pausedUntilMs.toLong())
            NamazAlarmScheduler.reconcileAndSchedule(reactContext)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("SYNC_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun getPermissions(promise: Promise) {
        try {
            promise.resolve(buildPermissionsJson().toString())
        } catch (e: Exception) {
            promise.reject("PERMISSIONS_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun getStatus(promise: Promise) {
        try {
            val audioManager =
                reactContext.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            val nm =
                reactContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

            val activeSession = NamazScheduleStore.getActiveSession(reactContext)
            val now = System.currentTimeMillis()
            if (activeSession != null && now >= activeSession.endMs) {
                AudioModeHelper.restoreSound(reactContext, notify = true)
                NamazAlarmScheduler.reconcileAndSchedule(reactContext)
            }

            val currentSession = NamazScheduleStore.getActiveSession(reactContext)
            val interruptionFilter = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                nm.currentInterruptionFilter
            } else {
                NotificationManager.INTERRUPTION_FILTER_ALL
            }

            val result = JSONObject().apply {
                put("ringerMode", AudioModeHelper.ringerModeName(audioManager.ringerMode))
                put("interruptionFilter", interruptionFilter)
                put("ringVolume", audioManager.getStreamVolume(AudioManager.STREAM_RING))
                put("maxRingVolume", audioManager.getStreamMaxVolume(AudioManager.STREAM_RING))
                put("mediaVolume", audioManager.getStreamVolume(AudioManager.STREAM_MUSIC))
                put("maxMediaVolume", audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC))
                put("activeSession", currentSession?.toJson() ?: JSONObject.NULL)
                put("pausedUntilMs", NamazScheduleStore.getPausedUntilMs(reactContext))
                put(
                    "nextTransition",
                    NamazScheduleStore.getNextTransitionJson(reactContext) ?: JSONObject.NULL,
                )
                put("scheduledWindowCount", NamazScheduleStore.getWindows(reactContext).count { it.enabled })
                put("permissions", buildPermissionsJson())
            }
            promise.resolve(result.toString())
        } catch (e: Exception) {
            promise.reject("STATUS_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun silenceNow(
        durationMinutes: Double,
        mode: String,
        muteMedia: Boolean,
        restorePolicy: String,
        label: String,
        promise: Promise,
    ) {
        try {
            val durMs = (durationMinutes.coerceAtLeast(1.0) * 60_000.0).toLong()
            val endMs = System.currentTimeMillis() + durMs
            val ok = AudioModeHelper.activateSilence(
                context = reactContext,
                prayer = "manual",
                label = label.ifBlank { "Manual Silent" },
                endMs = endMs,
                mode = mode,
                muteMedia = muteMedia,
                restorePolicy = restorePolicy,
                notify = true,
                isTest = false,
            )
            if (ok) {
                NamazAlarmScheduler.scheduleEndOnly(
                    reactContext,
                    endMs,
                    label.ifBlank { "Manual Silent" },
                    "manual",
                )
            }
            promise.resolve(ok)
        } catch (e: Exception) {
            promise.reject("SILENCE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun testCycle(
        seconds: Double,
        mode: String,
        muteMedia: Boolean,
        restorePolicy: String,
        promise: Promise,
    ) {
        try {
            val durMs = (seconds.coerceIn(5.0, 120.0) * 1000.0).toLong()
            val endMs = System.currentTimeMillis() + durMs
            val ok = AudioModeHelper.activateSilence(
                context = reactContext,
                prayer = "test",
                label = "Test Cycle",
                endMs = endMs,
                mode = mode,
                muteMedia = muteMedia,
                restorePolicy = restorePolicy,
                notify = true,
                isTest = true,
            )
            if (ok) {
                NamazAlarmScheduler.scheduleEndOnly(reactContext, endMs, "Test Cycle", "test")
            }
            promise.resolve(ok)
        } catch (e: Exception) {
            promise.reject("TEST_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun restoreNow(promise: Promise) {
        try {
            val ok = AudioModeHelper.restoreSound(reactContext, notify = false)
            NamazAlarmScheduler.reconcileAndSchedule(reactContext)
            promise.resolve(ok)
        } catch (e: Exception) {
            promise.reject("RESTORE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun pauseUntil(timestampMs: Double, promise: Promise) {
        try {
            NamazScheduleStore.setPausedUntilMs(reactContext, timestampMs.toLong())
            NamazAlarmScheduler.reconcileAndSchedule(reactContext)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("PAUSE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun openDndSettings(promise: Promise) {
        val intent = Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS)
        promise.resolve(launchIntent(intent))
    }

    @ReactMethod
    fun openExactAlarmSettings(promise: Promise) {
        val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
                data = Uri.parse("package:${reactContext.packageName}")
            }
        } else {
            Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                data = Uri.parse("package:${reactContext.packageName}")
            }
        }
        promise.resolve(launchIntent(intent))
    }

    @ReactMethod
    fun openNotificationSettings(promise: Promise) {
        val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).apply {
                putExtra(Settings.EXTRA_APP_PACKAGE, reactContext.packageName)
            }
        } else {
            Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                data = Uri.parse("package:${reactContext.packageName}")
            }
        }
        promise.resolve(launchIntent(intent))
    }

    @ReactMethod
    fun openBatteryOptimizationSettings(promise: Promise) {
        val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
                data = Uri.parse("package:${reactContext.packageName}")
            }
        } else {
            Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                data = Uri.parse("package:${reactContext.packageName}")
            }
        }
        val launched = launchIntent(intent)
        if (!launched && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            promise.resolve(launchIntent(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)))
        } else {
            promise.resolve(launched)
        }
    }

    @ReactMethod
    fun openLocationSettings(promise: Promise) {
        promise.resolve(launchIntent(Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS)))
    }

    @SuppressLint("MissingPermission")
    @ReactMethod
    fun getCurrentLocation(promise: Promise) {
        val hasCoarse = ContextCompat.checkSelfPermission(
            reactContext,
            Manifest.permission.ACCESS_COARSE_LOCATION,
        ) == PackageManager.PERMISSION_GRANTED
        val hasFine = ContextCompat.checkSelfPermission(
            reactContext,
            Manifest.permission.ACCESS_FINE_LOCATION,
        ) == PackageManager.PERMISSION_GRANTED

        if (!hasCoarse && !hasFine) {
            promise.reject("LOCATION_DENIED", "Location permission is not granted.")
            return
        }

        try {
            val lm = reactContext.getSystemService(Context.LOCATION_SERVICE) as LocationManager
            val providers = listOf(
                LocationManager.NETWORK_PROVIDER,
                LocationManager.GPS_PROVIDER,
                LocationManager.PASSIVE_PROVIDER,
            )

            var bestLast: Location? = null
            for (provider in providers) {
                if (lm.allProviders.contains(provider)) {
                    val loc = lm.getLastKnownLocation(provider)
                    if (loc != null && (bestLast == null || loc.time > bestLast.time)) {
                        bestLast = loc
                    }
                }
            }

            if (bestLast != null) {
                promise.resolve(locationMap(bestLast))
                return
            }

            val activeProvider = when {
                lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER) ->
                    LocationManager.NETWORK_PROVIDER
                lm.isProviderEnabled(LocationManager.GPS_PROVIDER) ->
                    LocationManager.GPS_PROVIDER
                else -> null
            }

            if (activeProvider == null) {
                promise.reject("LOCATION_DISABLED", "Please turn on device Location/GPS or choose a city.")
                return
            }

            val handler = Handler(Looper.getMainLooper())
            var settled = false
            val listener = object : LocationListener {
                override fun onLocationChanged(location: Location) {
                    if (!settled) {
                        settled = true
                        try {
                            lm.removeUpdates(this)
                        } catch (_: Exception) {
                        }
                        promise.resolve(locationMap(location))
                    }
                }

                @Deprecated("Deprecated in API 29")
                override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
                override fun onProviderEnabled(provider: String) {}
                override fun onProviderDisabled(provider: String) {}
            }

            handler.post {
                try {
                    lm.requestLocationUpdates(activeProvider, 0L, 0f, listener, Looper.getMainLooper())
                    handler.postDelayed({
                        if (!settled) {
                            settled = true
                            try {
                                lm.removeUpdates(listener)
                            } catch (_: Exception) {
                            }
                            promise.reject(
                                "LOCATION_TIMEOUT",
                                "Could not get a GPS fix right now. Try selecting a city from the list.",
                            )
                        }
                    }, 10_000L)
                } catch (e: Exception) {
                    if (!settled) {
                        settled = true
                        promise.reject("LOCATION_ERROR", e.message, e)
                    }
                }
            }
        } catch (e: Exception) {
            promise.reject("LOCATION_ERROR", e.message, e)
        }
    }

    private fun locationMap(location: Location) = Arguments.createMap().apply {
        putDouble("latitude", location.latitude)
        putDouble("longitude", location.longitude)
        putString("provider", location.provider ?: "unknown")
    }

    private fun buildPermissionsJson(): JSONObject {
        val pm = reactContext.getSystemService(Context.POWER_SERVICE) as PowerManager
        val batteryIgnoring = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            pm.isIgnoringBatteryOptimizations(reactContext.packageName)
        } else {
            true
        }
        val notificationsOk = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(
                reactContext,
                Manifest.permission.POST_NOTIFICATIONS,
            ) == PackageManager.PERMISSION_GRANTED &&
                NotificationManagerCompat.from(reactContext).areNotificationsEnabled()
        } else {
            NotificationManagerCompat.from(reactContext).areNotificationsEnabled()
        }
        val locationOk = ContextCompat.checkSelfPermission(
            reactContext,
            Manifest.permission.ACCESS_COARSE_LOCATION,
        ) == PackageManager.PERMISSION_GRANTED ||
            ContextCompat.checkSelfPermission(
                reactContext,
                Manifest.permission.ACCESS_FINE_LOCATION,
            ) == PackageManager.PERMISSION_GRANTED

        return JSONObject().apply {
            put("dndAccess", AudioModeHelper.hasDndAccess(reactContext))
            put("exactAlarm", NamazAlarmScheduler.canScheduleExactAlarms(reactContext))
            put("notifications", notificationsOk)
            put("batteryOptimized", batteryIgnoring)
            put("location", locationOk)
            put("androidVersion", Build.VERSION.SDK_INT)
        }
    }

    private fun launchIntent(intent: Intent): Boolean {
        return try {
            val activity = reactContext.currentActivity
            if (activity != null) {
                activity.startActivity(intent)
            } else {
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                reactContext.startActivity(intent)
            }
            true
        } catch (_: Exception) {
            false
        }
    }
}
