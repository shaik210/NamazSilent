import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  Madhab,
  PrayerTimes,
} from 'adhan';
import {
  AppSettings,
  CalculationMethodId,
  MadhabId,
  PRAYER_LABELS,
  PRAYER_ORDER,
  PrayerKey,
  ReminderEvent,
  SilentWindow,
} from './types';
import {formatClock, formatDateKey} from './format';
import {getRamadanStatus} from './hijri';

const MINUTE_MS = 60 * 1000;

export function buildCalculationParameters(
  methodId: CalculationMethodId,
  madhabId: MadhabId,
  adjustments: Record<PrayerKey, number>,
): CalculationParameters {
  let params: CalculationParameters;

  switch (methodId) {
    case 'muslimWorldLeague':
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case 'isna':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'ummAlQura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'egyptian':
      params = CalculationMethod.Egyptian();
      break;
    case 'singapore':
      params = CalculationMethod.Singapore();
      break;
    case 'dubai':
      params = CalculationMethod.Dubai();
      break;
    case 'qatar':
      params = CalculationMethod.Qatar();
      break;
    case 'kuwait':
      params = CalculationMethod.Kuwait();
      break;
    case 'karachi':
    default:
      params = CalculationMethod.Karachi();
      break;
  }

  params.madhab = madhabId === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  params.adjustments.fajr = adjustments.fajr;
  params.adjustments.dhuhr = adjustments.dhuhr;
  params.adjustments.asr = adjustments.asr;
  params.adjustments.maghrib = adjustments.maghrib;
  params.adjustments.isha = adjustments.isha;
  return params;
}

function roundToMinute(ms: number): number {
  return Math.floor(ms / MINUTE_MS) * MINUTE_MS;
}

export function calculateDayWindows(
  date: Date,
  settings: AppSettings,
): SilentWindow[] {
  const localDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const nextDay = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + 1,
  );
  const coordinates = new Coordinates(
    settings.location.latitude,
    settings.location.longitude,
  );
  const params = buildCalculationParameters(
    settings.method,
    settings.madhab,
    settings.prayerAdjustments,
  );
  const prayerTimes = new PrayerTimes(coordinates, localDay, params);
  const nextPrayerTimes = new PrayerTimes(coordinates, nextDay, params);
  const dateKey = formatDateKey(localDay);
  const isFriday = localDay.getDay() === 5;
  const ramadan = getRamadanStatus(
    localDay,
    settings.hijriOffsetDays,
    settings.ramadanModeOverride,
  );

  const sunriseMs = roundToMinute(prayerTimes.sunrise.getTime());

  const timesByKey: Record<PrayerKey, Date> = {
    fajr: prayerTimes.fajr,
    dhuhr: prayerTimes.dhuhr,
    asr: prayerTimes.asr,
    maghrib: prayerTimes.maghrib,
    isha: prayerTimes.isha,
  };

  const endTimesByKey: Record<PrayerKey, number> = {
    fajr: sunriseMs,
    dhuhr: roundToMinute(prayerTimes.asr.getTime()),
    asr: roundToMinute(prayerTimes.maghrib.getTime()),
    maghrib: roundToMinute(prayerTimes.isha.getTime()),
    isha: roundToMinute(nextPrayerTimes.fajr.getTime()),
  };

  return PRAYER_ORDER.map(prayer => {
    const rule = settings.prayers[prayer];
    const isJumuah = isFriday && prayer === 'dhuhr' && settings.jumuahEnabled;
    const isTaraweeh =
      ramadan.isRamadan && prayer === 'isha' && settings.taraweehEnabled;

    const offsetMinutes = isJumuah
      ? settings.jumuahOffsetMinutes
      : isTaraweeh
      ? settings.taraweehOffsetMinutes
      : rule.offsetMinutes;
    const durationMinutes = isJumuah
      ? settings.jumuahDurationMinutes
      : isTaraweeh
      ? settings.taraweehDurationMinutes
      : rule.durationMinutes;

    const azanMs = roundToMinute(timesByKey[prayer].getTime());
    const startMs = azanMs + offsetMinutes * MINUTE_MS;
    const endMs = startMs + durationMinutes * MINUTE_MS;

    return {
      id: `${dateKey}_${prayer}`,
      prayer,
      label: isJumuah
        ? "Jumu'ah"
        : isTaraweeh
        ? 'Isha & Taraweeh'
        : PRAYER_LABELS[prayer],
      isJumuah,
      isTaraweeh,
      prayerStartMs: azanMs,
      prayerEndMs: endTimesByKey[prayer],
      sunriseMs,
      azanMs,
      startMs,
      endMs,
      enabled: settings.autoEnabled && rule.enabled,
      mode: settings.audioMode,
      muteMedia: settings.muteMedia,
      restorePolicy: settings.restorePolicy,
      notify: settings.notifyOnTransition,
    };
  });
}

