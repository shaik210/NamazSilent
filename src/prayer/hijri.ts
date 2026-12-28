export interface HijriDate {
  year: number;
  /** 1-based Hijri month (1 = Muharram, 9 = Ramadan, 12 = Dhul Hijjah). */
  month: number;
  /** 1-based Hijri day (1..30). */
  day: number;
}

export interface HijriEvent {
  month: number;
  day: number;
  title: string;
  subtitle: string;
  kind: 'major' | 'ramadan' | 'observance';
}

export interface HijriCalendarCell {
  gregorianDate: Date;
  gregorianKey: string;
  hijri: HijriDate;
  inMonth: boolean;
  isToday: boolean;
  event: HijriEvent | null;
}

export const HIJRI_MONTH_NAMES: string[] = [
  'Muharram',
  'Safar',
  'Rabi’ al-Awwal',
  'Rabi’ al-Thani',
  'Jumada al-Ula',
  'Jumada al-Thani',
  'Rajab',
  'Sha’ban',
  'Ramadan',
  'Shawwal',
  'Dhul Qa’dah',
  'Dhul Hijjah',
];

export const ISLAMIC_EVENTS: HijriEvent[] = [
  {
    month: 1,
    day: 1,
    title: 'Islamic New Year',
    subtitle: '1 Muharram',
    kind: 'observance',
  },
  {
    month: 1,
    day: 10,
    title: 'Day of Ashura',
    subtitle: 'Recommended fast',
    kind: 'observance',
  },
  {
    month: 3,
    day: 12,
    title: 'Rabi’ al-Awwal 12',
    subtitle: 'Birth of the Prophet ﷺ (observed)',
    kind: 'observance',
  },
  {
    month: 7,
    day: 27,
    title: 'Isra’ & Mi’raj',
    subtitle: '27 Rajab',
    kind: 'observance',
  },
  {
    month: 8,
    day: 15,
    title: 'Mid-Sha’ban',
    subtitle: 'Shab-e-Barat night',
    kind: 'observance',
  },
  {
    month: 9,
    day: 1,
    title: 'Ramadan Begins',
    subtitle: 'First day of fasting',
    kind: 'ramadan',
  },
  {
    month: 9,
    day: 21,
    title: '21st Night of Ramadan',
    subtitle: 'Seek Laylatul Qadr',
    kind: 'ramadan',
  },
  {
    month: 9,
    day: 23,
    title: '23rd Night of Ramadan',
    subtitle: 'Seek Laylatul Qadr',
    kind: 'ramadan',
  },
  {
    month: 9,
    day: 25,
    title: '25th Night of Ramadan',
    subtitle: 'Seek Laylatul Qadr',
    kind: 'ramadan',
  },
  {
    month: 9,
    day: 27,
    title: '27th Night of Ramadan',
    subtitle: 'Seek Laylatul Qadr',
    kind: 'ramadan',
  },
  {
    month: 9,
    day: 29,
    title: '29th Night of Ramadan',
    subtitle: 'Seek Laylatul Qadr',
    kind: 'ramadan',
  },
  {
    month: 10,
    day: 1,
    title: 'Eid al-Fitr',
    subtitle: 'Festival of breaking the fast',
    kind: 'major',
  },
  {
    month: 12,
    day: 9,
    title: 'Day of Arafah',
    subtitle: 'Recommended fast (non-pilgrims)',
    kind: 'major',
  },
  {
    month: 12,
    day: 10,
    title: 'Eid al-Adha',
    subtitle: 'Festival of sacrifice',
    kind: 'major',
  },
];

const EVENT_MAP = new Map<string, HijriEvent>(
  ISLAMIC_EVENTS.map(e => [`${e.month}-${e.day}`, e]),
);

const DAY_MS = 24 * 60 * 60 * 1000;

const T = Math.trunc;

function toJulianDay(year: number, month: number, day: number): number {
  return (
    T((1461 * (year + 4800 + T((month - 14) / 12))) / 4) +
    T((367 * (month - 2 - 12 * T((month - 14) / 12))) / 12) -
    T((3 * T((year + 4900 + T((month - 14) / 12)) / 100)) / 4) +
    day -
    32075
  );
}

function fromJulianDay(jd: number): {year: number; month: number; day: number} {
  let l = jd + 68569;
  const n = T((4 * l) / 146097);
  l = l - T((146097 * n + 3) / 4);
  const i = T((4000 * (l + 1)) / 1461001);
  l = l - T((1461 * i) / 4) + 31;
  const j = T((80 * l) / 2447);
  const day = l - T((2447 * j) / 80);
  l = T(j / 11);
  const month = j + 2 - 12 * l;
  const year = 100 * (n - 49) + i + l;
  return {year, month, day};
}

/**
 * Converts a local Gregorian date to Hijri using the tabular Islamic calendar
 * algorithm plus an optional moon-sighting day offset (-2..+2).
 */
