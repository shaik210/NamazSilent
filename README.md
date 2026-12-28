# NamazSilent

An offline-first React Native Android app that automatically switches your phone to **Silent / Vibrate / Do Not Disturb** when each namaz (prayer) time begins, keeps it silent for your configured duration (default **16 minutes**, **45 minutes** for Friday Jumu'ah), and automatically restores sound afterward.

## Download APK

- **[Download NamazSilent-v1.1.0.apk (arm64-v8a)](https://github.com/shaik210/NamazSilent/raw/downloads/NamazSilent-v1.1.0.apk)** — Latest (Redesigned Home, Daily Quran & Hadith, Reflect Library, Drill-down Settings)
- Previous: [NamazSilent-v1.0.0.apk](https://github.com/shaik210/NamazSilent/raw/downloads/NamazSilent-v1.0.0.apk)

## Key Features

- **Calm Home Screen** — Clean next-prayer countdown (plus live silent countdown when active), Hijri + Gregorian date, **Daily Quran Ayah** & **Daily Hadith** reflection cards (with `Save`, `Share`, `Another`), and a clutter-free read-only daily prayer timetable.
- **Reflect Tab** — Browse 28 curated offline Quran verses and authentic Hadiths filtered by type (`All` / `Quran` / `Hadith` / `Saved`) and topic (`Prayer` / `Peace` / `Gratitude` / `Character`). Features Surah Al-Jumu'ah automatically on Fridays.
- **Organized Settings Hub** — All configuration moved out of Home into clean drill-down sections:
  - *Quick Controls*: Master auto-silent toggle, `Silence Now`, `Pause Today`, `Test 15s`.
  - *Prayer Rules & Jumu'ah*: Per-prayer enable, Jama'at offset (`-10m` to `+45m`), silent duration (`5m` to `90m`), Friday Jumu'ah override.
  - *Audio & Restore*: `Silent` / `Vibrate` / `DND`, `Always Sound On` vs. `Restore Previous`, media mute, quiet notifications, 24-hour clock.
  - *Location & Calculation*: On-device GPS, searchable offline cities, manual coordinates, calculation method (`Karachi` default), `Hanafi` / `Shafi`, ± Azan clock fine-tuning.
  - *Permissions & Reliability*: Live Android health check for DND Access, Exact Alarms, Notifications, and Unrestricted Battery.
- **100% Offline & Private** — Uses `adhan` and native Kotlin `AlarmManager.setExactAndAllowWhileIdle()` with 30-day precomputed schedules, reboot recovery (`BOOT_COMPLETED`), and **zero `INTERNET` permission**.

## Development & Tests

```bash
npm install
npx tsc --noEmit
npm run lint
npm test -- --watchAll=false
```

## Building the Release APK

The release build targets modern `arm64-v8a` phones with R8 code/resource shrinking and compressed native libraries (`~6.9 MB`). To also include older 32-bit phones, pass `-PreactNativeArchitectures=armeabi-v7a,arm64-v8a`. Signing credentials are read from `android/keystore.properties` (gitignored).

```bash
cd android
./gradlew assembleRelease
```

Output: `android/app/build/outputs/apk/release/app-release.apk`

## Installing on Android

1. Tap the download link above on your Android phone and open the `.apk` (allow *"Install unknown apps"* once if prompted).
2. Open **NamazSilent → Settings → Permissions & Reliability** and grant:
   - **Do Not Disturb / Silent Access** (required)
   - **Exact Alarms** (required on Android 12+)
   - **Notifications** (recommended for the *"Restore Sound Now"* button)
   - **Unrestricted Battery** (recommended on Xiaomi, Samsung, OnePlus, Oppo, Vivo, Realme)
3. Tap **Run 15-Second Silent → Restore Test** to verify your phone switches to silent and restores sound automatically.