export function generateScheduleWindows(
  settings: AppSettings,
  fromDate: Date = new Date(),
  days: number = 30,
): SilentWindow[] {
  const all: SilentWindow[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(
      fromDate.getFullYear(),
      fromDate.getMonth(),
      fromDate.getDate() + i,
    );
    all.push(...calculateDayWindows(d, settings));
  }
  return all;
}

/**
 * Generates precomputed 30-day reminders:
 * - Pre-prayer gentle notification (every prayer when enabled)
 * - Pre-Sehri alarm (Ramadan only when enabled)
 * - Pre-Iftar notification with dua snippet (Ramadan only when enabled)
 */
export function generateReminders(
  settings: AppSettings,
  fromDate: Date = new Date(),
  days: number = 30,
): ReminderEvent[] {
  const events: ReminderEvent[] = [];

  for (let i = 0; i < days; i++) {
    const d = new Date(
      fromDate.getFullYear(),
      fromDate.getMonth(),
      fromDate.getDate() + i,
    );
    const dateKey = formatDateKey(d);
    const dayWindows = calculateDayWindows(d, settings);
    const ramadan = getRamadanStatus(
      d,
      settings.hijriOffsetDays,
      settings.ramadanModeOverride,
    );

    if (settings.prayerReminderEnabled) {
      const leadMin = clamp(settings.prayerReminderMinutesBefore, 0, 30);
      for (const win of dayWindows) {
        const triggerAtMs = win.azanMs - leadMin * MINUTE_MS;
        const azanStr = formatClock(win.azanMs, settings.use24Hour);
        events.push({
          id: `${dateKey}_rem_${win.prayer}`,
          type: 'prayer',
          triggerAtMs,
          prayer: win.prayer,
          title:
            leadMin === 0
              ? `${win.label} time`
              : `${win.label} in ${leadMin} min`,
          body: win.enabled
            ? `Azan ${azanStr} · Phone will silence at ${formatClock(
                win.startMs,
                settings.use24Hour,
              )}`
            : `Azan at ${azanStr}`,
        });
      }
    }

    if (ramadan.isRamadan) {
      const fajr = dayWindows.find(w => w.prayer === 'fajr');
      const maghrib = dayWindows.find(w => w.prayer === 'maghrib');

      if (fajr && settings.sehriAlarmEnabled) {
        const leadMin = clamp(settings.sehriAlarmMinutesBefore, 10, 120);
        events.push({
          id: `${dateKey}_sehri`,
          type: 'sehri',
          triggerAtMs: fajr.azanMs - leadMin * MINUTE_MS,
          prayer: 'fajr',
          title: `Sehri Alarm — Ramadan Day ${ramadan.ramadanDay}`,
          body: `Sehri ends at ${formatClock(
            fajr.azanMs,
            settings.use24Hour,
          )} (${leadMin} min left).`,
        });
      }

      if (maghrib && settings.iftarNotifyEnabled) {
        const leadMin = clamp(settings.iftarNotifyMinutesBefore, 0, 45);
        events.push({
          id: `${dateKey}_iftar`,
          type: 'iftar',
          triggerAtMs: maghrib.azanMs - leadMin * MINUTE_MS,
          prayer: 'maghrib',
          title:
            leadMin === 0
              ? `Iftar Time — Ramadan Day ${ramadan.ramadanDay}`
              : `Iftar in ${leadMin} min — Day ${ramadan.ramadanDay}`,
          body: `Maghrib at ${formatClock(
            maghrib.azanMs,
            settings.use24Hour,
          )}. Make dua before breaking your fast.`,
        });
      }
    }
  }

  events.sort((a, b) => a.triggerAtMs - b.triggerAtMs);
  return events;
}

export function findNextUpcomingWindow(
  windows: SilentWindow[],
  nowMs: number,
): SilentWindow | null {
  return (
    windows.find(w => w.enabled && w.endMs > nowMs && w.startMs > nowMs) ?? null
  );
}

export function findActiveWindow(
  windows: SilentWindow[],
  nowMs: number,
): SilentWindow | null {
  return (
    windows.find(w => w.enabled && nowMs >= w.startMs && nowMs < w.endMs) ?? null
  );
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