export function gregorianToHijri(date: Date, offsetDays: number = 0): HijriDate {
  const jd =
    toJulianDay(date.getFullYear(), date.getMonth() + 1, date.getDate()) +
    offsetDays;
  let l = jd - 1948440 + 10632;
  const n = T((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    T((10985 - l) / 5316) * T((50 * l) / 17719) +
    T(l / 5670) * T((43 * l) / 15238);
  l =
    l -
    T((30 - j) / 15) * T((17719 * j) / 50) -
    T(j / 16) * T((15238 * j) / 43) +
    29;
  const month = T((24 * l) / 709);
  const day = l - T((709 * month) / 24);
  const year = 30 * n + j - 30;
  return {year, month, day};
}

/**
 * Converts a Hijri date back to local Gregorian Date, respecting moon-sighting offset.
 */
export function hijriToGregorian(hijri: HijriDate, offsetDays: number = 0): Date {
  const jd =
    T((11 * hijri.year + 3) / 30) +
    354 * hijri.year +
    30 * hijri.month -
    T((hijri.month - 1) / 2) +
    hijri.day +
    1948440 -
    385 -
    offsetDays;
  const g = fromJulianDay(jd);
  return new Date(g.year, g.month - 1, g.day);
}

export function getHijriMonthName(month: number): string {
  return HIJRI_MONTH_NAMES[(month - 1 + 12) % 12] ?? '';
}

export function getHijriEvent(hijri: HijriDate): HijriEvent | null {
  return EVENT_MAP.get(`${hijri.month}-${hijri.day}`) ?? null;
}

export function formatHijriShort(hijri: HijriDate): string {
  return `${hijri.day} ${getHijriMonthName(hijri.month)} ${hijri.year} AH`;
}

export function daysInHijriMonth(year: number, month: number): number {
  const start = hijriToGregorian({year, month, day: 1}, 0);
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const end = hijriToGregorian({year: nextYear, month: nextMonth, day: 1}, 0);
  return Math.round((end.getTime() - start.getTime()) / DAY_MS);
}

function localDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildHijriMonthCells(
  hijriYear: number,
  hijriMonth: number,
  offsetDays: number,
  today: Date = new Date(),
): HijriCalendarCell[] {
  const todayKey = localDayKey(today);
  const firstGreg = hijriToGregorian(
    {year: hijriYear, month: hijriMonth, day: 1},
    offsetDays,
  );
  const totalDays = daysInHijriMonth(hijriYear, hijriMonth);
  const leadingBlanks = firstGreg.getDay(); // 0 = Sun
  const totalCells = Math.ceil((leadingBlanks + totalDays) / 7) * 7;

  const cells: HijriCalendarCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const greg = new Date(
      firstGreg.getFullYear(),
      firstGreg.getMonth(),
      firstGreg.getDate() + (i - leadingBlanks),
    );
    const hijri = gregorianToHijri(greg, offsetDays);
    const inMonth = hijri.year === hijriYear && hijri.month === hijriMonth;
    cells.push({
      gregorianDate: greg,
      gregorianKey: localDayKey(greg),
      hijri,
      inMonth,
      isToday: localDayKey(greg) === todayKey,
      event: getHijriEvent(hijri),
    });
  }
  return cells;
}

export interface RamadanStatus {
  isRamadan: boolean;
  /** 1..30 when currently in Ramadan, else 0. */
  ramadanDay: number;
  /** Days until the next 1 Ramadan (1..354) when not in Ramadan, else 0. */
  daysUntilRamadan: number;
  /** True when Ramadan is 1 to 30 days away (triggers the 30-day countdown banner). */
  showCountdownBanner: boolean;
  hijriYear: number;
  nextRamadanDate: Date;
}

export function getRamadanStatus(
  date: Date,
  offsetDays: number,
  override: 'auto' | 'on' | 'off' = 'auto',
): RamadanStatus {
  const localToday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const hijri = gregorianToHijri(localToday, offsetDays);

  if (override === 'on' && hijri.month !== 9) {
    return {
      isRamadan: true,
      ramadanDay: 1,
      daysUntilRamadan: 0,
      showCountdownBanner: false,
      hijriYear: hijri.year,
      nextRamadanDate: localToday,
    };
  }

  if (hijri.month === 9 && override !== 'off') {
    return {
      isRamadan: true,
      ramadanDay: Math.max(1, Math.min(30, hijri.day)),
      daysUntilRamadan: 0,
      showCountdownBanner: false,
      hijriYear: hijri.year,
      nextRamadanDate: hijriToGregorian(
        {year: hijri.year, month: 9, day: 1},
        offsetDays,
      ),
    };
  }

  const targetHijriYear = hijri.month < 9 ? hijri.year : hijri.year + 1;
  const nextRamadanDate = hijriToGregorian(
    {year: targetHijriYear, month: 9, day: 1},
    offsetDays,
  );
  const diffDays = Math.max(
    0,
    Math.round((nextRamadanDate.getTime() - localToday.getTime()) / DAY_MS),
  );

  return {
    isRamadan: false,
    ramadanDay: 0,
    daysUntilRamadan: diffDays,
    showCountdownBanner:
      override !== 'off' && diffDays >= 1 && diffDays <= 30,
    hijriYear: targetHijriYear,
    nextRamadanDate,
  };
}

export function getUpcomingIslamicEvents(
  fromDate: Date,
  offsetDays: number,
  limit: number = 6,
): Array<{event: HijriEvent; date: Date; daysAway: number}> {
  const today = new Date(
    fromDate.getFullYear(),
    fromDate.getMonth(),
    fromDate.getDate(),
  );
  const currentHijri = gregorianToHijri(today, offsetDays);
  const candidates: Array<{event: HijriEvent; date: Date; daysAway: number}> = [];

  for (const yearOffset of [0, 1]) {
    const y = currentHijri.year + yearOffset;
    for (const event of ISLAMIC_EVENTS) {
      // Only include the primary nights cleanly in upcoming list
      if (
        event.month === 9 &&
        [21, 23, 25, 29].includes(event.day)
      ) {
        continue;
      }
      const d = hijriToGregorian(
        {year: y, month: event.month, day: event.day},
        offsetDays,
      );
      const daysAway = Math.round((d.getTime() - today.getTime()) / DAY_MS);
      if (daysAway >= 0) {
        candidates.push({event, date: d, daysAway});
      }
    }
  }

  candidates.sort((a, b) => a.daysAway - b.daysAway);
  return candidates.slice(0, limit);
}
