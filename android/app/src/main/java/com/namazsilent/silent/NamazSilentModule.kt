package com.namazsilent.silent

import android.Manifest
import android.annotation.SuppressLint
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.hardware.GeomagneticField
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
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
import com.facebook.react.modules.core.DeviceEventManagerModule
import org.json.JSONArray
import org.json.JSONObject

class NamazSilentModule(
    private val reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext), SensorEventListener {

    private var sensorManager: SensorManager? = null
    private var compassRunning = false
    private var compassUsingRotationVector = false
    private var declinationDeg = 0f
    private var lastEmitMs = 0L
    private var lastAccuracy = SensorManager.SENSOR_STATUS_ACCURACY_HIGH

    private val gravityReading = FloatArray(3)
    private var hasGravity = false
    private val magneticReading = FloatArray(3)
    private var hasMagnetic = false

    @Volatile
    private var quranCache: JSONArray? = null

    override fun getName(): String = "NamazSilent"

    @ReactMethod
    fun getSurah(surahNumber: Int, promise: Promise) {
        if (surahNumber < 1 || surahNumber > 114) {
            promise.reject("INVALID_SURAH", "Surah number must be between 1 and 114.")
            return
        }
        Thread {
            try {
                var arr = quranCache
                if (arr == null) {
                    synchronized(this) {
                        arr = quranCache
                        if (arr == null) {
                            reactContext.assets.open("quran.json").bufferedReader(Charsets.UTF_8).use { reader ->
                                arr = JSONArray(reader.readText())
                            }
                            quranCache = arr
                        }
                    }
                }
                val surah = arr!!.getJSONObject(surahNumber - 1)
                promise.resolve(surah.toString())
            } catch (e: Exception) {
                promise.reject("QURAN_READ_ERROR", e.message, e)
            }
        }.start()
    }

    @ReactMethod
    fun addListener(eventName: String) {
        // Required for React Native NativeEventEmitter
    }

    @ReactMethod
    fun removeListeners(count: Int) {
        // Required for React Native NativeEventEmitter
    }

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
    fun syncReminders(remindersJson: String, promise: Promise) {
        try {
            NamazScheduleStore.saveRemindersJson(reactContext, remindersJson)
            NamazAlarmScheduler.scheduleNextReminder(reactContext)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("REMINDER_SYNC_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun testSehriAlarm(promise: Promise) {
        try {
            AudioModeHelper.triggerSehriAlarm(
                reactContext,
                "Test Sehri Alarm",
                "Tap Stop Alarm to silence. In Ramadan this rings before Fajr.",
            )
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("ALARM_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun stopSehriAlarm(promise: Promise) {
        try {
            AudioModeHelper.stopSehriAlarm(reactContext)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("ALARM_STOP_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun triggerHaptic(style: String) {
        AudioModeHelper.triggerHaptic(reactContext, style)
    }

    @ReactMethod
    fun isCompassAvailable(promise: Promise) {
        try {
            val sm = reactContext.getSystemService(Context.SENSOR_SERVICE) as SensorManager
            val rot = sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)
            val accel = sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
            val mag = sm.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD)
            val available = rot != null || (accel != null && mag != null)
            val map = Arguments.createMap().apply {
                putBoolean("available", available)
                putString(
                    "sensorType",
                    when {
                        rot != null -> "rotation_vector"
                        accel != null && mag != null -> "accel_mag"
                        else -> "none"
                    },
                )
            }
            promise.resolve(map)
        } catch (e: Exception) {
            promise.reject("COMPASS_CHECK_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun startCompass(latitude: Double, longitude: Double, promise: Promise) {
        try {
            stopCompassInternal()
            val sm = reactContext.getSystemService(Context.SENSOR_SERVICE) as SensorManager
            sensorManager = sm

            // Offline magnetic-to-true-north declination correction
            declinationDeg = try {
                GeomagneticField(
                    latitude.toFloat(),
                    longitude.toFloat(),
                    0f,
                    System.currentTimeMillis(),
                ).declination
            } catch (_: Exception) {
                0f
            }

            val rot = sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)
            if (rot != null) {
                compassUsingRotationVector = true
                compassRunning = sm.registerListener(this, rot, SensorManager.SENSOR_DELAY_GAME)
                promise.resolve(compassRunning)
                return
            }

            val accel = sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
            val mag = sm.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD)
            if (accel != null && mag != null) {
                compassUsingRotationVector = false
                hasGravity = false
                hasMagnetic = false
                val ok1 = sm.registerListener(this, accel, SensorManager.SENSOR_DELAY_GAME)
                val ok2 = sm.registerListener(this, mag, SensorManager.SENSOR_DELAY_GAME)
                compassRunning = ok1 && ok2
                promise.resolve(compassRunning)
                return
            }

            promise.resolve(false)
        } catch (e: Exception) {
            promise.reject("COMPASS_START_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun stopCompass() {
        stopCompassInternal()
    }

    private fun stopCompassInternal() {
        if (compassRunning) {
            try {
                sensorManager?.unregisterListener(this)
            } catch (_: Exception) {
            }
            compassRunning = false
        }
    }

    override fun invalidate() {
        stopCompassInternal()
        super.invalidate()
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {
        lastAccuracy = accuracy
    }

    override fun onSensorChanged(event: SensorEvent) {
        val now = System.currentTimeMillis()
        if (now - lastEmitMs < 55L) {
            return
        }

        val rotationMatrix = FloatArray(9)
        val orientation = FloatArray(3)
        var ready = false

        if (compassUsingRotationVector && event.sensor.type == Sensor.TYPE_ROTATION_VECTOR) {
            SensorManager.getRotationMatrixFromVector(rotationMatrix, event.values)
            SensorManager.getOrientation(rotationMatrix, orientation)
            ready = true
        } else if (!compassUsingRotationVector) {
            if (event.sensor.type == Sensor.TYPE_ACCELEROMETER) {
                System.arraycopy(event.values, 0, gravityReading, 0, 3)
                hasGravity = true
            } else if (event.sensor.type == Sensor.TYPE_MAGNETIC_FIELD) {
                System.arraycopy(event.values, 0, magneticReading, 0, 3)
                hasMagnetic = true
            }
            if (hasGravity && hasMagnetic) {
                ready = SensorManager.getRotationMatrix(
                    rotationMatrix,
                    null,
                    gravityReading,
                    magneticReading,
                )
                if (ready) {
                    SensorManager.getOrientation(rotationMatrix, orientation)
                }
            }
        }

        if (!ready) return

        val azimuthRad = orientation[0]
        val magneticDeg = Math.toDegrees(azimuthRad.toDouble()).toFloat()
        val trueNorthDeg = ((magneticDeg + declinationDeg) % 360f + 360f) % 360f

        lastEmitMs = now
        val payload = Arguments.createMap().apply {
            putDouble("heading", trueNorthDeg.toDouble())
            putInt("accuracy", lastAccuracy)
            putDouble("declination", declinationDeg.toDouble())
        }
        try {
            reactContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                .emit("QiblaHeading", payload)
        } catch (_: Exception) {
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
