# NamazSilent

An offline-first React Native Android app that automatically switches your phone to **Silent / Vibrate / Do Not Disturb** when each namaz (prayer) time begins, keeps it silent for your configured duration (default **16 minutes**, **45 minutes** for Friday Jumu'ah), and automatically restores sound afterward.

## Download APK

- **[Download NamazSilent-v1.0.0.apk (6.9 MB, arm64-v8a)](https://github.com/shaik210/NamazSilent/raw/downloads/NamazSilent-v1.0.0.apk)**

## Key MVP Features

- **100% Offline Prayer Calculation** — Uses the `adhan` library on-device with no internet permission, accounts, or servers.
- **30-Day Native Android Scheduling** — Precomputes 30 days of silent windows and schedules them via native Kotlin `AlarmManager.setExactAndAllowWhileIdle()`, so it works even when the app is closed, killed, or after phone restarts (`BOOT_COMPLETED`).
- **Audio & Restore Modes** — Choose `Silent`, `Vibrate`, or `DND`; optionally mute media volume during prayer; choose `Always Sound On` or `Restore Previous`.
- **Friday Jumu'ah Override** — Separate offset and duration for Friday prayers (defaults: `+15m` after Dhuhr Azan, `45m` silent).
- **Per-Prayer Fine-Tuning** — Toggle individual prayers, set Jama'at start offsets (`-10m` to `+45m`), and customize silent length (`5m` to `90m`).
- **Location Options** — On-device GPS detection, searchable offline city presets (India & global), or manual coordinates.
- **Calculation Settings** — Defaults to `Karachi (UIS)` + `Hanafi` (easily switchable to MWL, Umm al-Qura, ISNA, Dubai, Singapore, Egyptian, Qatar, Kuwait, or Shafi).
- **Built-in Test Cycle** — Run a 15-second live Silent → Auto-Restore test from the Today or Setup tab.
- **Permissions Health Check** — Guided setup for DND Access, Exact Alarms (Android 12+), Notifications (Android 13+), and Unrestricted Battery (for Xiaomi, Samsung, Oppo, Vivo, Realme, OnePlus).

## Project Structure

```
src/
  prayer/
    types.ts           # Types, method metadata, defaults
    cities.ts          # Offline city presets
    calculator.ts      # adhan calculator & 30-day window generator
    format.ts          # Time, countdown, date formatting helpers
  native/
    NamazSilentBridge.ts
  components/
    StatusHero.tsx     # Live Silent / Next Prayer countdown card
    PrayerRow.tsx      # Daily prayer row with silent window & toggle
    StepperRow.tsx
    ToggleSwitch.tsx
  screens/
    HomeScreen.tsx     # Today tab
    ScheduleScreen.tsx # Schedule & Audio tab
    SetupScreen.tsx    # Permissions, Location & Method tab
android/app/src/main/java/com/namazsilent/silent/
  NamazScheduleStore.kt
  AudioModeHelper.kt
  NamazAlarmScheduler.kt
  NamazAlarmReceiver.kt
  NamazBootReceiver.kt
  NamazSilentModule.kt
  NamazSilentPackage.kt
```

## Development & Tests

```bash
npm install
npx tsc --noEmit
npm test -- --watchAll=false
```

## Building the Release APK

The release build targets modern `arm64-v8a` phones with R8 code/resource shrinking and compressed native libraries (`~6.9 MB`). To also include older 32-bit phones, pass `-PreactNativeArchitectures=armeabi-v7a,arm64-v8a`. Signing credentials are read from `android/keystore.properties` (gitignored).

```bash
cd android
./gradlew assembleRelease
```

The installable APK is generated at:

```
android/app/build/outputs/apk/release/app-release.apk
```

### Creating Your Own Release Keystore (Keep Backed Up!)

To ensure future APK updates install cleanly over older versions:

```bash
keytool -genkeypair -v -storetype PKCS12 \
  -keystore android/app/namazsilent-release.keystore \
  -alias namazsilent \
  -keyalg RSA -keysize 2048 -validity 10000
```

Then create `android/keystore.properties`:

```properties
storeFile=namazsilent-release.keystore
storePassword=YOUR_STORE_PASSWORD
keyAlias=namazsilent
keyPassword=YOUR_KEY_PASSWORD
```

## Installing on Android

1. Transfer or download `app-release.apk` onto your Android phone.
2. Tap the APK to install (allow *"Install unknown apps"* if prompted once).
3. Open **NamazSilent → Setup** and grant:
   - **Do Not Disturb / Silent Access** (required)
   - **Exact Alarms** (required on Android 12+)
   - **Notifications** (recommended for the quick *"Restore Sound Now"* button)
   - **Unrestricted Battery** (recommended on Xiaomi/MIUI, Samsung, OnePlus, Oppo, Vivo, Realme)
4. Tap **Run 15-Second Silent → Restore Test** to confirm your phone switches to silent and restores sound automatically.
