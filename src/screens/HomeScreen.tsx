import React from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {PrayerRow} from '../components/PrayerRow';
import {StatusHero} from '../components/StatusHero';
import {formatDateHeader} from '../prayer/format';
import {
  AppSettings,
  NativeStatus,
  PrayerKey,
  SilentWindow,
} from '../prayer/types';
import {Colors, Radius, Spacing} from '../theme';

interface HomeScreenProps {
  nowMs: number;
  settings: AppSettings;
  status: NativeStatus;
  todayWindows: SilentWindow[];
  nextWindow: SilentWindow | null;
  onTogglePrayer: (prayer: PrayerKey, enabled: boolean) => void;
  onToggleMaster: (enabled: boolean) => void;
  onSilenceNow: () => void;
  onTestCycle: () => void;
  onTogglePauseToday: () => void;
  onRestoreNow: () => void;
  onOpenSchedule: () => void;
  onOpenSetup: () => void;
}

export function HomeScreen({
  nowMs,
  settings,
  status,
  todayWindows,
  nextWindow,
  onTogglePrayer,
  onToggleMaster,
  onSilenceNow,
  onTestCycle,
  onTogglePauseToday,
  onRestoreNow,
  onOpenSchedule,
  onOpenSetup,
}: HomeScreenProps) {
  const isPaused = status.pausedUntilMs > nowMs;
  const isSessionActive =
    status.activeSession != null && status.activeSession.endMs > nowMs;
  const missingCriticalPermission =
    status.nativeAvailable &&
    (!status.permissions.dndAccess || !status.permissions.exactAlarm);

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>NamazSilent</Text>
          <Text style={styles.date}>{formatDateHeader(nowMs)}</Text>
        </View>
        <Pressable
          onPress={onOpenSetup}
          style={({pressed}) => [styles.cityPill, pressed && styles.pressed]}>
          <Text style={styles.cityPillText} numberOfLines={1}>
            {settings.location.label.split(',')[0]}
          </Text>
        </Pressable>
      </View>

      {missingCriticalPermission ? (
        <Pressable
          onPress={onOpenSetup}
          style={({pressed}) => [
            styles.warningBanner,
            pressed && styles.pressed,
          ]}>
          <View style={styles.warningTextCol}>
            <Text style={styles.warningTitle}>Action needed for auto-silent</Text>
            <Text style={styles.warningSub}>
              {!status.permissions.dndAccess
                ? 'Grant Do Not Disturb access so Android allows Silent mode.'
                : 'Allow Exact Alarms so silence starts on the exact minute.'}
            </Text>
          </View>
          <Text style={styles.warningCta}>Fix ›</Text>
        </Pressable>
      ) : null}

      <StatusHero
        nowMs={nowMs}
        use24Hour={settings.use24Hour}
        autoEnabled={settings.autoEnabled}
        ringerMode={status.ringerMode}
        activeSession={status.activeSession}
        pausedUntilMs={status.pausedUntilMs}
        nextWindow={nextWindow}
        audioMode={settings.audioMode}
        scheduledCount={status.scheduledWindowCount}
        onRestoreNow={onRestoreNow}
        onResume={onTogglePauseToday}
        onEnableAuto={() => onToggleMaster(true)}
      />

      <View style={styles.quickRow}>
        <Pressable
          onPress={onSilenceNow}
          disabled={isSessionActive}
          style={({pressed}) => [
            styles.quickBtn,
            isSessionActive && styles.quickDisabled,
            pressed && styles.pressed,
          ]}>
          <Text style={styles.quickBtnTitle}>
            Silence {settings.defaultDurationMinutes}m
          </Text>
          <Text style={styles.quickBtnSub}>Start now</Text>
        </Pressable>

        <Pressable
          onPress={onTogglePauseToday}
          style={({pressed}) => [
            styles.quickBtn,
            isPaused && styles.quickBtnActive,
            pressed && styles.pressed,
          ]}>
          <Text
            style={[
              styles.quickBtnTitle,
              isPaused && styles.quickBtnTitleActive,
            ]}>
            {isPaused ? 'Resume' : 'Pause Today'}
          </Text>
          <Text
            style={[styles.quickBtnSub, isPaused && styles.quickBtnSubActive]}>
            {isPaused ? 'Re-arm alarms' : 'Skip until midnight'}
          </Text>
        </Pressable>

        <Pressable
          onPress={onTestCycle}
          disabled={isSessionActive}
          style={({pressed}) => [
            styles.quickBtn,
            isSessionActive && styles.quickDisabled,
            pressed && styles.pressed,
          ]}>
          <Text style={styles.quickBtnTitle}>Test 15s</Text>
          <Text style={styles.quickBtnSub}>Try auto-restore</Text>
        </Pressable>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Today&apos;s Prayers</Text>
        <Pressable onPress={onOpenSchedule} hitSlop={8}>
          <Text style={styles.sectionAction}>Edit times ›</Text>
        </Pressable>
      </View>

      <View style={styles.list}>
        {todayWindows.map(win => {
          const isActive =
            status.activeSession?.prayer === win.prayer &&
            status.activeSession.endMs > nowMs;
          const isNext = nextWindow?.id === win.id;
          const isPast = win.endMs <= nowMs;
          return (
            <PrayerRow
              key={win.id}
              window={win}
              use24Hour={settings.use24Hour}
              isActive={isActive}
              isNext={isNext}
              isPast={isPast}
              masterEnabled={settings.autoEnabled}
              onToggle={enabled => onTogglePrayer(win.prayer, enabled)}
              onPressRow={onOpenSchedule}
            />
          );
        })}
      </View>

      <Text style={styles.footerNote}>
        {settings.method === 'karachi' ? 'Karachi (UIS)' : settings.method} ·{' '}
        {settings.madhab === 'hanafi' ? 'Hanafi' : 'Shafi'} · 100% offline
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  brand: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  date: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 1,
  },
  cityPill: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    maxWidth: 150,
  },
  cityPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primary,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.accentLight,
    borderWidth: 1,
    borderColor: 'rgba(201,150,59,0.5)',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
  },
  warningTextCol: {
    flex: 1,
  },
  warningTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6E4B0A',
  },
  warningSub: {
    fontSize: 12,
    color: '#845D18',
    marginTop: 2,
  },
  warningCta: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6E4B0A',
  },
  quickRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  quickBtn: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    paddingVertical: 11,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  quickBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  quickDisabled: {
    opacity: 0.45,
  },
  quickBtnTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  quickBtnTitleActive: {
    color: Colors.textOnDark,
  },
  quickBtnSub: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 2,
    textAlign: 'center',
  },
  quickBtnSubActive: {
    color: Colors.textOnDarkMuted,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  sectionAction: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primary,
  },
  list: {
    gap: Spacing.sm,
  },
  footerNote: {
    textAlign: 'center',
    fontSize: 12,
    color: Colors.textSubtle,
    marginTop: Spacing.sm,
  },
  pressed: {
    opacity: 0.8,
  },
});
