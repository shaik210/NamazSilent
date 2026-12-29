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
import {ErrorBoundary} from './src/components/ErrorBoundary';
import {Icon, IconName} from './src/components/Icon';
import {SplashLoader} from './src/components/SplashLoader';
import {ToastBanner, ToastState, ToastTone} from './src/components/ToastBanner';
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
  stopSehriAlarm,
  syncNativeReminders,
  syncNativeSchedule,
  testSehriAlarm,
  triggerHaptic,
} from './src/native/NamazSilentBridge';
import {
  calculateDayWindows,
  findNextUpcomingWindow,
  generateReminders,
  generateScheduleWindows,
} from './src/prayer/calculator';
import {
  AppSettings,
  DEFAULT_SETTINGS,
  NativeStatus,
  PRAYER_LABELS,
  PrayerKey,
  RozaState,
} from './src/prayer/types';
import {CalendarScreen} from './src/screens/CalendarScreen';
import {HomeScreen} from './src/screens/HomeScreen';
import {QiblaScreen} from './src/screens/QiblaScreen';
import {ReflectMode, ReflectScreen} from './src/screens/ReflectScreen';
import {SettingsScreen, SettingsSection} from './src/screens/SettingsScreen';
import {Colors, Radius, Spacing} from './src/theme';

type TabKey = 'home' | 'qibla' | 'calendar' | 'reflect' | 'settings';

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

function nextRozaState(current?: RozaState): RozaState | undefined {
  if (!current) {
    return 'kept';
  }
  if (current === 'kept') {
    return 'missed';
  }
  if (current === 'missed') {
    return 'exempt';
  }
  return undefined;
}

