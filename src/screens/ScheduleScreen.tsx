import React from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {StepperRow} from '../components/StepperRow';
import {ToggleSwitch} from '../components/ToggleSwitch';
import {clamp} from '../prayer/calculator';
import {formatSignedMinutes} from '../prayer/format';
import {
  AppSettings,
  AudioMode,
  PRAYER_LABELS,
  PRAYER_ORDER,
  PrayerKey,
  RestorePolicy,
} from '../prayer/types';
import {Colors, Radius, Spacing} from '../theme';

interface ScheduleScreenProps {
  settings: AppSettings;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onUpdatePrayer: (
    prayer: PrayerKey,
    patch: Partial<AppSettings['prayers'][PrayerKey]>,
  ) => void;
  onApplyDefaultToAll: () => void;
}

const AUDIO_MODES: Array<{id: AudioMode; label: string; hint: string}> = [
  {id: 'silent', label: 'Silent', hint: 'Mutes ring & notifications'},
  {id: 'vibrate', label: 'Vibrate', hint: 'Keeps vibration only'},
  {id: 'dnd', label: 'DND', hint: 'Priority Do Not Disturb'},
];

const RESTORE_MODES: Array<{id: RestorePolicy; label: string}> = [
  {id: 'always_normal', label: 'Always Sound On'},
  {id: 'restore_previous', label: 'Restore Previous'},
];

