import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {formatClock, formatCountdown} from '../prayer/format';
import {
  ActiveSession,
  AudioMode,
  SilentWindow,
} from '../prayer/types';
import {Colors, Radius, Spacing} from '../theme';

interface StatusHeroProps {
  nowMs: number;
  use24Hour: boolean;
  autoEnabled: boolean;
  ringerMode: 'silent' | 'vibrate' | 'normal' | 'unknown';
  activeSession: ActiveSession | null;
  pausedUntilMs: number;
  nextWindow: SilentWindow | null;
  audioMode: AudioMode;
  scheduledCount: number;
  onRestoreNow: () => void;
  onResume: () => void;
  onEnableAuto: () => void;
}

const MODE_LABELS: Record<AudioMode, string> = {
  silent: 'Silent',
  vibrate: 'Vibrate',
  dnd: 'DND',
};

const RINGER_LABELS: Record<StatusHeroProps['ringerMode'], string> = {
  normal: 'Sound On',
  silent: 'Silent',
  vibrate: 'Vibrate',
  unknown: 'Unknown',
};

export function StatusHero({
  nowMs,
  use24Hour,
  autoEnabled,
  ringerMode,
  activeSession,
  pausedUntilMs,
  nextWindow,
  audioMode,
  scheduledCount,
  onRestoreNow,
  onResume,
  onEnableAuto,
}: StatusHeroProps) {
  const isPaused = pausedUntilMs > nowMs;

  if (activeSession && activeSession.endMs > nowMs) {
    const modeLabel = MODE_LABELS[activeSession.mode] ?? 'Silent';
    return (
      <View style={[styles.card, styles.silentCard]}>
        <View style={styles.topRow}>
          <View style={styles.liveBadgeSilent}>
            <View style={styles.dotAmber} />
            <Text style={styles.liveBadgeTextSilent}>
              {activeSession.isTest ? 'TEST ACTIVE' : `${modeLabel.toUpperCase()} ACTIVE`}
            </Text>
          </View>
          <Text style={styles.modeChipDark}>
            Phone: {RINGER_LABELS[ringerMode]}
          </Text>
        </View>

        <Text style={styles.heroTitle}>{activeSession.label}</Text>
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
          <Text style={styles.restoreBtnText}>Restore Sound Now</Text>
        </Pressable>
      </View>
    );
  }

  if (!autoEnabled) {
    return (
      <View style={[styles.card, styles.mutedCard]}>
        <View style={styles.topRow}>
          <Text style={styles.mutedBadge}>AUTO-SILENT OFF</Text>
          <Text style={styles.modeChipLight}>
            Phone: {RINGER_LABELS[ringerMode]}
          </Text>
        </View>
        <Text style={styles.mutedTitle}>Automatic silencing is turned off</Text>
        <Text style={styles.mutedSub}>
          Turn it back on to silence your phone automatically during namaz.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={onEnableAuto}
          style={({pressed}) => [
            styles.primaryBtn,
            pressed && styles.btnPressed,
          ]}>
          <Text style={styles.primaryBtnText}>Enable Auto-Silent</Text>
        </Pressable>
      </View>
    );
  }

  if (isPaused) {
    return (
      <View style={[styles.card, styles.mutedCard]}>
        <View style={styles.topRow}>
          <Text style={styles.pausedBadge}>PAUSED</Text>
          <Text style={styles.modeChipLight}>
            Phone: {RINGER_LABELS[ringerMode]}
          </Text>
        </View>
        <Text style={styles.mutedTitle}>
          Paused until {formatClock(pausedUntilMs, use24Hour)}
        </Text>
        <Text style={styles.mutedSub}>
          Upcoming prayers will not silence your phone until resumed.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={onResume}
          style={({pressed}) => [
            styles.primaryBtn,
            pressed && styles.btnPressed,
          ]}>
          <Text style={styles.primaryBtnText}>Resume Schedule Now</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.card, styles.readyCard]}>
      <View style={styles.topRow}>
        <View style={styles.liveBadgeReady}>
          <View style={styles.dotGreen} />
          <Text style={styles.liveBadgeTextReady}>ARMED · {MODE_LABELS[audioMode].toUpperCase()}</Text>
        </View>
        <Text style={styles.modeChipDark}>
          Phone: {RINGER_LABELS[ringerMode]}
        </Text>
      </View>

      {nextWindow ? (
        <>
          <Text style={styles.nextLabel}>Next Silent Window</Text>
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
          <Text style={styles.heroTitle}>No upcoming prayers</Text>
          <Text style={styles.heroSubDark}>
            Enable at least one prayer below to schedule auto-silent windows.
          </Text>
        </>
      )}

      <View style={styles.footerMeta}>
        <Text style={styles.footerMetaText}>
          {scheduledCount > 0
            ? `${scheduledCount} offline windows scheduled`
            : 'No windows scheduled'}
        </Text>
        <Text style={styles.footerMetaText}>Runs when app is closed</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    gap: Spacing.sm,
  },
  readyCard: {
    backgroundColor: Colors.surfaceDark,
  },
  silentCard: {
    backgroundColor: Colors.silentBg,
    borderWidth: 1,
    borderColor: 'rgba(229, 178, 93, 0.35)',
  },
  mutedCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  liveBadgeReady: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    gap: 6,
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
  dotGreen: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#4ADE80',
  },
  dotAmber: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.silentAccent,
  },
  liveBadgeTextReady: {
    color: Colors.textOnDark,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  liveBadgeTextSilent: {
    color: Colors.silentAccent,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  modeChipDark: {
    color: Colors.textOnDarkMuted,
    fontSize: 12,
    fontWeight: '500',
  },
  modeChipLight: {
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: '500',
  },
  nextLabel: {
    color: Colors.textOnDarkMuted,
    fontSize: 12,
    fontWeight: '500',
  },
  nextMainRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  heroTitle: {
    color: Colors.textOnDark,
    fontSize: 28,
    fontWeight: '700',
  },
  countdown: {
    color: '#A7F3D0',
    fontSize: 24,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  countdownAmber: {
    color: Colors.silentAccent,
    fontSize: 38,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  heroSubDark: {
    color: Colors.textOnDarkMuted,
    fontSize: 14,
  },
  footerMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
  },
  footerMetaText: {
    color: Colors.textOnDarkMuted,
    fontSize: 11,
  },
  restoreBtn: {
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
    color: Colors.danger,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    backgroundColor: Colors.dangerLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  pausedBadge: {
    color: '#8C6214',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    backgroundColor: Colors.accentLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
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
    marginTop: Spacing.xs,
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