function MainApp() {
  const [tab, setTab] = useState<TabKey>('home');
  const [calendarInitialMode, setCalendarInitialMode] = useState<
    'hijri' | 'ramadan'
  >('hijri');
  const [reflectInitialMode, setReflectInitialMode] =
    useState<ReflectMode>('quran');
  const [settingsSection, setSettingsSection] =
    useState<SettingsSection>('general');
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [status, setStatus] = useState<NativeStatus>(INITIAL_STATUS);
  const [hydrated, setHydrated] = useState(false);
  const [minSplashDone, setMinSplashDone] = useState(false);
  const [splashMounted, setSplashMounted] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [quranOffset, setQuranOffset] = useState(0);
  const [hadithOffset, setHadithOffset] = useState(0);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastSeqRef = useRef(0);
  const pausedUntilRef = useRef(0);
  const hapticsRef = useRef(DEFAULT_SETTINGS.hapticsEnabled);

  useEffect(() => {
    hapticsRef.current = settings.hapticsEnabled;
  }, [settings.hapticsEnabled]);

  const showToast = useCallback(
    (
      message: string,
      tone: ToastTone = 'success',
      actionLabel?: string,
      onAction?: () => void,
    ) => {
      toastSeqRef.current += 1;
      setToast({
        id: toastSeqRef.current,
        message,
        tone,
        actionLabel,
        onAction,
      });
      if (hapticsRef.current) {
        triggerHaptic('click');
      }
    },
    [],
  );

  const dismissToast = useCallback(() => setToast(null), []);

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
        const now = new Date();
        const windows = generateScheduleWindows(nextSettings, now, 30);
        const reminders = generateReminders(nextSettings, now, 30);
        const effectivePause =
          pausedMs !== undefined ? pausedMs : pausedUntilRef.current;
        await syncNativeSchedule(windows, effectivePause);
        await syncNativeReminders(reminders);
        await refreshStatus();
      } catch {
        // Ignore bridge errors in non-native test env
      }
    },
    [refreshStatus],
  );

  // Ensure launch loader shows briefly and smoothly on cold open
  useEffect(() => {
    const t = setTimeout(() => setMinSplashDone(true), 650);
    return () => clearTimeout(t);
  }, []);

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
      const now = new Date();
      const windows = generateScheduleWindows(loaded, now, 30);
      const reminders = generateReminders(loaded, now, 30);
      await syncNativeSchedule(windows, nativeStatus.pausedUntilMs).catch(
        () => false,
      );
      await syncNativeReminders(reminders).catch(() => false);
      if (active) {
        await refreshStatus();
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshStatus]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        setNowMs(Date.now());
        refreshStatus();
      }
    });
    return () => sub.remove();
  }, [refreshStatus]);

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
    (
      patch: Partial<AppSettings>,
      message?: string,
      resyncSchedule: boolean = true,
    ) => {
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
      if (message !== '') {
        showToast(message ?? 'Settings saved', 'success');
      }
    },
    [hydrated, showToast, syncAll],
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
      showToast(`${PRAYER_LABELS[prayer]} updated · Saved`, 'success');
    },
    [hydrated, showToast, syncAll],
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
      showToast(`${PRAYER_LABELS[prayer]} clock adjusted · Saved`, 'success');
    },
    [hydrated, showToast, syncAll],
  );

  const applyDefaultToAll = useCallback(() => {
    const previousPrayers = settings.prayers;
    const d = settings.defaultDurationMinutes;
    setSettings(prev => {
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
    showToast(`Applied ${d} min to all 5 prayers`, 'success', 'Undo', () => {
      updateSettings({prayers: previousPrayers}, 'Restored previous durations');
    });
  }, [
    hydrated,
    settings.defaultDurationMinutes,
    settings.prayers,
    showToast,
    syncAll,
    updateSettings,
  ]);

  const handleResetDefaults = useCallback(() => {
    const previous = settings;
    const next: AppSettings = {
      ...DEFAULT_SETTINGS,
      location: settings.location,
      bookmarkedIds: settings.bookmarkedIds,
      rozaLog: settings.rozaLog,
      juzCompleted: settings.juzCompleted,
    };
    setSettings(next);
    if (hydrated) {
      syncAll(next);
    }
    showToast('Settings reset to default', 'info', 'Undo', () => {
      setSettings(previous);
      if (hydrated) {
        syncAll(previous);
      }
      showToast('Previous settings restored', 'success');
    });
  }, [hydrated, settings, showToast, syncAll]);

  const toggleBookmark = useCallback(
    (id: string) => {
      const exists = settings.bookmarkedIds.includes(id);
      const prevIds = settings.bookmarkedIds;
      const bookmarkedIds = exists
        ? prevIds.filter(item => item !== id)
        : [id, ...prevIds];
      updateSettings({bookmarkedIds}, '', false);
      if (exists) {
        showToast('Removed from Saved', 'info', 'Undo', () => {
          updateSettings({bookmarkedIds: prevIds}, 'Bookmark restored', false);
        });
      } else {
        showToast('Saved to Reflect', 'success');
      }
    },
    [settings.bookmarkedIds, showToast, updateSettings],
  );

  const cycleRoza = useCallback(
    (hijriYear: number, day: number) => {
      const key = `${hijriYear}-${day}`;
      const current = settings.rozaLog[key];
      const nextVal = nextRozaState(current);
      const nextLog = {...settings.rozaLog};
      if (nextVal) {
        nextLog[key] = nextVal;
      } else {
        delete nextLog[key];
      }
      updateSettings({rozaLog: nextLog}, '', false);
      showToast(
        nextVal
          ? `Day ${day} marked as ${nextVal}`
          : `Day ${day} mark cleared`,
        nextVal === 'missed' ? 'warning' : 'success',
      );
    },
    [settings.rozaLog, showToast, updateSettings],
  );

  const toggleJuz = useCallback(
    (juz: number) => {
      const done = settings.juzCompleted.includes(juz);
      const nextList = done
        ? settings.juzCompleted.filter(j => j !== juz)
        : [...settings.juzCompleted, juz].sort((a, b) => a - b);
      updateSettings({juzCompleted: nextList}, '', false);
      showToast(
        done ? `Juz ${juz} unchecked` : `Juz ${juz} completed`,
        done ? 'info' : 'success',
      );
    },
    [settings.juzCompleted, showToast, updateSettings],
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
    showToast(`Silent started for ${settings.defaultDurationMinutes} min`);
    setTab('home');
  }, [ensureDndIfNeeded, refreshStatus, settings, showToast]);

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
    showToast('15-second silent test started');
    setTab('home');
  }, [ensureDndIfNeeded, refreshStatus, settings, showToast]);

  const handleRestoreNow = useCallback(async () => {
    await restoreSoundNow();
    await refreshStatus();
    showToast('Sound restored');
  }, [refreshStatus, showToast]);

  const handleTogglePauseToday = useCallback(async () => {
    const isPaused = status.pausedUntilMs > Date.now();
    const target = isPaused ? 0 : endOfTodayMs(Date.now());
    pausedUntilRef.current = target;
    await setPausedUntil(target);
    await refreshStatus();
    showToast(
      isPaused ? 'Auto-silent resumed' : 'Auto-silent paused until midnight',
      isPaused ? 'success' : 'warning',
    );
  }, [refreshStatus, showToast, status.pausedUntilMs]);

  const handleTestSehriAlarm = useCallback(async () => {
    await testSehriAlarm();
    showToast('Sehri alarm ringing · Tap Stop to silence', 'warning');
  }, [showToast]);

  const handleStopSehriAlarm = useCallback(async () => {
    await stopSehriAlarm();
    showToast('Sehri alarm stopped', 'info');
  }, [showToast]);

  const handleOpenSettings = useCallback(
    (section?: 'permissions' | 'prayers' | 'ramadan') => {
      setSettingsSection(section ?? 'general');
      setTab('settings');
    },
    [],
  );

  const handleOpenRamadan = useCallback(() => {
    setCalendarInitialMode('ramadan');
    setTab('calendar');
  }, []);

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

  const tabs: Array<{
    key: TabKey;
    label: string;
    icon: IconName;
    iconActive: IconName;
    badge?: boolean;
  }> = [
    {key: 'home', label: 'Home', icon: 'home', iconActive: 'home_filled'},
    {
      key: 'qibla',
      label: 'Qibla',
      icon: 'compass',
      iconActive: 'compass_filled',
    },
    {
      key: 'calendar',
      label: 'Hijri',
      icon: 'calendar',
      iconActive: 'calendar_filled',
    },
    {key: 'reflect', label: 'Reflect', icon: 'book', iconActive: 'book_filled'},
    {
      key: 'settings',
      label: 'Settings',
      icon: 'settings',
      iconActive: 'settings_filled',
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
            onEnableAuto={() =>
              updateSettings({autoEnabled: true}, 'Auto-silent enabled')
            }
            onOpenSettings={handleOpenSettings}
            onOpenReflect={mode => {
              setReflectInitialMode(mode ?? 'quran');
              setTab('reflect');
            }}
            onOpenRamadan={handleOpenRamadan}
          />
        ) : tab === 'qibla' ? (
          <QiblaScreen settings={settings} />
        ) : tab === 'calendar' ? (
          <CalendarScreen
            nowMs={nowMs}
            settings={settings}
            initialMode={calendarInitialMode}
            onChangeOffset={offset =>
              updateSettings(
                {hijriOffsetDays: offset},
                `Hijri offset set to ${offset > 0 ? `+${offset}` : offset}d`,
              )
            }
            onCycleRoza={cycleRoza}
            onToggleJuz={toggleJuz}
          />
        ) : tab === 'reflect' ? (
          <ReflectScreen
            key={reflectInitialMode}
            initialMode={reflectInitialMode}
            bookmarkedIds={settings.bookmarkedIds}
            lastReadSurah={settings.lastReadSurah}
            quranFontSize={settings.quranFontSize}
            onToggleBookmark={toggleBookmark}
            onChangeLastRead={num =>
              updateSettings({lastReadSurah: num}, '', false)
            }
            onChangeFontSize={sz =>
              updateSettings({quranFontSize: sz}, '', false)
            }
          />
        ) : (
          <SettingsScreen
            nowMs={nowMs}
            settings={settings}
            status={status}
            activeSection={settingsSection}
            onChangeSection={setSettingsSection}
            onUpdate={(patch, message) => updateSettings(patch, message)}
            onUpdatePrayer={updatePrayer}
            onUpdateAdjustment={updateAdjustment}
            onApplyDefaultToAll={applyDefaultToAll}
            onRefreshStatus={refreshStatus}
            onSilenceNow={handleSilenceNow}
            onTogglePauseToday={handleTogglePauseToday}
            onTestCycle={handleTestCycle}
            onRestoreNow={handleRestoreNow}
            onTestSehriAlarm={handleTestSehriAlarm}
            onStopSehriAlarm={handleStopSehriAlarm}
            onResetDefaults={handleResetDefaults}
          />
        )}
      </View>

      <ToastBanner toast={toast} onDismiss={dismissToast} />

      <View style={styles.tabBar}>
        {tabs.map(item => {
          const active = tab === item.key;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="tab"
              accessibilityLabel={item.label}
              accessibilityState={{selected: active}}
              onPress={() => {
                if (item.key === 'settings' && tab === 'settings') {
                  setSettingsSection('general');
                }
                if (item.key === 'calendar') {
                  setCalendarInitialMode('hijri');
                }
                setTab(item.key);
              }}
              style={styles.tabItem}>
              <View
                style={[styles.iconPill, active && styles.iconPillActive]}>
                <Icon
                  name={active ? item.iconActive : item.icon}
                  size={20}
                  color={active ? Colors.primary : Colors.textMuted}
                />
                {item.badge ? <View style={styles.tabBadge} /> : null}
              </View>
              <Text
                style={[styles.tabLabel, active && styles.tabLabelActive]}
                numberOfLines={1}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {splashMounted ? (
        <SplashLoader
          visible={!(hydrated && minSplashDone)}
          onHidden={() => setSplashMounted(false)}
        />
      ) : null}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <MainApp />
      </ErrorBoundary>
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
    paddingHorizontal: Spacing.xs,
    paddingTop: 6,
    paddingBottom: 6,
    elevation: 10,
    shadowColor: '#0D2E25',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: {width: 0, height: -3},
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 2,
  },
  iconPill: {
    width: 52,
    height: 30,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPillActive: {
    backgroundColor: Colors.primaryLight,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 0.1,
  },
  tabLabelActive: {
    color: Colors.primary,
    fontWeight: '800',
  },
  tabBadge: {
    position: 'absolute',
    top: 4,
    right: 12,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.danger,
    borderWidth: 1.5,
    borderColor: Colors.surface,
  },
});
