import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {formatClock, formatCountdown} from '../prayer/format';
import {ActiveSession, AudioMode, SilentWindow} from '../prayer/types';
import {Colors, Radius, Spacing} from '../theme';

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

const MODE_LABELS: Record<AudioMode, string> = {
  silent: 'Silent',
  vibrate: 'Vibrate',
  dnd: 'DND',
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
    const modeLabel = MODE_LABELS[activeSession.mode] ?? 'Silent';
    return (
      <View style={[styles.card, styles.silentCard]}>
        <View style={styles.liveBadgeSilent}>
          <View style={styles.dotAmber} />
          <Text style={styles.liveBadgeTextSilent}>
            {activeSession.isTest
              ? 'TEST SILENT'
              : `${modeLabel.toUpperCase()} FOR ${activeSession.label.toUpperCase()}`}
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
          <Text style={styles.restoreBtnText}>Restore Sound Now</Text>
        </Pressable>
      </View>
    );
  }

  if (!autoEnabled) {
    return (
      <View style={[styles.card, styles.mutedCard]}>
        <Text style={styles.mutedBadge}>AUTO-SILENT OFF</Text>
        <Text style={styles.mutedTitle}>Automatic silencing is paused</Text>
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
          <Text style={styles.primaryBtnText}>Turn On Auto-Silent</Text>
        </Pressable>
      </View>
    );
  }

  if (isPaused) {
    return (
      <View style={[styles.card, styles.mutedCard]}>
        <Text style={styles.pausedBadge}>PAUSED</Text>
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
          <Text style={styles.primaryBtnText}>Resume</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.card, styles.readyCard]}>
      <View style={styles.topRow}>
        <Text style={styles.nextLabel}>Next Silent Window</Text>
        <View style={styles.modePill}>
          <View style={styles.dotGreen} />
          <Text style={styles.modePillText}>{MODE_LABELS[audioMode]}</Text>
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
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    gap: 6,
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
    fontSize: 29,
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
    marginTop: 2,
  },
  heroSubDark: {
    color: Colors.textOnDarkMuted,
    fontSize: 14,
    marginTop: 2,
  },
  restoreBtn: {
    alignSelf: 'stretch',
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
    alignSelf: 'stretch',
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
