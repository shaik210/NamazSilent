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
  SilentWindow,
} from './types';
import {formatDateKey} from './format';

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

/**
 * Truncates a timestamp down to the exact minute boundary so start/end alarms
 * match what is displayed on screen cleanly.
 */
function roundToMinute(ms: number): number {
  return Math.floor(ms / MINUTE_MS) * MINUTE_MS;
}

export function calculateDayWindows(
  date: Date,
  settings: AppSettings,
): SilentWindow[] {
  const localDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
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
  const dateKey = formatDateKey(localDay);
  const isFriday = localDay.getDay() === 5;

  const timesByKey: Record<PrayerKey, Date> = {
    fajr: prayerTimes.fajr,
    dhuhr: prayerTimes.dhuhr,
    asr: prayerTimes.asr,
    maghrib: prayerTimes.maghrib,
    isha: prayerTimes.isha,
  };

  return PRAYER_ORDER.map(prayer => {
    const rule = settings.prayers[prayer];
    const isJumuah = isFriday && prayer === 'dhuhr' && settings.jumuahEnabled;
    const offsetMinutes = isJumuah
      ? settings.jumuahOffsetMinutes
      : rule.offsetMinutes;
    const durationMinutes = isJumuah
      ? settings.jumuahDurationMinutes
      : rule.durationMinutes;

    const azanMs = roundToMinute(timesByKey[prayer].getTime());
    const startMs = azanMs + offsetMinutes * MINUTE_MS;
    const endMs = startMs + durationMinutes * MINUTE_MS;

    return {
      id: `${dateKey}_${prayer}`,
      prayer,
      label: isJumuah ? "Jumu'ah" : PRAYER_LABELS[prayer],
      isJumuah,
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

/**
 * Generates precomputed silent windows for the next `days` days (default 30)
 * so the native Android AlarmManager can operate fully offline without booting JS.
 */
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
