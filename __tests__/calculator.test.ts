import {
  calculateDayWindows,
  findActiveWindow,
  findNextUpcomingWindow,
  generateScheduleWindows,
} from '../src/prayer/calculator';
import {formatClock, formatCountdown, formatSignedMinutes} from '../src/prayer/format';
import {DEFAULT_SETTINGS} from '../src/prayer/types';

describe('prayer calculator', () => {
  test('generates 5 chronological prayer windows for a normal day', () => {
    // Monday, Dec 28, 2026
    const day = new Date(2026, 11, 28);
    const windows = calculateDayWindows(day, DEFAULT_SETTINGS);

    expect(windows).toHaveLength(5);
    expect(windows.map(w => w.prayer)).toEqual([
      'fajr',
      'dhuhr',
      'asr',
      'maghrib',
      'isha',
    ]);

    for (let i = 0; i < windows.length; i++) {
      expect(windows[i].endMs - windows[i].startMs).toBe(16 * 60 * 1000);
      expect(windows[i].isJumuah).toBe(false);
      if (i > 0) {
        expect(windows[i].azanMs).toBeGreaterThan(windows[i - 1].azanMs);
      }
    }
  });

  test('applies Jumuah override on Fridays', () => {
    // Friday, Dec 25, 2026
    const friday = new Date(2026, 11, 25);
    const windows = calculateDayWindows(friday, DEFAULT_SETTINGS);
    const jumuah = windows.find(w => w.prayer === 'dhuhr')!;

    expect(jumuah.isJumuah).toBe(true);
    expect(jumuah.label).toBe("Jumu'ah");
    expect(jumuah.startMs - jumuah.azanMs).toBe(15 * 60 * 1000);
    expect(jumuah.endMs - jumuah.startMs).toBe(45 * 60 * 1000);
  });

  test('applies custom Jamaat offset and duration per prayer', () => {
    const day = new Date(2026, 11, 28);
    const custom = {
      ...DEFAULT_SETTINGS,
      prayers: {
        ...DEFAULT_SETTINGS.prayers,
        maghrib: {enabled: true, offsetMinutes: 5, durationMinutes: 20},
      },
    };
    const windows = calculateDayWindows(day, custom);
    const maghrib = windows.find(w => w.prayer === 'maghrib')!;
    expect(maghrib.startMs - maghrib.azanMs).toBe(5 * 60 * 1000);
    expect(maghrib.endMs - maghrib.startMs).toBe(20 * 60 * 1000);
  });

  test('generates 30 days of offline windows and finds active/next correctly', () => {
    const start = new Date(2026, 11, 27);
    const all = generateScheduleWindows(DEFAULT_SETTINGS, start, 30);
    expect(all).toHaveLength(150);

    const first = all[0];
    expect(findActiveWindow(all, first.startMs + 60_000)?.id).toBe(first.id);
    expect(findActiveWindow(all, first.endMs + 1000)).toBeNull();
    expect(findNextUpcomingWindow(all, first.startMs - 60_000)?.id).toBe(
      first.id,
    );
    expect(findNextUpcomingWindow(all, first.startMs + 1000)?.id).toBe(
      all[1].id,
    );
  });

  test('respects master autoEnabled switch', () => {
    const windows = calculateDayWindows(new Date(2026, 11, 28), {
      ...DEFAULT_SETTINGS,
      autoEnabled: false,
    });
    expect(windows.every(w => !w.enabled)).toBe(true);
  });

  test('computes valid start and end times for all 5 prayers and reflects Jurisdiction', () => {
    const day = new Date(2026, 11, 28);
    const hanafi = calculateDayWindows(day, {
      ...DEFAULT_SETTINGS,
      madhab: 'hanafi',
    });
    const shafi = calculateDayWindows(day, {
      ...DEFAULT_SETTINGS,
      madhab: 'shafi',
    });

    for (const w of hanafi) {
      expect(w.prayerEndMs).toBeGreaterThan(w.prayerStartMs);
    }
    const fajr = hanafi.find(w => w.prayer === 'fajr')!;
    const dhuhr = hanafi.find(w => w.prayer === 'dhuhr')!;
    const asr = hanafi.find(w => w.prayer === 'asr')!;
    const maghrib = hanafi.find(w => w.prayer === 'maghrib')!;
    expect(fajr.prayerEndMs).toBe(fajr.sunriseMs);
    expect(dhuhr.prayerEndMs).toBe(asr.prayerStartMs);
    expect(asr.prayerEndMs).toBe(maghrib.prayerStartMs);
    // Hanafi Asr is later than Shafi Asr
    expect(asr.prayerStartMs).toBeGreaterThan(
      shafi.find(w => w.prayer === 'asr')!.prayerStartMs,
    );
  });
});

describe('format helpers', () => {
  test('formats 12h and 24h times properly', () => {
    const ms = new Date(2026, 11, 27, 13, 5).getTime();
    expect(formatClock(ms, false)).toBe('1:05 PM');
    expect(formatClock(ms, true)).toBe('13:05');
  });

  test('formats countdowns cleanly', () => {
    const now = 1_000_000;
    expect(formatCountdown(now + 95_000, now)).toBe('01:35');
    expect(formatCountdown(now + 7500_000, now)).toBe('2h 05m');
  });

  test('formats signed minute offsets', () => {
    expect(formatSignedMinutes(0)).toBe('At Azan');
    expect(formatSignedMinutes(15)).toBe('+15m');
    expect(formatSignedMinutes(-5)).toBe('-5m');
  });
});
