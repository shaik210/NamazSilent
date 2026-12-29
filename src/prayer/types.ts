export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type AudioMode = 'silent' | 'vibrate' | 'dnd';

export type RestorePolicy = 'always_normal' | 'restore_previous';

export type CalculationMethodId =
  | 'karachi'
  | 'muslimWorldLeague'
  | 'isna'
  | 'ummAlQura'
  | 'egyptian'
  | 'singapore'
  | 'dubai'
  | 'qatar'
  | 'kuwait';

export type MadhabId = 'hanafi' | 'shafi';

export interface PrayerRule {
  enabled: boolean;
  /** Minutes to shift start relative to Azan time (-10 to +45). */
  offsetMinutes: number;
  /** Minutes to stay silent (5 to 90). */
  durationMinutes: number;
}

export interface LocationConfig {
  label: string;
  latitude: number;
  longitude: number;
  source: 'preset' | 'gps' | 'manual';
}

export type RamadanModeOverride = 'auto' | 'on' | 'off';

export type RozaState = 'kept' | 'missed' | 'exempt';

export interface ReminderEvent {
  id: string;
  type: 'prayer' | 'sehri' | 'iftar';
  triggerAtMs: number;
  title: string;
  body: string;
  prayer?: PrayerKey;
}

export interface AppSettings {
  autoEnabled: boolean;
  location: LocationConfig;
  method: CalculationMethodId;
  madhab: MadhabId;
  use24Hour: boolean;
  audioMode: AudioMode;
  muteMedia: boolean;
  restorePolicy: RestorePolicy;
  notifyOnTransition: boolean;
  /** Send a gentle notification before each prayer starts. */
  prayerReminderEnabled: boolean;
  prayerReminderMinutesBefore: number;
  defaultDurationMinutes: number;
  jumuahEnabled: boolean;
  jumuahOffsetMinutes: number;
  jumuahDurationMinutes: number;
  /** Optional manual minute tweaks to align calculated Azan with local mosque. */
  prayerAdjustments: Record<PrayerKey, number>;
  prayers: Record<PrayerKey, PrayerRule>;
  /** Saved Quran & Hadith reflection IDs persisted offline. */
  bookmarkedIds: string[];
  /** Subtle vibration feedback on toggles and Qibla alignment. */
  hapticsEnabled: boolean;
  /** Moon-sighting day offset (-2..+2) for Hijri calendar & Ramadan detection. */
  hijriOffsetDays: number;
  ramadanModeOverride: RamadanModeOverride;
  taraweehEnabled: boolean;
  taraweehOffsetMinutes: number;
  taraweehDurationMinutes: number;
  sehriAlarmEnabled: boolean;
  sehriAlarmMinutesBefore: number;
  iftarNotifyEnabled: boolean;
  iftarNotifyMinutesBefore: number;
  /** Keyed by `${hijriYear}-${day}` -> kept | missed | exempt. */
  rozaLog: Record<string, RozaState>;
  /** Completed Juz numbers (1..30). */
  juzCompleted: number[];
  /** Last opened Surah number (1..114) in the offline Quran reader. */
  lastReadSurah: number;
  /** Arabic font size in Quran reader (18..34). */
  quranFontSize: number;
}

export interface SilentWindow {
  /** Unique deterministic key, e.g. 2026-12-27_dhuhr */
  id: string;
  prayer: PrayerKey;
  label: string;
  isJumuah: boolean;
  isTaraweeh?: boolean;
  /** Prayer window start time (equals Azan start time). */
  prayerStartMs: number;
  /** Prayer window end time (Sunrise for Fajr, next prayer start for Dhuhr-Maghrib, next Fajr for Isha). */
  prayerEndMs: number;
  /** Sunrise timestamp (populated on each day window for reference). */
  sunriseMs: number;
  azanMs: number;
  startMs: number;
  endMs: number;
  enabled: boolean;
  mode: AudioMode;
  muteMedia: boolean;
  restorePolicy: RestorePolicy;
  notify: boolean;
}

