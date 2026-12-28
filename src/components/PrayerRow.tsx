import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {formatClock, formatSignedMinutes} from '../prayer/format';
import {SilentWindow} from '../prayer/types';
import {Colors, Radius, Spacing} from '../theme';
import {ToggleSwitch} from './ToggleSwitch';

interface PrayerRowProps {
  window: SilentWindow;
  use24Hour: boolean;
  isNext: boolean;
  isActive: boolean;
  isPast: boolean;
  masterEnabled: boolean;
  onToggle: (enabled: boolean) => void;
  onPressRow: () => void;
}

export function PrayerRow({
  window,
  use24Hour,
  isNext,
  isActive,
  isPast,
  masterEnabled,
  onToggle,
  onPressRow,
}: PrayerRowProps) {
  const durationMin = Math.round((window.endMs - window.startMs) / 60000);
  const offsetMin = Math.round((window.startMs - window.azanMs) / 60000);

  return (
    <Pressable
      onPress={onPressRow}
      style={({pressed}) => [
        styles.row,
        isActive && styles.rowActive,
        isNext && !isActive && styles.rowNext,
        isPast && !isActive && styles.rowPast,
        pressed && styles.rowPressed,
      ]}>
      <View style={styles.leftCol}>
        <View style={styles.titleLine}>
          <Text
            style={[
              styles.prayerName,
              (!window.enabled || !masterEnabled) && styles.disabledText,
            ]}>
            {window.label}
          </Text>
          {window.isJumuah ? (
            <View style={styles.jumuahBadge}>
              <Text style={styles.jumuahText}>Friday</Text>
            </View>
          ) : null}
          {isActive ? (
            <View style={styles.activeBadge}>
              <Text style={styles.activeText}>Silent Now</Text>
            </View>
          ) : isNext ? (
            <View style={styles.nextBadge}>
              <Text style={styles.nextText}>Next</Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.windowText}>
          {formatClock(window.startMs, use24Hour)} →{' '}
          {formatClock(window.endMs, use24Hour)}
        </Text>

        <Text style={styles.metaText}>
          Azan {formatClock(window.azanMs, use24Hour)} ·{' '}
          {formatSignedMinutes(offsetMin)} · {durationMin}m silent
        </Text>
      </View>

      <ToggleSwitch
        value={window.enabled && masterEnabled}
        disabled={!masterEnabled}
        onValueChange={onToggle}
        accessibilityLabel={`Auto-silent for ${window.label}`}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.md,
  },
  rowNext: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  rowActive: {
    borderColor: Colors.silentAccent,
    backgroundColor: Colors.accentLight,
  },
  rowPast: {
    opacity: 0.65,
  },
  rowPressed: {
    opacity: 0.9,
  },
  leftCol: {
    flex: 1,
    gap: 2,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  prayerName: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  disabledText: {
    color: Colors.textSubtle,
  },
  windowText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primary,
    fontVariant: ['tabular-nums'],
  },
  metaText: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  jumuahBadge: {
    backgroundColor: Colors.accentLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(201,150,59,0.4)',
  },
  jumuahText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#8C6214',
  },
  nextBadge: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  nextText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textOnDark,
  },
  activeBadge: {
    backgroundColor: Colors.silentBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  activeText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.silentAccent,
  },
});
