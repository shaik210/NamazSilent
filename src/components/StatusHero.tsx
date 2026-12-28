import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {formatClock, formatCountdown, formatDateKey} from '../prayer/format';
import {ActiveSession, AudioMode, SilentWindow} from '../prayer/types';
import {Colors, Radius, Spacing} from '../theme';
import {Icon, IconName} from './Icon';

interface StatusHeroProps {
  nowMs: number;
  use24Hour: boolean;
  autoEnabled: boolean;
  activeSession: ActiveSession | null;
  pausedUntilMs: number;
  nextWindow: SilentWindow | null;
  audioMode: AudioMode;
  onRestoreNow: () => void;
  onResume: () => void;
  onEnableAuto: () => void;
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
  activeSession,
  pausedUntilMs,
  nextWindow,
  audioMode,
  onRestoreNow,
  onResume,
  onEnableAuto,
}: StatusHeroProps) {
  const isPaused = pausedUntilMs > nowMs;

  if (activeSession && activeSession.endMs > nowMs) {
    const meta = MODE_META[activeSession.mode] ?? MODE_META.silent;
    return (
      <View style={[styles.card, styles.silentCard]}>
        <View style={styles.geoArcOuterSilent} />
        <View style={styles.liveBadgeSilent}>
          <Icon name={meta.icon} size={13} color={Colors.silentAccent} />
          <Text style={styles.liveBadgeTextSilent}>
            {activeSession.isTest
              ? 'TEST SILENT'
              : `${meta.label.toUpperCase()} · ${activeSession.label.toUpperCase()}`}
          </Text>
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
    );
  }

  if (!autoEnabled) {
    return (
      <View style={[styles.card, styles.mutedCard]}>
        <View style={styles.mutedBadge}>
          <Icon name="bell_off" size={12} color={Colors.danger} />
          <Text style={styles.mutedBadgeText}>AUTO-SILENT OFF</Text>
        </View>
        <Text style={styles.mutedTitle}>Automatic silencing is turned off</Text>
        <Text style={styles.mutedSub}>
          Turn it back on whenever you want your phone silenced for namaz.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={onEnableAuto}
          style={({pressed}) => [
            styles.primaryBtn,
            pressed && styles.btnPressed,
          ]}>
          <Icon name="bell" size={15} color={Colors.textOnDark} />
          <Text style={styles.primaryBtnText}>Turn On Auto-Silent</Text>
        </Pressable>
      </View>
    );
  }

  if (isPaused) {
    return (
      <View style={[styles.card, styles.mutedCard]}>
        <View style={styles.pausedBadge}>
          <Icon name="clock" size={12} color="#8C6214" />
          <Text style={styles.pausedBadgeText}>PAUSED</Text>
        </View>
        <Text style={styles.mutedTitle}>
          Paused until {formatClock(pausedUntilMs, use24Hour)}
        </Text>
        <Text style={styles.mutedSub}>
          Prayers won&apos;t silence your phone until you resume.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={onResume}
          style={({pressed}) => [
            styles.primaryBtn,
            pressed && styles.btnPressed,
          ]}>
          <Icon name="refresh" size={15} color={Colors.textOnDark} />
          <Text style={styles.primaryBtnText}>Resume Schedule</Text>
        </Pressable>
      </View>
    );
  }

  const modeMeta = MODE_META[audioMode];
  const isTomorrow =
    nextWindow != null &&
    formatDateKey(new Date(nextWindow.startMs)) !==
      formatDateKey(new Date(nowMs));

  return (
    <View style={[styles.card, styles.readyCard]}>
      {/* Subtle geometric depth rings */}
      <View style={styles.geoArcOuter} />
      <View style={styles.geoArcInner} />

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
            {formatClock(nextWindow.startMs, use24Hour)} →{' '}
            {formatClock(nextWindow.endMs, use24Hour)} ·{' '}
            {Math.round((nextWindow.endMs - nextWindow.startMs) / 60000)} min
          </Text>
        </>
      ) : (
        <>
          <Text style={styles.heroTitle}>All done for today</Text>
          <Text style={styles.heroSubDark}>
            Enable prayers in Settings to schedule auto-silent windows.
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    gap: Spacing.xs,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#0D2E25',
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: {width: 0, height: 5},
  },
  readyCard: {
    backgroundColor: Colors.surfaceDark,
  },
  silentCard: {
    backgroundColor: Colors.silentBg,
    borderWidth: 1,
    borderColor: 'rgba(229, 178, 93, 0.35)',
    alignItems: 'flex-start',
  },
  mutedCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'flex-start',
    gap: Spacing.sm,
    elevation: 2,
    shadowOpacity: 0.06,
  },
  geoArcOuter: {
    position: 'absolute',
    right: -46,
    top: -46,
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
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(229, 178, 93, 0.08)',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    gap: Spacing.sm,
  },
  nextLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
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
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    gap: 5,
  },
  modePillText: {
    color: Colors.textOnDark,
    fontSize: 11,
    fontWeight: '700',
  },
  liveBadgeSilent: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(229,178,93,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    gap: 6,
  },
  liveBadgeTextSilent: {
    color: Colors.silentAccent,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  nextLabel: {
    color: Colors.textOnDarkMuted,
    fontSize: 13,
    fontWeight: '500',
  },
  nextMainRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  heroTitle: {
    color: Colors.textOnDark,
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  countdown: {
    color: '#A7F3D0',
    fontSize: 25,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  countdownAmber: {
    color: Colors.silentAccent,
    fontSize: 38,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  heroSubDark: {
    color: Colors.textOnDarkMuted,
    fontSize: 14,
    marginTop: 2,
  },
  restoreBtn: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: Spacing.sm,
    backgroundColor: Colors.silentAccent,
    paddingVertical: 12,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  restoreBtnText: {
    color: Colors.silentBg,
    fontSize: 14,
    fontWeight: '700',
  },
  mutedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.dangerLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  mutedBadgeText: {
    color: Colors.danger,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  pausedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.accentLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  pausedBadgeText: {
    color: '#8C6214',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  mutedTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: Colors.text,
  },
  mutedSub: {
    fontSize: 13,
    color: Colors.textMuted,
    lineHeight: 19,
  },
  primaryBtn: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: Colors.textOnDark,
    fontSize: 14,
    fontWeight: '700',
  },
  btnPressed: {
    opacity: 0.85,
  },
});