export interface ActiveSession {
  prayer: string;
  label: string;
  startMs: number;
  endMs: number;
  mode: AudioMode;
  prevRingerMode: number;
  prevInterruptionFilter: number;
  prevRingVolume: number;
  prevNotificationVolume: number;
  prevMediaVolume: number;
  muteMedia: boolean;
  restorePolicy: RestorePolicy;
  isTest: boolean;
}

export interface PermissionStatus {
  dndAccess: boolean;
  exactAlarm: boolean;
  notifications: boolean;
  batteryOptimized: boolean;
  location: boolean;
  androidVersion: number;
}

export interface NativeStatus {
  ringerMode: 'silent' | 'vibrate' | 'normal' | 'unknown';
  interruptionFilter: number;
  ringVolume: number;
  maxRingVolume: number;
  mediaVolume: number;
  maxMediaVolume: number;
  activeSession: ActiveSession | null;
  pausedUntilMs: number;
  nextTransition: {
    action: 'start' | 'end';
    triggerAtMs: number;
    label: string;
    prayer: string;
  } | null;
  scheduledWindowCount: number;
  permissions: PermissionStatus;
  nativeAvailable: boolean;
}

export const PRAYER_ORDER: PrayerKey[] = [
  'fajr',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
];

export const PRAYER_LABELS: Record<PrayerKey, string> = {
  fajr: 'Fajr',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

export const CALCULATION_METHOD_OPTIONS: Array<{
  id: CalculationMethodId;
  label: string;
  region: string;
}> = [
  {id: 'karachi', label: 'Karachi (UIS)', region: 'India, Pakistan, Bangladesh'},
  {id: 'muslimWorldLeague', label: 'Muslim World League', region: 'Global'},
  {id: 'ummAlQura', label: 'Umm al-Qura', region: 'Saudi Arabia'},
  {id: 'dubai', label: 'Dubai', region: 'UAE'},
  {id: 'singapore', label: 'MUIS Singapore', region: 'Southeast Asia'},
  {id: 'egyptian', label: 'Egyptian General', region: 'Egypt, Africa'},
  {id: 'isna', label: 'ISNA', region: 'North America'},
  {id: 'qatar', label: 'Qatar', region: 'Qatar'},
  {id: 'kuwait', label: 'Kuwait', region: 'Kuwait'},
];

export const DEFAULT_SETTINGS: AppSettings = {
  autoEnabled: true,
  location: {
    label: 'Mumbai, India',
    latitude: 19.076,
    longitude: 72.8777,
    source: 'preset',
  },
  method: 'karachi',
  madhab: 'hanafi',
  use24Hour: false,
  audioMode: 'silent',
  muteMedia: true,
  restorePolicy: 'always_normal',
  notifyOnTransition: true,
  prayerReminderEnabled: true,
  prayerReminderMinutesBefore: 5,
  defaultDurationMinutes: 16,
  jumuahEnabled: true,
  jumuahOffsetMinutes: 15,
  jumuahDurationMinutes: 45,
  prayerAdjustments: {
    fajr: 0,
    dhuhr: 0,
    asr: 0,
    maghrib: 0,
    isha: 0,
  },
  prayers: {
    fajr: {enabled: true, offsetMinutes: 0, durationMinutes: 16},
    dhuhr: {enabled: true, offsetMinutes: 0, durationMinutes: 16},
    asr: {enabled: true, offsetMinutes: 0, durationMinutes: 16},
    maghrib: {enabled: true, offsetMinutes: 0, durationMinutes: 16},
    isha: {enabled: true, offsetMinutes: 0, durationMinutes: 16},
  },
  bookmarkedIds: [],
  hapticsEnabled: true,
  hijriOffsetDays: 0,
  ramadanModeOverride: 'auto',
  taraweehEnabled: true,
  taraweehOffsetMinutes: 10,
  taraweehDurationMinutes: 75,
  sehriAlarmEnabled: true,
  sehriAlarmMinutesBefore: 45,
  iftarNotifyEnabled: true,
  iftarNotifyMinutesBefore: 10,
  rozaLog: {},
  juzCompleted: [],
  lastReadSurah: 1,
  quranFontSize: 24,
};
