import {NativeModules, PermissionsAndroid, Platform} from 'react-native';
import {
  AppSettings,
  AudioMode,
  DEFAULT_SETTINGS,
  NativeStatus,
  PermissionStatus,
  RestorePolicy,
  SilentWindow,
} from '../prayer/types';

interface NamazSilentNativeInterface {
  getSettingsJson(): Promise<string | null>;
  saveSettingsJson(json: string): Promise<boolean>;
  syncSchedule(windowsJson: string, pausedUntilMs: number): Promise<boolean>;
  getStatus(): Promise<string>;
  getPermissions(): Promise<string>;
  openDndSettings(): Promise<boolean>;
  openExactAlarmSettings(): Promise<boolean>;
  openNotificationSettings(): Promise<boolean>;
  openBatteryOptimizationSettings(): Promise<boolean>;
  openLocationSettings(): Promise<boolean>;
  silenceNow(
    durationMinutes: number,
    mode: string,
    muteMedia: boolean,
    restorePolicy: string,
    label: string,
  ): Promise<boolean>;
  testCycle(
    seconds: number,
    mode: string,
    muteMedia: boolean,
    restorePolicy: string,
  ): Promise<boolean>;
  restoreNow(): Promise<boolean>;
  pauseUntil(timestampMs: number): Promise<boolean>;
  getCurrentLocation(): Promise<{
    latitude: number;
    longitude: number;
    provider: string;
  }>;
}

const Native: NamazSilentNativeInterface | undefined =
  Platform.OS === 'android'
    ? (NativeModules.NamazSilent as NamazSilentNativeInterface | undefined)
    : undefined;

export const isNativeAvailable = Boolean(Native);

const FALLBACK_PERMISSIONS: PermissionStatus = {
  dndAccess: false,
  exactAlarm: true,
  notifications: false,
  batteryOptimized: false,
  location: false,
  androidVersion: typeof Platform.Version === 'number' ? Platform.Version : 0,
};

const FALLBACK_STATUS: NativeStatus = {
  ringerMode: 'normal',
  interruptionFilter: 1,
  ringVolume: 5,
  maxRingVolume: 7,
  mediaVolume: 8,
  maxMediaVolume: 15,
  activeSession: null,
  pausedUntilMs: 0,
  nextTransition: null,
  scheduledWindowCount: 0,
  permissions: FALLBACK_PERMISSIONS,
  nativeAvailable: false,
};

export async function loadSettings(): Promise<AppSettings> {
  if (!Native) {
    return DEFAULT_SETTINGS;
  }
  try {
    const raw = await Native.getSettingsJson();
    if (!raw) {
      return DEFAULT_SETTINGS;
    }
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      location: {
        ...DEFAULT_SETTINGS.location,
        ...(parsed.location ?? {}),
      },
      prayerAdjustments: {
        ...DEFAULT_SETTINGS.prayerAdjustments,
        ...(parsed.prayerAdjustments ?? {}),
      },
      prayers: {
        fajr: {...DEFAULT_SETTINGS.prayers.fajr, ...(parsed.prayers?.fajr ?? {})},
        dhuhr: {
          ...DEFAULT_SETTINGS.prayers.dhuhr,
          ...(parsed.prayers?.dhuhr ?? {}),
        },
        asr: {...DEFAULT_SETTINGS.prayers.asr, ...(parsed.prayers?.asr ?? {})},
        maghrib: {
          ...DEFAULT_SETTINGS.prayers.maghrib,
          ...(parsed.prayers?.maghrib ?? {}),
        },
        isha: {...DEFAULT_SETTINGS.prayers.isha, ...(parsed.prayers?.isha ?? {})},
      },
      bookmarkedIds: Array.isArray(parsed.bookmarkedIds)
        ? parsed.bookmarkedIds
        : [],
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  if (!Native) {
    return;
  }
  await Native.saveSettingsJson(JSON.stringify(settings));
}

export async function syncNativeSchedule(
  windows: SilentWindow[],
  pausedUntilMs: number,
): Promise<boolean> {
  if (!Native) {
    return false;
  }
  return Native.syncSchedule(JSON.stringify(windows), pausedUntilMs);
}

export async function getNativeStatus(): Promise<NativeStatus> {
  if (!Native) {
    return FALLBACK_STATUS;
  }
  const raw = await Native.getStatus();
  const parsed = JSON.parse(raw) as NativeStatus;
  return {...parsed, nativeAvailable: true};
}

export async function getNativePermissions(): Promise<PermissionStatus> {
  if (!Native) {
    return FALLBACK_PERMISSIONS;
  }
  const raw = await Native.getPermissions();
  return JSON.parse(raw) as PermissionStatus;
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }
  const api = typeof Platform.Version === 'number' ? Platform.Version : 0;
  if (api < 33) {
    return true;
  }
  const res = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    {
      title: 'Notification Permission',
      message:
        'NamazSilent uses quiet notifications to show when your phone is silenced for namaz and provide a quick "Restore Sound Now" button.',
      buttonPositive: 'Allow',
      buttonNegative: 'Not Now',
    },
  );
  return res === PermissionsAndroid.RESULTS.GRANTED;
}

export async function requestLocationPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return false;
  }
  const res = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
    {
      title: 'Location Permission',
      message:
        'Used locally on your phone to calculate accurate prayer times. Your location is never sent to any server.',
      buttonPositive: 'Allow',
      buttonNegative: 'Not Now',
    },
  );
  return res === PermissionsAndroid.RESULTS.GRANTED;
}

export async function openDndSettings(): Promise<void> {
  await Native?.openDndSettings();
}

export async function openExactAlarmSettings(): Promise<void> {
  await Native?.openExactAlarmSettings();
}

export async function openNotificationSettings(): Promise<void> {
  await Native?.openNotificationSettings();
}

export async function openBatteryOptimizationSettings(): Promise<void> {
  await Native?.openBatteryOptimizationSettings();
}

export async function openLocationSettings(): Promise<void> {
  await Native?.openLocationSettings();
}

export async function silenceNow(
  durationMinutes: number,
  mode: AudioMode,
  muteMedia: boolean,
  restorePolicy: RestorePolicy,
  label: string,
): Promise<boolean> {
  if (!Native) {
    return false;
  }
  return Native.silenceNow(durationMinutes, mode, muteMedia, restorePolicy, label);
}

export async function runTestCycle(
  seconds: number,
  mode: AudioMode,
  muteMedia: boolean,
  restorePolicy: RestorePolicy,
): Promise<boolean> {
  if (!Native) {
    return false;
  }
  return Native.testCycle(seconds, mode, muteMedia, restorePolicy);
}

export async function restoreSoundNow(): Promise<boolean> {
  if (!Native) {
    return false;
  }
  return Native.restoreNow();
}

export async function setPausedUntil(timestampMs: number): Promise<boolean> {
  if (!Native) {
    return false;
  }
  return Native.pauseUntil(timestampMs);
}

export async function fetchDeviceLocation(): Promise<{
  latitude: number;
  longitude: number;
  provider: string;
}> {
  if (!Native) {
    throw new Error('Native location module unavailable');
  }
  return Native.getCurrentLocation();
}
