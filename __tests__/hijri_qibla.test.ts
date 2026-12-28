import {
  calculateDayWindows,
  generateReminders,
} from '../src/prayer/calculator';
import {
  buildHijriMonthCells,
  getRamadanStatus,
  getUpcomingIslamicEvents,
  gregorianToHijri,
  hijriToGregorian,
} from '../src/prayer/hijri';
import {
  bearingToCardinal,
  calculateDistanceToKaabaKm,
  calculateQiblaBearing,
  shortestAngleDelta,
} from '../src/prayer/qibla';
import {DEFAULT_SETTINGS} from '../src/prayer/types';

describe('Qibla math', () => {
  test('calculates accurate bearing and distance from Mumbai to Makkah', () => {
    const bearing = calculateQiblaBearing(19.076, 72.8777);
    const dist = calculateDistanceToKaabaKm(19.076, 72.8777);
    expect(bearing).toBeGreaterThan(275);
    expect(bearing).toBeLessThan(285);
    expect(bearingToCardinal(bearing)).toBe('W');
    expect(dist).toBeGreaterThan(3400);
    expect(dist).toBeLessThan(3600);
  });

  test('computes shortest signed angle delta across 360/0 wrap', () => {
    expect(shortestAngleDelta(10, 350)).toBe(20);
    expect(shortestAngleDelta(350, 10)).toBe(-20);
    expect(shortestAngleDelta(280, 280)).toBe(0);
  });
});

describe('Hijri calendar & Ramadan helpers', () => {
  test('round-trips Gregorian <-> Hijri with and without moon-sighting offset', () => {
    const sample = new Date(2026, 11, 28);
    const h = gregorianToHijri(sample, 0);
    const back = hijriToGregorian(h, 0);
    expect(back.getFullYear()).toBe(sample.getFullYear());
    expect(back.getMonth()).toBe(sample.getMonth());
    expect(back.getDate()).toBe(sample.getDate());

    const shifted = gregorianToHijri(sample, 1);
    expect(shifted.day !== h.day || shifted.month !== h.month).toBe(true);
  });

  test('builds a full 7-column Hijri month grid', () => {
    const cells = buildHijriMonthCells(1448, 9, 0, new Date(2027, 1, 10));
    expect(cells.length % 7).toBe(0);
    expect(cells.length).toBeGreaterThanOrEqual(28);
  });

  test('shows 30-day countdown banner shortly before Ramadan', () => {
    const firstRamadan = hijriToGregorian({year: 1448, month: 9, day: 1}, 0);
    const twentyDaysBefore = new Date(
      firstRamadan.getFullYear(),
      firstRamadan.getMonth(),
      firstRamadan.getDate() - 20,
    );
    const status = getRamadanStatus(twentyDaysBefore, 0, 'auto');
    expect(status.isRamadan).toBe(false);
    expect(status.daysUntilRamadan).toBe(20);
    expect(status.showCountdownBanner).toBe(true);
  });

  test('returns upcoming Islamic events chronologically', () => {
    const events = getUpcomingIslamicEvents(new Date(2026, 11, 28), 0, 5);
    expect(events.length).toBe(5);
    for (let i = 1; i < events.length; i++) {
      expect(events[i].daysAway).toBeGreaterThanOrEqual(events[i - 1].daysAway);
    }
  });
});

describe('Taraweeh & reminders generation', () => {
  test('extends Isha to Taraweeh and creates Sehri alarm + Iftar notice during Ramadan', () => {
    const ramadanDay = hijriToGregorian({year: 1448, month: 9, day: 1}, 0);
    const windows = calculateDayWindows(ramadanDay, DEFAULT_SETTINGS);
    const isha = windows.find(w => w.prayer === 'isha')!;
    expect(isha.isTaraweeh).toBe(true);
    expect(isha.label).toBe('Isha & Taraweeh');
    expect(isha.endMs - isha.startMs).toBe(75 * 60 * 1000);

    const reminders = generateReminders(DEFAULT_SETTINGS, ramadanDay, 1);
    expect(reminders.some(r => r.type === 'sehri')).toBe(true);
    expect(reminders.some(r => r.type === 'iftar')).toBe(true);
    expect(reminders.filter(r => r.type === 'prayer')).toHaveLength(5);
  });
});