export function ScheduleScreen({
  settings,
  onUpdate,
  onUpdatePrayer,
  onApplyDefaultToAll,
}: ScheduleScreenProps) {
  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Schedule & Audio</Text>
      <Text style={styles.subtitle}>
        Tune silent durations, Jama&apos;at delays, and how sound restores after
        namaz.
      </Text>

      <View style={styles.card}>
        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Text style={styles.cardHeading}>Auto-Silent Enabled</Text>
            <Text style={styles.helper}>
              Automatically silence phone for enabled prayers
            </Text>
          </View>
          <ToggleSwitch
            value={settings.autoEnabled}
            onValueChange={autoEnabled => onUpdate({autoEnabled})}
            accessibilityLabel="Auto-Silent Enabled"
          />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardHeading}>Audio & Restore Mode</Text>
        <View style={styles.segmentRow}>
          {AUDIO_MODES.map(item => {
            const active = settings.audioMode === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => onUpdate({audioMode: item.id})}
                style={[styles.segment, active && styles.segmentActive]}>
                <Text
                  style={[
                    styles.segmentText,
                    active && styles.segmentTextActive,
                  ]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.helper}>
          {AUDIO_MODES.find(m => m.id === settings.audioMode)?.hint}. Alarms
          always continue to ring.
        </Text>

        <View style={styles.divider} />

        <Text style={styles.subHeading}>After Namaz Finishes</Text>
        <View style={styles.segmentRow}>
          {RESTORE_MODES.map(item => {
            const active = settings.restorePolicy === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => onUpdate({restorePolicy: item.id})}
                style={[styles.segment, active && styles.segmentActive]}>
                <Text
                  style={[
                    styles.segmentText,
                    active && styles.segmentTextActive,
                  ]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.helper}>
          {settings.restorePolicy === 'always_normal'
            ? 'Turns ring & notification sound back on after every prayer.'
            : 'Returns phone to whatever mode it was in right before prayer.'}
        </Text>

        <View style={styles.divider} />

        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Text style={styles.rowLabel}>Mute media volume</Text>
            <Text style={styles.helper}>
              Silences videos/audio and restores prior volume after
            </Text>
          </View>
          <ToggleSwitch
            value={settings.muteMedia}
            onValueChange={muteMedia => onUpdate({muteMedia})}
            accessibilityLabel="Mute media volume"
          />
        </View>

        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Text style={styles.rowLabel}>Quiet status notifications</Text>
            <Text style={styles.helper}>
              Shows live silent banner with &quot;Restore Sound Now&quot;
            </Text>
          </View>
          <ToggleSwitch
            value={settings.notifyOnTransition}
            onValueChange={notifyOnTransition => onUpdate({notifyOnTransition})}
            accessibilityLabel="Quiet status notifications"
          />
        </View>

        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Text style={styles.rowLabel}>24-hour clock format</Text>
          </View>
          <ToggleSwitch
            value={settings.use24Hour}
            onValueChange={use24Hour => onUpdate({use24Hour})}
            accessibilityLabel="24-hour clock format"
          />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardHeading}>Default Duration</Text>
        <StepperRow
          label="Silent length"
          hint="Recommended: 15–16 min for daily prayers"
          valueText={`${settings.defaultDurationMinutes} min`}
          canDecrement={settings.defaultDurationMinutes > 5}
          canIncrement={settings.defaultDurationMinutes < 90}
          onDecrement={() =>
            onUpdate({
              defaultDurationMinutes: clamp(
                settings.defaultDurationMinutes - 1,
                5,
                90,
              ),
            })
          }
          onIncrement={() =>
            onUpdate({
              defaultDurationMinutes: clamp(
                settings.defaultDurationMinutes + 1,
                5,
                90,
              ),
            })
          }
        />
        <Pressable
          onPress={onApplyDefaultToAll}
          style={({pressed}) => [
            styles.secondaryBtn,
            pressed && styles.pressed,
          ]}>
          <Text style={styles.secondaryBtnText}>
            Apply {settings.defaultDurationMinutes} min to all 5 prayers
          </Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Text style={styles.cardHeading}>Friday Jumu&apos;ah Override</Text>
            <Text style={styles.helper}>
              Uses custom timing instead of Dhuhr on Fridays
            </Text>
          </View>
          <ToggleSwitch
            value={settings.jumuahEnabled}
            onValueChange={jumuahEnabled => onUpdate({jumuahEnabled})}
            accessibilityLabel="Friday Jumuah override"
          />
        </View>

        {settings.jumuahEnabled ? (
          <>
            <View style={styles.divider} />
            <StepperRow
              label="Start after Dhuhr Azan"
              hint="Shift to match Friday khutbah time"
              valueText={formatSignedMinutes(settings.jumuahOffsetMinutes)}
              canDecrement={settings.jumuahOffsetMinutes > -10}
              canIncrement={settings.jumuahOffsetMinutes < 90}
              onDecrement={() =>
                onUpdate({
                  jumuahOffsetMinutes: clamp(
                    settings.jumuahOffsetMinutes - 5,
                    -10,
                    90,
                  ),
                })
              }
              onIncrement={() =>
                onUpdate({
                  jumuahOffsetMinutes: clamp(
                    settings.jumuahOffsetMinutes + 5,
                    -10,
                    90,
                  ),
                })
              }
            />
            <StepperRow
              label="Jumu'ah duration"
              valueText={`${settings.jumuahDurationMinutes} min`}
              canDecrement={settings.jumuahDurationMinutes > 10}
              canIncrement={settings.jumuahDurationMinutes < 120}
              onDecrement={() =>
                onUpdate({
                  jumuahDurationMinutes: clamp(
                    settings.jumuahDurationMinutes - 5,
                    10,
                    120,
                  ),
                })
              }
              onIncrement={() =>
                onUpdate({
                  jumuahDurationMinutes: clamp(
                    settings.jumuahDurationMinutes + 5,
                    10,
                    120,
                  ),
                })
              }
            />
          </>
        ) : null}
      </View>

      <Text style={styles.sectionTitle}>Per-Prayer Offsets & Duration</Text>
      {PRAYER_ORDER.map(prayer => {
        const rule = settings.prayers[prayer];
        return (
          <View key={prayer} style={styles.card}>
            <View style={styles.switchRow}>
              <Text style={styles.cardHeading}>{PRAYER_LABELS[prayer]}</Text>
              <ToggleSwitch
                value={rule.enabled}
                onValueChange={enabled => onUpdatePrayer(prayer, {enabled})}
                accessibilityLabel={`Enable ${PRAYER_LABELS[prayer]}`}
              />
            </View>
            <View style={styles.divider} />
            <StepperRow
              label="Start vs. Azan"
              hint="Delay for Jama'at if needed"
              valueText={formatSignedMinutes(rule.offsetMinutes)}
              canDecrement={rule.offsetMinutes > -10}
              canIncrement={rule.offsetMinutes < 45}
              onDecrement={() =>
                onUpdatePrayer(prayer, {
                  offsetMinutes: clamp(rule.offsetMinutes - 1, -10, 45),
                })
              }
              onIncrement={() =>
                onUpdatePrayer(prayer, {
                  offsetMinutes: clamp(rule.offsetMinutes + 1, -10, 45),
                })
              }
            />
            <StepperRow
              label="Silent duration"
              valueText={`${rule.durationMinutes} min`}
              canDecrement={rule.durationMinutes > 5}
              canIncrement={rule.durationMinutes < 90}
              onDecrement={() =>
                onUpdatePrayer(prayer, {
                  durationMinutes: clamp(rule.durationMinutes - 1, 5, 90),
                })
              }
              onIncrement={() =>
                onUpdatePrayer(prayer, {
                  durationMinutes: clamp(rule.durationMinutes + 1, 5, 90),
                })
              }
            />
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: -6,
    marginBottom: 4,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  cardHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  subHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 2,
  },
  rowLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  helper: {
    fontSize: 12,
    color: Colors.textMuted,
    lineHeight: 17,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingVertical: 2,
  },
  flex: {
    flex: 1,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    padding: 4,
    gap: 4,
  },
  segment: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radius.sm,
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: Colors.primary,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  segmentTextActive: {
    color: Colors.textOnDark,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 2,
  },
  secondaryBtn: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.md,
    paddingVertical: 11,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(15,106,82,0.25)',
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginTop: Spacing.xs,
  },
  pressed: {
    opacity: 0.8,
  },
});
