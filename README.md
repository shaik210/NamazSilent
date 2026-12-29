# NamazSilent

An offline-first React Native Android app that automatically switches your phone to **Silent / Vibrate / Do Not Disturb** during namaz times, restores sound afterward, and includes a **Qibla Compass**, **Hijri Calendar**, **Ramadan Hub**, **Daily Quran & Hadith**, and **Pre-Prayer / Sehri / Iftar alerts**.

## Download APK

- **[Download NamazSilent-v1.4.0.apk (arm64-v8a)](https://github.com/shaik210/NamazSilent/raw/downloads/NamazSilent-v1.4.0.apk)** — Latest (Complete 114-Surah Offline Quran, Hero Start–End Prayer Timings, Official Lucide Icons, Tabbed Settings, Launch Loader, Jurisdiction Picker, Settings Confirmations)
- Previous: [v1.3.0](https://github.com/shaik210/NamazSilent/raw/downloads/NamazSilent-v1.3.0.apk) · [v1.2.0](https://github.com/shaik210/NamazSilent/raw/downloads/NamazSilent-v1.2.0.apk) · [v1.1.0](https://github.com/shaik210/NamazSilent/raw/downloads/NamazSilent-v1.1.0.apk) · [v1.0.0](https://github.com/shaik210/NamazSilent/raw/downloads/NamazSilent-v1.0.0.apk)

## Key Features

- **Unified Hero Section** — Live next-prayer countdown + **all 5 prayers' Start → End times** (including Sunrise and Isha → next Fajr) right inside the emerald hero card, with jurisdiction badge and zero duplicate lists.
- **Complete Offline Quran (114 Surahs, 6,236 Ayahs)** — Arabic Uthmani script + Sahih International English translation (`623 KB` gzipped inside the APK), instant search, Continue Reading, Bismillah header, `A−/A+` Arabic font sizing, and ayah sharing.
- **Official Lucide Icons & Launch Loader** — 28 crisp official Lucide icons across every tab and card, plus a smooth deep-emerald launch loader matched to Android's native window background.
- **Tabbed Settings & Confirmations** — Instant horizontal tabs (*General | Prayers | Ramadan | Audio | Location | Access*), prominent **Jurisdiction (Madhab)** selector (`Hanafi` or `Shafi / Maliki / Hanbali`), and confirmation dialogs before resetting defaults, disabling auto-silent, changing jurisdiction, changing method, or overwriting all prayer durations.
- **Instant Feedback Banner** — Floating bottom toast confirming every change (*“Settings saved”*, *“Applied 16 min to all 5 prayers · Undo”*, *“Saved to Reflect”*) with optional subtle haptics.
- **Dedicated Qibla Compass Tab** — 100% offline great-circle bearing + native Android `SensorManager` with `GeomagneticField` true-north declination correction, alignment haptic buzz, calibration prompt, and no-sensor fallback.
- **Islamic (Hijri) Calendar & Ramadan Hub** — Interactive monthly Hijri calendar grid (bijective tabular Islamic algorithm + `-2..+2` day moon-sighting offset), upcoming Islamic dates, **30-day Roza (Fast) Tracker**, **30-day Quran Juz Tracker**, and **Essential Ramadan Duas** (Sehri, Iftar, Laylatul Qadr).
- **Pre-Prayer, Sehri & Iftar Alerts** — Gentle pre-prayer notifications before every daily prayer, **Sehri wake-up alarm** (plays alarm audio via `USAGE_ALARM` with a **Stop Alarm** button), **pre-Iftar notifications**, and **Taraweeh** automatic Isha silent override.
- **Reflect Tab** — Browse 28 curated offline Quran verses & authentic Hadiths filtered by type and topic with saved bookmarks.
- **Organized Settings Hub** — Drill-down sections for *Prayer Rules & Jumu’ah*, *Ramadan, Alarms & Reminders*, *Audio & Restore*, *Location & Calculation*, and *Permissions & Reliability*.
- **100% Offline & Private** — Precomputed 30-day schedules & reminders using `AlarmManager.setExactAndAllowWhileIdle()`, reboot recovery (`BOOT_COMPLETED`), and **zero `INTERNET` permission**.

## Development & Tests

```bash
npm install
npx tsc --noEmit
npm run lint
npm test -- --watchAll=false
```

## Building the Release APK

Targets modern `arm64-v8a` phones with R8 shrinking and compressed native libraries (`~6.9 MB`). For older 32-bit devices, pass `-PreactNativeArchitectures=armeabi-v7a,arm64-v8a`.

```bash
cd android
./gradlew assembleRelease
```

Output: `android/app/build/outputs/apk/release/app-release.apk`
