import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {formatClock, formatCountdown, formatDateKey} from '../prayer/format';
import {
  ActiveSession,
  AudioMode,
  MadhabId,
  SilentWindow,
} from '../prayer/types';
import {Colors, Radius, Spacing} from '../theme';
import {Icon, IconName} from './Icon';

interface StatusHeroProps {
  nowMs: number;
  use24Hour: boolean;
  autoEnabled: boolean;
  madhab: MadhabId;
  activeSession: ActiveSession | null;
  pausedUntilMs: number;
  todayWindows: SilentWindow[];
  nextWindow: SilentWindow | null;
  audioMode: AudioMode;
  onRestoreNow: () => void;
  onResume: () => void;
  onEnableAuto: () => void;
  onOpenPrayerSettings: () => void;
}

const MODE_META: Record<AudioMode, {label: string; icon: IconName}> = {
  silent: {label: 'Silent', icon: 'bell_off'},
  vibrate: {label: 'Vibrate', icon: 'vibrate'},
  dnd: {label: 'DND', icon: 'moon'},
};

export function StatusHero({
  nowMs,
  use24Hour,
  autoEnabled,
  madhab,
  activeSession,
  pausedUntilMs,
  todayWindows,
  nextWindow,
  audioMode,
  onRestoreNow,
  onResume,
  onEnableAuto,
  onOpenPrayerSettings,
}: StatusHeroProps) {
  const isPaused = pausedUntilMs > nowMs;
  const isSessionActive =
    activeSession != null && activeSession.endMs > nowMs;
  const modeMeta = MODE_META[audioMode];
  const isTomorrow =
    nextWindow != null &&
    formatDateKey(new Date(nextWindow.startMs)) !==
      formatDateKey(new Date(nowMs));
  const jurisdictionLabel = madhab === 'hanafi' ? 'Hanafi' : 'Shafi';
  const sunriseMs = todayWindows[0]?.sunriseMs;

  return (
    <View
      style={[
        styles.card,
        isSessionActive ? styles.silentCard : styles.readyCard,
      ]}>
      <View
        style={
          isSessionActive ? styles.geoArcOuterSilent : styles.geoArcOuter
        }
      />
      {!isSessionActive ? <View style={styles.geoArcInner} /> : null}

      {/* Top countdown / live status */}
      {isSessionActive && activeSession ? (
        <View style={styles.topBlock}>
          <View style={styles.topRow}>
            <View style={styles.liveBadgeSilent}>
              <Icon
                name={(MODE_META[activeSession.mode] ?? modeMeta).icon}
                size={12}
                color={Colors.silentAccent}
              />
              <Text style={styles.liveBadgeTextSilent}>
                {activeSession.isTest
                  ? 'TEST SILENT'
                  : `${(MODE_META[activeSession.mode] ?? modeMeta).label.toUpperCase()} · ${activeSession.label.toUpperCase()}`}
              </Text>
            </View>
            <Text style={styles.jurisdictionPill}>{jurisdictionLabel}</Text>
          </View>

          <Text style={styles.countdownAmber}>
            {formatCountdown(activeSession.endMs, nowMs)}
          </Text>
          <Text style={styles.heroSubDark}>
            Sound returns automatically at{' '}
            {formatClock(activeSession.endMs, use24Hour)}
          </Text>

          <Pressable
            accessibilityRole="button"
            onPress={onRestoreNow}
            style={({pressed}) => [
              styles.restoreBtn,
              pressed && styles.btnPressed,
            ]}>
            <Icon name="volume" size={16} color={Colors.silentBg} />
            <Text style={styles.restoreBtnText}>Restore Sound Now</Text>
          </Pressable>
        </View>
      ) : !autoEnabled ? (
        <View style={styles.topBlock}>
          <View style={styles.topRow}>
            <View style={styles.offPill}>
              <Icon name="bell_off" size={12} color="#FCA5A5" />
              <Text style={styles.offPillText}>AUTO-SILENT OFF</Text>
            </View>
            <Text style={styles.jurisdictionPill}>{jurisdictionLabel}</Text>
          </View>
          <Text style={styles.heroTitleSmall}>Silencing paused</Text>
          <Pressable
            accessibilityRole="button"
            onPress={onEnableAuto}
            style={({pressed}) => [
              styles.resumeBtnDark,
              pressed && styles.btnPressed,
            ]}>
            <Icon name="bell" size={15} color={Colors.surfaceDark} />
            <Text style={styles.resumeBtnDarkText}>Turn On Auto-Silent</Text>
          </Pressable>
        </View>
      ) : isPaused ? (
        <View style={styles.topBlock}>
          <View style={styles.topRow}>
            <View style={styles.liveBadgeSilent}>
              <Icon name="clock" size={12} color={Colors.silentAccent} />
              <Text style={styles.liveBadgeTextSilent}>
                PAUSED UNTIL {formatClock(pausedUntilMs, use24Hour)}
              </Text>
            </View>
            <Text style={styles.jurisdictionPill}>{jurisdictionLabel}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={onResume}
            style={({pressed}) => [
              styles.restoreBtn,
              pressed && styles.btnPressed,
            ]}>
            <Icon name="refresh" size={15} color={Colors.silentBg} />
            <Text style={styles.restoreBtnText}>Resume Schedule</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.topBlock}>
          <View style={styles.topRow}>
            <View style={styles.nextLabelRow}>
              <Text style={styles.nextLabel}>Next Silent Window</Text>
              {isTomorrow ? (
                <View style={styles.tomorrowChip}>
                  <Text style={styles.tomorrowText}>Tomorrow</Text>
                </View>
              ) : null}
            </View>
            <View style={styles.modePill}>
              <Icon name={modeMeta.icon} size={12} color="#4ADE80" />
              <Text style={styles.modePillText}>{modeMeta.label}</Text>
            </View>
          </View>

          {nextWindow ? (
            <>
              <View style={styles.nextMainRow}>
                <Text style={styles.heroTitle}>{nextWindow.label}</Text>
                <Text style={styles.countdown}>
                  {formatCountdown(nextWindow.startMs, nowMs)}
                </Text>
              </View>
              <Text style={styles.heroSubDark}>
                Silent {formatClock(nextWindow.startMs, use24Hour)} –{' '}
                {formatClock(nextWindow.endMs, use24Hour)} ·{' '}
                {Math.round((nextWindow.endMs - nextWindow.startMs) / 60000)}m
              </Text>
            </>
          ) : (
            <Text style={styles.heroTitleSmall}>All done for today</Text>
          )}
        </View>
      )}

      {/* Embedded daily namaz start & end timetable */}
      <View style={styles.tableDivider} />

      <View style={styles.tableHeader}>
        <Text style={styles.tableTitle}>
          Today&apos;s Namaz (Start – End)
        </Text>
        <Pressable
          onPress={onOpenPrayerSettings}
          hitSlop={8}
          style={styles.jurisdictionBtn}>
          <Text style={styles.jurisdictionText}>{jurisdictionLabel}</Text>
          <Icon name="chevron_right" size={12} color="#A7F3D0" />
        </Pressable>
      </View>

      <View style={styles.prayerTable}>
        {todayWindows.map(win => {
          const isActive =
            activeSession?.prayer === win.prayer &&
            activeSession.endMs > nowMs;
          const isNext = nextWindow?.id === win.id && !isSessionActive;
          const isCurrentWindow =
            nowMs >= win.prayerStartMs && nowMs < win.prayerEndMs;
          const isOff = !autoEnabled || !win.enabled;

          return (
            <View
              key={win.id}
              style={[
                styles.prayerLine,
                isActive && styles.prayerLineActive,
                (isNext || isCurrentWindow) &&
                  !isActive &&
                  styles.prayerLineHighlight,
              ]}>
              <View style={styles.prayerNameCol}>
                <View
                  style={[
                    styles.dot,
                    isActive
                      ? styles.dotActive
                      : isNext || isCurrentWindow
                      ? styles.dotNext
                      : isOff
                      ? styles.dotOff
                      : styles.dotIdle,
                  ]}
                />
                <Text
                  style={[
                    styles.prayerName,
                    isOff && styles.prayerDim,
                  ]}
                  numberOfLines={1}>
                  {win.label}
                </Text>
                {win.isJumuah ? (
                  <Text style={styles.miniTag}>Fri</Text>
                ) : win.isTaraweeh ? (
                  <Text style={styles.miniTag}>Ram</Text>
                ) : null}
              </View>

              <Text
                style={[
                  styles.prayerRange,
                  (isNext || isCurrentWindow) && styles.prayerRangeHighlight,
                  isActive && styles.prayerRangeActive,
                  isOff && styles.prayerDim,
                ]}>
                {formatClock(win.prayerStartMs, use24Hour)} –{' '}
                {formatClock(win.prayerEndMs, use24Hour)}
              </Text>
            </View>
          );
        })}
      </View>

      {sunriseMs ? (
        <View style={styles.footerRow}>
          <Text style={styles.footerMeta}>
            Sunrise {formatClock(sunriseMs, use24Hour)}
          </Text>
          <Text style={styles.footerMeta}>
            Isha ends at next Fajr
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    gap: Spacing.xs,
    overflow: 'hidden',
    elevation: 5,
    shadowColor: '#0D2E25',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: {width: 0, height: 6},
  },
  readyCard: {
    backgroundColor: Colors.surfaceDark,
  },
  silentCard: {
    backgroundColor: Colors.silentBg,
    borderWidth: 1,
    borderColor: 'rgba(229, 178, 93, 0.4)',
  },
  geoArcOuter: {
    position: 'absolute',
    right: -50,
    top: -50,
    width: 170,
    height: 170,
    borderRadius: 85,
    borderWidth: 1,
    borderColor: 'rgba(167, 243, 208, 0.10)',
  },
  geoArcInner: {
    position: 'absolute',
    right: -20,
    top: -20,
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: 'rgba(167, 243, 208, 0.05)',
  },
  geoArcOuterSilent: {
    position: 'absolute',
    right: -40,
    bottom: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(229, 178, 93, 0.08)',
  },
  topBlock: {
    gap: 4,
    paddingBottom: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  nextLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  nextLabel: {
    color: Colors.textOnDarkMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  tomorrowChip: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  tomorrowText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#A7F3D0',
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    gap: 5,
  },
  modePillText: {
    color: Colors.textOnDark,
    fontSize: 11,
    fontWeight: '700',
  },
  offPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(248,113,113,0.18)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    gap: 5,
  },
  offPillText: {
    color: '#FCA5A5',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  jurisdictionPill: {
    color: Colors.textOnDarkMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  liveBadgeSilent: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(229,178,93,0.16)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    gap: 5,
  },
  liveBadgeTextSilent: {
    color: Colors.silentAccent,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  nextMainRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  heroTitle: {
    color: Colors.textOnDark,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  heroTitleSmall: {
    color: Colors.textOnDark,
    fontSize: 20,
    fontWeight: '700',
    marginTop: 2,
  },
  countdown: {
    color: '#A7F3D0',
    fontSize: 24,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  countdownAmber: {
    color: Colors.silentAccent,
    fontSize: 34,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  heroSubDark: {
    color: Colors.textOnDarkMuted,
    fontSize: 13,
  },
  restoreBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
    backgroundColor: Colors.silentAccent,
    paddingVertical: 10,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  restoreBtnText: {
    color: Colors.silentBg,
    fontSize: 13,
    fontWeight: '700',
  },
  resumeBtnDark: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 7,
    marginTop: 6,
    backgroundColor: '#A7F3D0',
    paddingVertical: 10,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  resumeBtnDarkText: {
    color: Colors.surfaceDark,
    fontSize: 13,
    fontWeight: '700',
  },
  tableDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginVertical: 6,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  tableTitle: {
    color: Colors.textOnDarkMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  jurisdictionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: 'rgba(255,255,255,0.10)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  jurisdictionText: {
    color: '#A7F3D0',
    fontSize: 11,
    fontWeight: '700',
  },
  prayerTable: {
    gap: 3,
  },
  prayerLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: Radius.sm,
    gap: Spacing.sm,
  },
  prayerLineHighlight: {
    backgroundColor: 'rgba(167, 243, 208, 0.12)',
  },
  prayerLineActive: {
    backgroundColor: 'rgba(229, 178, 93, 0.18)',
  },
  prayerNameCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotNext: {
    backgroundColor: '#4ADE80',
  },
  dotActive: {
    backgroundColor: Colors.silentAccent,
  },
  dotOff: {
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  dotIdle: {
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  prayerName: {
    color: Colors.textOnDark,
    fontSize: 13,
    fontWeight: '700',
  },
  miniTag: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.silentAccent,
    backgroundColor: 'rgba(229, 178, 93, 0.18)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: Radius.pill,
  },
  prayerRange: {
    color: Colors.textOnDarkMuted,
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  prayerRangeHighlight: {
    color: '#A7F3D0',
    fontWeight: '700',
  },
  prayerRangeActive: {
    color: Colors.silentAccent,
    fontWeight: '700',
  },
  prayerDim: {
    opacity: 0.45,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 6,
    marginTop: 2,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  footerMeta: {
    color: 'rgba(178, 206, 196, 0.72)',
    fontSize: 10,
    fontWeight: '500',
  },
  btnPressed: {
    opacity: 0.85,
  },
});
