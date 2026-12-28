import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Alert,
  AppState,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {
  getDailyHadithIndex,
  getDailyQuranIndex,
  HADITH_REFLECTIONS,
  QURAN_REFLECTIONS,
} from './src/content/reflections';
import {
  getNativeStatus,
  loadSettings,
  openDndSettings,
  restoreSoundNow,
  runTestCycle,
  saveSettings,
  setPausedUntil,
  silenceNow,
  syncNativeSchedule,
} from './src/native/NamazSilentBridge';
import {
  calculateDayWindows,
  findNextUpcomingWindow,
  generateScheduleWindows,
} from './src/prayer/calculator';
import {
  AppSettings,
  DEFAULT_SETTINGS,
  NativeStatus,
  PrayerKey,
} from './src/prayer/types';
import {HomeScreen} from './src/screens/HomeScreen';
import {ReflectScreen} from './src/screens/ReflectScreen';
import {SettingsScreen, SettingsSection} from './src/screens/SettingsScreen';
import {Colors, Radius, Spacing} from './src/theme';

type TabKey = 'home' | 'reflect' | 'settings';

const INITIAL_STATUS: NativeStatus = {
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
  permissions: {
    dndAccess: false,
    exactAlarm: true,
    notifications: false,
    batteryOptimized: false,
    location: false,
    androidVersion: 0,
  },
  nativeAvailable: false,
};

function endOfTodayMs(nowMs: number): number {
  const d = new Date(nowMs);
  return new Date(
    d.getFullYear(),
    d.getMonth(),
    d.getDate() + 1,
    0,
    0,
    0,
  ).getTime();
}

function MainApp() {
  const [tab, setTab] = useState<TabKey>('home');
  const [settingsSection, setSettingsSection] =
    useState<SettingsSection>('menu');
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [status, setStatus] = useState<NativeStatus>(INITIAL_STATUS);
  const [hydrated, setHydrated] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [quranOffset, setQuranOffset] = useState(0);
  const [hadithOffset, setHadithOffset] = useState(0);
  const pausedUntilRef = useRef(0);

  const refreshStatus = useCallback(async () => {
    try {
      const next = await getNativeStatus();
      pausedUntilRef.current = next.pausedUntilMs;
      setStatus(next);
    } catch {
      // Keep last known UI status
    }
  }, []);

  const syncAll = useCallback(
    async (nextSettings: AppSettings, pausedMs?: number) => {
      try {
        await saveSettings(nextSettings);
        const windows = generateScheduleWindows(nextSettings, new Date(), 30);
        const effectivePause =
          pausedMs !== undefined ? pausedMs : pausedUntilRef.current;
        await syncNativeSchedule(windows, effectivePause);
        await refreshStatus();
      } catch {
        // Ignore bridge errors in non-native test env
      }
    },
    [refreshStatus],
  );

  // Initial load from native SharedPreferences
  useEffect(() => {
    let active = true;
    (async () => {
      const loaded = await loadSettings();
      const nativeStatus = await getNativeStatus().catch(() => INITIAL_STATUS);
      if (!active) {
        return;
      }
      pausedUntilRef.current = nativeStatus.pausedUntilMs;
      setSettings(loaded);
      setStatus(nativeStatus);
      setHydrated(true);
      const windows = generateScheduleWindows(loaded, new Date(), 30);
      await syncNativeSchedule(windows, nativeStatus.pausedUntilMs).catch(
        () => false,
      );
      if (active) {
        await refreshStatus();
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshStatus]);

  // Refresh status whenever app returns to foreground (e.g. after granting DND)
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        setNowMs(Date.now());
        refreshStatus();
      }
    });
    return () => sub.remove();
  }, [refreshStatus]);

  // 1-second UI clock tick for smooth countdowns
  useEffect(() => {
    const id = setInterval(() => {
      const t = Date.now();
      setNowMs(t);
      if (
        status.activeSession &&
        status.activeSession.endMs > 0 &&
        t >= status.activeSession.endMs
      ) {
        refreshStatus();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [refreshStatus, status.activeSession]);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>, resyncSchedule: boolean = true) => {
      setSettings(prev => {
        const next = {...prev, ...patch};
        if (hydrated) {
          if (resyncSchedule) {
            syncAll(next);
          } else {
            saveSettings(next).catch(() => {});
          }
        }
        return next;
      });
    },
    [hydrated, syncAll],
  );

  const updatePrayer = useCallback(
    (prayer: PrayerKey, patch: Partial<AppSettings['prayers'][PrayerKey]>) => {
      setSettings(prev => {
        const next: AppSettings = {
          ...prev,
          prayers: {
            ...prev.prayers,
            [prayer]: {...prev.prayers[prayer], ...patch},
          },
        };
        if (hydrated) {
          syncAll(next);
        }
        return next;
      });
    },
    [hydrated, syncAll],
  );

  const updateAdjustment = useCallback(
    (prayer: PrayerKey, minutes: number) => {
      setSettings(prev => {
        const next: AppSettings = {
          ...prev,
          prayerAdjustments: {
            ...prev.prayerAdjustments,
            [prayer]: minutes,
          },
        };
        if (hydrated) {
          syncAll(next);
        }
        return next;
      });
    },
    [hydrated, syncAll],
  );

  const applyDefaultToAll = useCallback(() => {
    setSettings(prev => {
      const d = prev.defaultDurationMinutes;
      const next: AppSettings = {
        ...prev,
        prayers: {
          fajr: {...prev.prayers.fajr, durationMinutes: d},
          dhuhr: {...prev.prayers.dhuhr, durationMinutes: d},
          asr: {...prev.prayers.asr, durationMinutes: d},
          maghrib: {...prev.prayers.maghrib, durationMinutes: d},
          isha: {...prev.prayers.isha, durationMinutes: d},
        },
      };
      if (hydrated) {
        syncAll(next);
      }
      return next;
    });
  }, [hydrated, syncAll]);

  const toggleBookmark = useCallback(
    (id: string) => {
      const exists = settings.bookmarkedIds.includes(id);
      const bookmarkedIds = exists
        ? settings.bookmarkedIds.filter(item => item !== id)
        : [id, ...settings.bookmarkedIds];
      updateSettings({bookmarkedIds}, false);
    },
    [settings.bookmarkedIds, updateSettings],
  );

  const ensureDndIfNeeded = useCallback(async (): Promise<boolean> => {
    if (!status.nativeAvailable || settings.audioMode === 'vibrate') {
      return true;
    }
    if (status.permissions.dndAccess) {
      return true;
    }
    Alert.alert(
      'Grant Silent / DND Access',
      'Android requires Do Not Disturb access so NamazSilent can automatically switch between Silent and Sound On.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Open Settings',
          onPress: () => {
            openDndSettings();
          },
        },
      ],
    );
    return false;
  }, [
    settings.audioMode,
    status.nativeAvailable,
    status.permissions.dndAccess,
  ]);

  const handleSilenceNow = useCallback(async () => {
    const ok = await ensureDndIfNeeded();
    if (!ok) {
      return;
    }
    await silenceNow(
      settings.defaultDurationMinutes,
      settings.audioMode,
      settings.muteMedia,
      settings.restorePolicy,
      'Quick Silent',
    );
    await refreshStatus();
    setTab('home');
  }, [ensureDndIfNeeded, refreshStatus, settings]);

  const handleTestCycle = useCallback(async () => {
    const ok = await ensureDndIfNeeded();
    if (!ok) {
      return;
    }
    await runTestCycle(
      15,
      settings.audioMode,
      settings.muteMedia,
      settings.restorePolicy,
    );
    await refreshStatus();
    setTab('home');
  }, [ensureDndIfNeeded, refreshStatus, settings]);

  const handleRestoreNow = useCallback(async () => {
    await restoreSoundNow();
    await refreshStatus();
  }, [refreshStatus]);

  const handleTogglePauseToday = useCallback(async () => {
    const isPaused = status.pausedUntilMs > Date.now();
    const target = isPaused ? 0 : endOfTodayMs(Date.now());
    pausedUntilRef.current = target;
    await setPausedUntil(target);
    await refreshStatus();
  }, [refreshStatus, status.pausedUntilMs]);

  const handleOpenSettings = useCallback(
    (section?: 'permissions' | 'prayers') => {
      setSettingsSection(section ?? 'menu');
      setTab('settings');
    },
    [],
  );

  const dayKey = new Date(nowMs).toDateString();

  const todayWindows = useMemo(
    () => calculateDayWindows(new Date(nowMs), settings),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dayKey, settings],
  );

  const upcomingPool = useMemo(
    () => generateScheduleWindows(settings, new Date(nowMs), 2),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dayKey, settings],
  );

  const nextWindow = useMemo(
    () => findNextUpcomingWindow(upcomingPool, nowMs),
    [upcomingPool, nowMs],
  );

  const dailyQuran =
    QURAN_REFLECTIONS[
      (getDailyQuranIndex(nowMs) + quranOffset) % QURAN_REFLECTIONS.length
    ];
  const dailyHadith =
    HADITH_REFLECTIONS[
      (getDailyHadithIndex(nowMs) + hadithOffset) % HADITH_REFLECTIONS.length
    ];

  const tabs: Array<{key: TabKey; label: string; badge?: boolean}> = [
    {key: 'home', label: 'Home'},
    {key: 'reflect', label: 'Reflect'},
    {
      key: 'settings',
      label: 'Settings',
      badge:
        status.nativeAvailable &&
        (!status.permissions.dndAccess || !status.permissions.exactAlarm),
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.body}>
        {tab === 'home' ? (
          <HomeScreen
            nowMs={nowMs}
            settings={settings}
            status={status}
            todayWindows={todayWindows}
            nextWindow={nextWindow}
            dailyQuran={dailyQuran}
            dailyHadith={dailyHadith}
            onNextQuran={() => setQuranOffset(prev => prev + 1)}
            onNextHadith={() => setHadithOffset(prev => prev + 1)}
            onToggleBookmark={toggleBookmark}
            onRestoreNow={handleRestoreNow}
            onResume={handleTogglePauseToday}
            onEnableAuto={() => updateSettings({autoEnabled: true})}
            onOpenSettings={handleOpenSettings}
            onOpenReflect={() => setTab('reflect')}
          />
        ) : tab === 'reflect' ? (
          <ReflectScreen
            bookmarkedIds={settings.bookmarkedIds}
            onToggleBookmark={toggleBookmark}
          />
        ) : (
          <SettingsScreen
            nowMs={nowMs}
            settings={settings}
            status={status}
            activeSection={settingsSection}
            onChangeSection={setSettingsSection}
            onUpdate={patch => updateSettings(patch)}
            onUpdatePrayer={updatePrayer}
            onUpdateAdjustment={updateAdjustment}
            onApplyDefaultToAll={applyDefaultToAll}
            onRefreshStatus={refreshStatus}
            onSilenceNow={handleSilenceNow}
            onTogglePauseToday={handleTogglePauseToday}
            onTestCycle={handleTestCycle}
            onRestoreNow={handleRestoreNow}
          />
        )}
      </View>

      <View style={styles.tabBar}>
        {tabs.map(item => {
          const active = tab === item.key;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="tab"
              accessibilityState={{selected: active}}
              onPress={() => {
                if (item.key === 'settings' && tab === 'settings') {
                  setSettingsSection('menu');
                }
                setTab(item.key);
              }}
              style={[styles.tabItem, active && styles.tabItemActive]}>
              <View style={styles.tabLabelWrap}>
                <Text
                  style={[styles.tabLabel, active && styles.tabLabelActive]}>
                  {item.label}
                </Text>
                {item.badge ? <View style={styles.tabBadge} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MainApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  body: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  tabItemActive: {
    backgroundColor: Colors.primaryLight,
  },
  tabLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  tabLabelActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  tabBadge: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.accent,
  },
});
