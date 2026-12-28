import React, {useEffect, useMemo, useState} from 'react';
import {
  Alert,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {Icon, IconName} from '../components/Icon';
import {StepperRow} from '../components/StepperRow';
import {ToggleSwitch} from '../components/ToggleSwitch';
import {
  fetchDeviceLocation,
  openBatteryOptimizationSettings,
  openDndSettings,
  openExactAlarmSettings,
  openNotificationSettings,
  requestLocationPermission,
  requestNotificationPermission,
} from '../native/NamazSilentBridge';
import {clamp} from '../prayer/calculator';
import {CITY_PRESETS} from '../prayer/cities';
import {formatSignedMinutes} from '../prayer/format';
import {
  AppSettings,
  AudioMode,
  CALCULATION_METHOD_OPTIONS,
  CalculationMethodId,
  LocationConfig,
  NativeStatus,
  PRAYER_LABELS,
  PRAYER_ORDER,
  PrayerKey,
  RestorePolicy,
} from '../prayer/types';
import {Colors, Radius, Spacing} from '../theme';

export type SettingsSection =
  | 'menu'
  | 'prayers'
  | 'ramadan'
  | 'audio'
  | 'location'
  | 'permissions';

interface SettingsScreenProps {
  nowMs: number;
  settings: AppSettings;
  status: NativeStatus;
  activeSection: SettingsSection;
  onChangeSection: (section: SettingsSection) => void;
  onUpdate: (patch: Partial<AppSettings>, message?: string) => void;
  onUpdatePrayer: (
    prayer: PrayerKey,
    patch: Partial<AppSettings['prayers'][PrayerKey]>,
  ) => void;
  onUpdateAdjustment: (prayer: PrayerKey, minutes: number) => void;
  onApplyDefaultToAll: () => void;
  onRefreshStatus: () => void;
  onSilenceNow: () => void;
  onTogglePauseToday: () => void;
  onTestCycle: () => void;
  onRestoreNow: () => void;
  onTestSehriAlarm: () => void;
  onStopSehriAlarm: () => void;
  onResetDefaults: () => void;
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

interface MenuRowProps {
  icon: IconName;
  iconBg: string;
  iconColor: string;
  title: string;
  subtitle: string;
  badgeText?: string;
  badgeWarn?: boolean;
  onPress: () => void;
}

function MenuRow({
  icon,
  iconBg,
  iconColor,
  title,
  subtitle,
  badgeText,
  badgeWarn = false,
  onPress,
}: MenuRowProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({pressed}) => [styles.menuRow, pressed && styles.pressed]}>
      <View style={[styles.menuIconBox, {backgroundColor: iconBg}]}>
        <Icon name={icon} size={18} color={iconColor} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.menuSub} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
      <View style={styles.menuRight}>
        {badgeText ? (
          <View
            style={[
              styles.menuBadge,
              badgeWarn ? styles.menuBadgeWarn : styles.menuBadgeOk,
            ]}>
            <Text
              style={[
                styles.menuBadgeText,
                badgeWarn ? styles.menuBadgeTextWarn : styles.menuBadgeTextOk,
              ]}>
              {badgeText}
            </Text>
          </View>
        ) : null}
        <Icon name="chevron_right" size={16} color={Colors.textSubtle} />
      </View>
    </Pressable>
  );
}

interface PermissionItemProps {
  title: string;
  description: string;
  granted: boolean;
  optional?: boolean;
  actionLabel: string;
  onPress: () => void;
}

function PermissionItem({
  title,
  description,
  granted,
  optional = false,
  actionLabel,
  onPress,
}: PermissionItemProps) {
  return (
    <View style={styles.permRow}>
      <View
        style={[
          styles.statusDot,
          granted
            ? styles.dotOk
            : optional
            ? styles.dotOptional
            : styles.dotWarn,
        ]}>
        <Icon
          name={granted ? 'check' : 'alert'}
          size={14}
          color={
            granted
              ? Colors.primary
              : optional
              ? '#8C6214'
              : Colors.danger
          }
        />
      </View>
      <View style={styles.flex}>
        <Text style={styles.permTitle}>
          {title}
          {optional && !granted ? ' (Optional)' : ''}
        </Text>
        <Text style={styles.helper}>{description}</Text>
      </View>
      <Pressable
        onPress={onPress}
        style={({pressed}) => [
          granted ? styles.permBtnDone : styles.permBtn,
          pressed && styles.pressed,
        ]}>
        <Text style={granted ? styles.permBtnDoneText : styles.permBtnText}>
          {granted ? 'Check' : actionLabel}
        </Text>
      </Pressable>
    </View>
  );
}

export function SettingsScreen({
  nowMs,
  settings,
  status,
  activeSection,
  onChangeSection,
  onUpdate,
  onUpdatePrayer,
  onUpdateAdjustment,
  onApplyDefaultToAll,
  onRefreshStatus,
  onSilenceNow,
  onTogglePauseToday,
  onTestCycle,
  onRestoreNow,
  onTestSehriAlarm,
  onStopSehriAlarm,
  onResetDefaults,
}: SettingsScreenProps) {
  const [cityQuery, setCityQuery] = useState('');
  const [showCities, setShowCities] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [latInput, setLatInput] = useState(String(settings.location.latitude));
  const [lngInput, setLngInput] = useState(String(settings.location.longitude));
  const [labelInput, setLabelInput] = useState(settings.location.label);
  const [locLoading, setLocLoading] = useState(false);

  // Android hardware back returns from sub-page to Settings menu
  useEffect(() => {
    if (activeSection === 'menu') {
      return;
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onChangeSection('menu');
      return true;
    });
    return () => sub.remove();
  }, [activeSection, onChangeSection]);

  const filteredCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) {
      return CITY_PRESETS.slice(0, 10);
    }
    return CITY_PRESETS.filter(c => c.label.toLowerCase().includes(q));
  }, [cityQuery]);

  const enabledPrayerCount = PRAYER_ORDER.filter(
    p => settings.prayers[p].enabled,
  ).length;
  const grantedCount = [
    status.permissions.dndAccess,
    status.permissions.exactAlarm,
    status.permissions.notifications,
    status.permissions.batteryOptimized,
  ].filter(Boolean).length;
  const missingCritical =
    status.nativeAvailable &&
    (!status.permissions.dndAccess || !status.permissions.exactAlarm);
  const isPaused = status.pausedUntilMs > nowMs;
  const isSessionActive =
    status.activeSession != null && status.activeSession.endMs > nowMs;

  const handleUseGps = async () => {
    setLocLoading(true);
    try {
      const granted = await requestLocationPermission();
      if (!granted) {
        Alert.alert(
          'Location Permission Needed',
          'Allow location permission or pick your city from the offline list below.',
        );
        return;
      }
      const pos = await fetchDeviceLocation();
      const loc: LocationConfig = {
        label: `GPS (${pos.latitude.toFixed(2)}, ${pos.longitude.toFixed(2)})`,
        latitude: Number(pos.latitude.toFixed(4)),
        longitude: Number(pos.longitude.toFixed(4)),
        source: 'gps',
      };
      onUpdate({location: loc});
      setLatInput(String(loc.latitude));
      setLngInput(String(loc.longitude));
      setLabelInput(loc.label);
      onRefreshStatus();
    } catch (e) {
      Alert.alert(
        'Could Not Detect Location',
        e instanceof Error
          ? e.message
          : 'Try choosing your city from the list below.',
      );
    } finally {
      setLocLoading(false);
    }
  };

  const handleSaveManual = () => {
    const lat = Number(latInput.trim());
    const lng = Number(lngInput.trim());
    if (
      Number.isNaN(lat) ||
      Number.isNaN(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      Alert.alert(
        'Invalid Coordinates',
        'Latitude must be between -90 and 90, and Longitude between -180 and 180.',
      );
      return;
    }
    onUpdate({
      location: {
        label: labelInput.trim() || `${lat.toFixed(2)}, ${lng.toFixed(2)}`,
        latitude: Number(lat.toFixed(4)),
        longitude: Number(lng.toFixed(4)),
        source: 'manual',
      },
    });
    setShowManual(false);
  };

  const handleNotificationsPress = async () => {
    if (!status.permissions.notifications) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        await openNotificationSettings();
      }
      onRefreshStatus();
    } else {
      await openNotificationSettings();
    }
  };

  const renderBackHeader = (heading: string, desc: string) => (
    <View style={styles.subHeader}>
      <Pressable
        onPress={() => onChangeSection('menu')}
        hitSlop={10}
        style={({pressed}) => [styles.backBtn, pressed && styles.pressed]}>
        <Icon name="chevron_left" size={16} color={Colors.primary} />
        <Text style={styles.backBtnText}>Settings</Text>
      </Pressable>
      <Text style={styles.title}>{heading}</Text>
      <Text style={styles.subtitle}>{desc}</Text>
    </View>
  );

  if (activeSection === 'prayers') {
    return (
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}>
        {renderBackHeader(
          'Prayer Rules & Jumu’ah',
          'Customize which prayers silence your phone, Jama’at offsets, and durations.',
        )}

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
              <Text style={styles.cardHeading}>Friday Jumu’ah Override</Text>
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
                label="Jumu’ah duration"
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

        <Text style={styles.groupTitle}>Per-Prayer Settings</Text>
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
                hint="Delay for Jama’at if needed"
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

  if (activeSection === 'audio') {
    return (
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}>
        {renderBackHeader(
          'Audio & Restore',
          'Choose how your phone silences during namaz and restores afterward.',
        )}

        <View style={styles.card}>
          <Text style={styles.cardHeading}>During Namaz</Text>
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
            {AUDIO_MODES.find(m => m.id === settings.audioMode)?.hint}. Alarm
            clocks always continue to ring.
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
        </View>

        <View style={styles.card}>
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
          <View style={styles.divider} />
          <View style={styles.switchRow}>
            <View style={styles.flex}>
              <Text style={styles.rowLabel}>Quiet status notifications</Text>
              <Text style={styles.helper}>
                Shows live banner with “Restore Sound Now” button
              </Text>
            </View>
            <ToggleSwitch
              value={settings.notifyOnTransition}
              onValueChange={notifyOnTransition =>
                onUpdate({notifyOnTransition})
              }
              accessibilityLabel="Quiet status notifications"
            />
          </View>
          <View style={styles.divider} />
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
          <View style={styles.divider} />
          <View style={styles.switchRow}>
            <View style={styles.flex}>
              <Text style={styles.rowLabel}>Haptic feedback</Text>
              <Text style={styles.helper}>
                Gentle vibration on toggles and Qibla alignment
              </Text>
            </View>
            <ToggleSwitch
              value={settings.hapticsEnabled}
              onValueChange={hapticsEnabled =>
                onUpdate(
                  {hapticsEnabled},
                  hapticsEnabled ? 'Haptics turned on' : 'Haptics turned off',
                )
              }
              accessibilityLabel="Haptic feedback"
            />
          </View>
        </View>
      </ScrollView>
    );
  }

  if (activeSection === 'ramadan') {
    return (
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}>
        {renderBackHeader(
          'Ramadan, Alarms & Reminders',
          'Pre-prayer notifications, Sehri wake-up alarm, Iftar alerts, and Taraweeh silence.',
        )}

        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={styles.flex}>
              <Text style={styles.cardHeading}>Pre-Prayer Notifications</Text>
              <Text style={styles.helper}>
                Gentle alert before every daily prayer starts
              </Text>
            </View>
            <ToggleSwitch
              value={settings.prayerReminderEnabled}
              onValueChange={prayerReminderEnabled =>
                onUpdate(
                  {prayerReminderEnabled},
                  prayerReminderEnabled
                    ? 'Prayer reminders enabled'
                    : 'Prayer reminders turned off',
                )
              }
              accessibilityLabel="Pre-prayer notifications"
            />
          </View>
          {settings.prayerReminderEnabled ? (
            <>
              <View style={styles.divider} />
              <StepperRow
                label="Remind before Azan"
                valueText={
                  settings.prayerReminderMinutesBefore === 0
                    ? 'At Azan'
                    : `${settings.prayerReminderMinutesBefore} min`
                }
                canDecrement={settings.prayerReminderMinutesBefore > 0}
                canIncrement={settings.prayerReminderMinutesBefore < 30}
                onDecrement={() =>
                  onUpdate({
                    prayerReminderMinutesBefore: clamp(
                      settings.prayerReminderMinutesBefore - 1,
                      0,
                      30,
                    ),
                  })
                }
                onIncrement={() =>
                  onUpdate({
                    prayerReminderMinutesBefore: clamp(
                      settings.prayerReminderMinutesBefore + 1,
                      0,
                      30,
                    ),
                  })
                }
              />
            </>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardHeading}>Ramadan Mode</Text>
          <View style={styles.segmentRow}>
            {(
              [
                {id: 'auto', label: 'Auto'},
                {id: 'on', label: 'Always On'},
                {id: 'off', label: 'Off'},
              ] as const
            ).map(opt => {
              const active = settings.ramadanModeOverride === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() =>
                    onUpdate(
                      {ramadanModeOverride: opt.id},
                      `Ramadan mode set to ${opt.label}`,
                    )
                  }
                  style={[styles.segment, active && styles.segmentActive]}>
                  <Text
                    style={[
                      styles.segmentText,
                      active && styles.segmentTextActive,
                    ]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <StepperRow
            label="Hijri moon-sighting offset"
            hint="Adjust ±1–2 days for local sighting"
            valueText={
              settings.hijriOffsetDays > 0
                ? `+${settings.hijriOffsetDays}d`
                : `${settings.hijriOffsetDays}d`
            }
            canDecrement={settings.hijriOffsetDays > -2}
            canIncrement={settings.hijriOffsetDays < 2}
            onDecrement={() =>
              onUpdate({
                hijriOffsetDays: clamp(settings.hijriOffsetDays - 1, -2, 2),
              })
            }
            onIncrement={() =>
              onUpdate({
                hijriOffsetDays: clamp(settings.hijriOffsetDays + 1, -2, 2),
              })
            }
          />
        </View>

        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={styles.flex}>
              <Text style={styles.cardHeading}>Sehri Wake-Up Alarm</Text>
              <Text style={styles.helper}>
                Rings with alarm audio before Fajr during Ramadan
              </Text>
            </View>
            <ToggleSwitch
              value={settings.sehriAlarmEnabled}
              onValueChange={sehriAlarmEnabled =>
                onUpdate({sehriAlarmEnabled})
              }
              accessibilityLabel="Sehri wake-up alarm"
            />
          </View>
          {settings.sehriAlarmEnabled ? (
            <>
              <View style={styles.divider} />
              <StepperRow
                label="Ring before Fajr"
                valueText={`${settings.sehriAlarmMinutesBefore} min`}
                canDecrement={settings.sehriAlarmMinutesBefore > 15}
                canIncrement={settings.sehriAlarmMinutesBefore < 120}
                onDecrement={() =>
                  onUpdate({
                    sehriAlarmMinutesBefore: clamp(
                      settings.sehriAlarmMinutesBefore - 5,
                      15,
                      120,
                    ),
                  })
                }
                onIncrement={() =>
                  onUpdate({
                    sehriAlarmMinutesBefore: clamp(
                      settings.sehriAlarmMinutesBefore + 5,
                      15,
                      120,
                    ),
                  })
                }
              />
              <View style={styles.btnRow}>
                <Pressable
                  onPress={onTestSehriAlarm}
                  style={({pressed}) => [
                    styles.secondaryBtn,
                    styles.flex,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.secondaryBtnText}>Test Alarm</Text>
                </Pressable>
                <Pressable
                  onPress={onStopSehriAlarm}
                  style={({pressed}) => [
                    styles.secondaryBtn,
                    styles.flex,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.secondaryBtnText}>Stop</Text>
                </Pressable>
              </View>
            </>
          ) : null}
        </View>

        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={styles.flex}>
              <Text style={styles.cardHeading}>Iftar Notification</Text>
              <Text style={styles.helper}>
                Gentle alert before Maghrib during Ramadan
              </Text>
            </View>
            <ToggleSwitch
              value={settings.iftarNotifyEnabled}
              onValueChange={iftarNotifyEnabled =>
                onUpdate({iftarNotifyEnabled})
              }
              accessibilityLabel="Iftar notification"
            />
          </View>
          {settings.iftarNotifyEnabled ? (
            <>
              <View style={styles.divider} />
              <StepperRow
                label="Notify before Maghrib"
                valueText={
                  settings.iftarNotifyMinutesBefore === 0
                    ? 'At Iftar'
                    : `${settings.iftarNotifyMinutesBefore} min`
                }
                canDecrement={settings.iftarNotifyMinutesBefore > 0}
                canIncrement={settings.iftarNotifyMinutesBefore < 45}
                onDecrement={() =>
                  onUpdate({
                    iftarNotifyMinutesBefore: clamp(
                      settings.iftarNotifyMinutesBefore - 5,
                      0,
                      45,
                    ),
                  })
                }
                onIncrement={() =>
                  onUpdate({
                    iftarNotifyMinutesBefore: clamp(
                      settings.iftarNotifyMinutesBefore + 5,
                      0,
                      45,
                    ),
                  })
                }
              />
            </>
          ) : null}
        </View>

        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={styles.flex}>
              <Text style={styles.cardHeading}>Taraweeh Silent Override</Text>
              <Text style={styles.helper}>
                Extends Isha silent window during Ramadan nights
              </Text>
            </View>
            <ToggleSwitch
              value={settings.taraweehEnabled}
              onValueChange={taraweehEnabled => onUpdate({taraweehEnabled})}
              accessibilityLabel="Taraweeh silent override"
            />
          </View>
          {settings.taraweehEnabled ? (
            <>
              <View style={styles.divider} />
              <StepperRow
                label="Start after Isha Azan"
                valueText={formatSignedMinutes(settings.taraweehOffsetMinutes)}
                canDecrement={settings.taraweehOffsetMinutes > 0}
                canIncrement={settings.taraweehOffsetMinutes < 60}
                onDecrement={() =>
                  onUpdate({
                    taraweehOffsetMinutes: clamp(
                      settings.taraweehOffsetMinutes - 5,
                      0,
                      60,
                    ),
                  })
                }
                onIncrement={() =>
                  onUpdate({
                    taraweehOffsetMinutes: clamp(
                      settings.taraweehOffsetMinutes + 5,
                      0,
                      60,
                    ),
                  })
                }
              />
              <StepperRow
                label="Taraweeh duration"
                valueText={`${settings.taraweehDurationMinutes} min`}
                canDecrement={settings.taraweehDurationMinutes > 30}
                canIncrement={settings.taraweehDurationMinutes < 150}
                onDecrement={() =>
                  onUpdate({
                    taraweehDurationMinutes: clamp(
                      settings.taraweehDurationMinutes - 5,
                      30,
                      150,
                    ),
                  })
                }
                onIncrement={() =>
                  onUpdate({
                    taraweehDurationMinutes: clamp(
                      settings.taraweehDurationMinutes + 5,
                      30,
                      150,
                    ),
                  })
                }
              />
            </>
          ) : null}
        </View>
      </ScrollView>
    );
  }

  if (activeSection === 'location') {
    return (
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}>
        {renderBackHeader(
          'Location & Calculation',
          'Calculated 100% on your device with no internet needed.',
        )}

        <View style={styles.card}>
          <Text style={styles.cardHeading}>Prayer Location</Text>
          <View style={styles.currentLocBox}>
            <Text style={styles.currentLocName}>{settings.location.label}</Text>
            <Text style={styles.helper}>
              {settings.location.latitude.toFixed(4)},{' '}
              {settings.location.longitude.toFixed(4)} ·{' '}
              {settings.location.source.toUpperCase()}
            </Text>
          </View>

          <View style={styles.btnRow}>
            <Pressable
              onPress={handleUseGps}
              disabled={locLoading}
              style={({pressed}) => [
                styles.primaryBtn,
                styles.flex,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.primaryBtnText}>
                {locLoading ? 'Detecting…' : 'Use GPS'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setShowCities(prev => !prev)}
              style={({pressed}) => [
                styles.secondaryBtn,
                styles.flex,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.secondaryBtnText}>
                {showCities ? 'Hide Cities' : 'Choose City'}
              </Text>
            </Pressable>
          </View>

          {showCities ? (
            <View style={styles.cityPicker}>
              <TextInput
                value={cityQuery}
                onChangeText={setCityQuery}
                placeholder="Search city (e.g. Mumbai, Delhi, Hyderabad)"
                placeholderTextColor={Colors.textSubtle}
                style={styles.input}
              />
              {filteredCities.map(city => {
                const selected = city.label === settings.location.label;
                return (
                  <Pressable
                    key={city.label}
                    onPress={() => {
                      onUpdate({location: city});
                      setLatInput(String(city.latitude));
                      setLngInput(String(city.longitude));
                      setLabelInput(city.label);
                      setShowCities(false);
                    }}
                    style={[
                      styles.cityOption,
                      selected && styles.cityOptionSelected,
                    ]}>
                    <Text
                      style={[
                        styles.cityOptionText,
                        selected && styles.cityOptionTextSelected,
                      ]}>
                      {city.label}
                    </Text>
                  </Pressable>
                );
              })}
              {filteredCities.length === 0 ? (
                <Text style={styles.helper}>
                  No preset city found. Try manual coordinates below.
                </Text>
              ) : null}
            </View>
          ) : null}

          <Pressable onPress={() => setShowManual(prev => !prev)}>
            <Text style={styles.linkText}>
              {showManual
                ? 'Hide manual coordinates'
                : 'Enter manual latitude / longitude ›'}
            </Text>
          </Pressable>

          {showManual ? (
            <View style={styles.manualBox}>
              <TextInput
                value={labelInput}
                onChangeText={setLabelInput}
                placeholder="Label (e.g. Home Masjid)"
                placeholderTextColor={Colors.textSubtle}
                style={styles.input}
              />
              <View style={styles.btnRow}>
                <TextInput
                  value={latInput}
                  onChangeText={setLatInput}
                  placeholder="Latitude"
                  keyboardType="numeric"
                  placeholderTextColor={Colors.textSubtle}
                  style={[styles.input, styles.flex]}
                />
                <TextInput
                  value={lngInput}
                  onChangeText={setLngInput}
                  placeholder="Longitude"
                  keyboardType="numeric"
                  placeholderTextColor={Colors.textSubtle}
                  style={[styles.input, styles.flex]}
                />
              </View>
              <Pressable
                onPress={handleSaveManual}
                style={({pressed}) => [
                  styles.primaryBtn,
                  pressed && styles.pressed,
                ]}>
                <Text style={styles.primaryBtnText}>Save Coordinates</Text>
              </Pressable>
            </View>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardHeading}>Calculation Method</Text>
          <View style={styles.methodGrid}>
            {CALCULATION_METHOD_OPTIONS.map(opt => {
              const active = settings.method === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() =>
                    onUpdate({method: opt.id as CalculationMethodId})
                  }
                  style={[
                    styles.methodChip,
                    active && styles.methodChipActive,
                  ]}>
                  <Text
                    style={[
                      styles.methodLabel,
                      active && styles.methodLabelActive,
                    ]}>
                    {opt.label}
                  </Text>
                  <Text
                    style={[
                      styles.methodRegion,
                      active && styles.methodRegionActive,
                    ]}>
                    {opt.region}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.divider} />
          <Text style={styles.subHeading}>Asr Juristic School</Text>
          <View style={styles.segmentRow}>
            {(['hanafi', 'shafi'] as const).map(school => {
              const active = settings.madhab === school;
              return (
                <Pressable
                  key={school}
                  onPress={() => onUpdate({madhab: school})}
                  style={[styles.segment, active && styles.segmentActive]}>
                  <Text
                    style={[
                      styles.segmentText,
                      active && styles.segmentTextActive,
                    ]}>
                    {school === 'hanafi' ? 'Hanafi' : 'Shafi / Standard'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardHeading}>Fine-Tune Azan Clock</Text>
          <Text style={styles.helper}>
            Match your local masjid&apos;s Azan timetable by ± minutes if
            needed.
          </Text>
          {PRAYER_ORDER.map(prayer => (
            <StepperRow
              key={prayer}
              label={PRAYER_LABELS[prayer]}
              valueText={
                settings.prayerAdjustments[prayer] === 0
                  ? '0m'
                  : formatSignedMinutes(settings.prayerAdjustments[prayer])
              }
              canDecrement={settings.prayerAdjustments[prayer] > -15}
              canIncrement={settings.prayerAdjustments[prayer] < 15}
              onDecrement={() =>
                onUpdateAdjustment(
                  prayer,
                  clamp(settings.prayerAdjustments[prayer] - 1, -15, 15),
                )
              }
              onIncrement={() =>
                onUpdateAdjustment(
                  prayer,
                  clamp(settings.prayerAdjustments[prayer] + 1, -15, 15),
                )
              }
            />
          ))}
        </View>
      </ScrollView>
    );
  }

  if (activeSection === 'permissions') {
    return (
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}>
        {renderBackHeader(
          'Permissions & Reliability',
          'Grant once so auto-silent works even when the app is closed or after reboot.',
        )}

        <View style={styles.card}>
          <View style={styles.cardTopRow}>
            <Text style={styles.cardHeading}>Android Health Check</Text>
            <Pressable onPress={onRefreshStatus} hitSlop={8}>
              <Text style={styles.linkText}>Refresh</Text>
            </Pressable>
          </View>

          <PermissionItem
            title="Do Not Disturb / Silent Access"
            description="Required on Android to switch ringer to Silent or DND."
            granted={status.permissions.dndAccess}
            actionLabel="Grant"
            onPress={async () => {
              await openDndSettings();
            }}
          />
          <View style={styles.divider} />
          <PermissionItem
            title="Exact Alarms"
            description="Triggers silence on the exact minute even in Doze mode."
            granted={status.permissions.exactAlarm}
            actionLabel="Allow"
            onPress={async () => {
              await openExactAlarmSettings();
            }}
          />
          <View style={styles.divider} />
          <PermissionItem
            title="Notifications"
            description="Shows silent countdown with “Restore Sound Now” button."
            granted={status.permissions.notifications}
            optional
            actionLabel="Allow"
            onPress={handleNotificationsPress}
          />
          <View style={styles.divider} />
          <PermissionItem
            title="Unrestricted Battery"
            description="Stops Xiaomi, Samsung, Oppo & Vivo from killing schedules."
            granted={status.permissions.batteryOptimized}
            optional
            actionLabel="Set"
            onPress={async () => {
              await openBatteryOptimizationSettings();
            }}
          />

          <Pressable
            onPress={onTestCycle}
            style={({pressed}) => [styles.testBtn, pressed && styles.pressed]}>
            <Text style={styles.testBtnText}>
              Run 15-Second Silent → Restore Test
            </Text>
          </Pressable>
        </View>

        <View style={styles.privacyBox}>
          <Text style={styles.privacyTitle}>100% Offline &amp; Private</Text>
          <Text style={styles.helper}>
            NamazSilent has no internet permission, no accounts, and no ads. All
            30-day prayer schedules and saved reminders stay on your phone.
          </Text>
        </View>
      </ScrollView>
    );
  }

  // Root Settings menu hub
  const methodLabel =
    CALCULATION_METHOD_OPTIONS.find(m => m.id === settings.method)?.label ??
    settings.method;
  const audioSummary = `${
    AUDIO_MODES.find(m => m.id === settings.audioMode)?.label ?? 'Silent'
  } · ${
    settings.restorePolicy === 'always_normal'
      ? 'Always Sound On'
      : 'Restore Previous'
  }`;

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Settings</Text>
      <Text style={styles.subtitle}>
        All auto-silent controls, prayer timings, audio rules, and permissions.
      </Text>

      <View style={styles.card}>
        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Text style={styles.cardHeading}>Auto-Silent Enabled</Text>
            <Text style={styles.helper}>
              {status.scheduledWindowCount > 0
                ? `${status.scheduledWindowCount} offline prayer windows scheduled`
                : 'Silence phone automatically for namaz'}
            </Text>
          </View>
          <ToggleSwitch
            value={settings.autoEnabled}
            onValueChange={autoEnabled => onUpdate({autoEnabled})}
            accessibilityLabel="Auto-Silent Enabled"
          />
        </View>

        <View style={styles.divider} />

        <Text style={styles.subHeading}>Quick Controls</Text>
        <View style={styles.quickRow}>
          {isSessionActive ? (
            <Pressable
              onPress={onRestoreNow}
              style={({pressed}) => [
                styles.primaryBtn,
                styles.flex,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.primaryBtnText}>Restore Sound</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={onSilenceNow}
              style={({pressed}) => [
                styles.quickBtn,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.quickBtnTitle}>
                Silence {settings.defaultDurationMinutes}m
              </Text>
              <Text style={styles.quickBtnSub}>Start now</Text>
            </Pressable>
          )}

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
              style={[
                styles.quickBtnSub,
                isPaused && styles.quickBtnSubActive,
              ]}>
              {isPaused ? 'Re-arm alarms' : 'Skip today'}
            </Text>
          </Pressable>

          <Pressable
            onPress={onTestCycle}
            disabled={isSessionActive}
            style={({pressed}) => [
              styles.quickBtn,
              isSessionActive && styles.disabled,
              pressed && styles.pressed,
            ]}>
            <Text style={styles.quickBtnTitle}>Test 15s</Text>
            <Text style={styles.quickBtnSub}>Try cycle</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.menuCard}>
        <MenuRow
          icon="clock"
          iconBg="#E3F2EC"
          iconColor={Colors.primary}
          title="Prayer Rules & Jumu’ah"
          subtitle={`${enabledPrayerCount}/5 prayers · ${settings.defaultDurationMinutes}m default${
            settings.jumuahEnabled
              ? ` · Jumu’ah ${settings.jumuahDurationMinutes}m`
              : ''
          }`}
          onPress={() => onChangeSection('prayers')}
        />
        <View style={styles.dividerInset} />
        <MenuRow
          icon="moon"
          iconBg="#EFEBF8"
          iconColor="#513D82"
          title="Ramadan, Alarms & Reminders"
          subtitle={`Pre-prayer ${
            settings.prayerReminderEnabled
              ? `${settings.prayerReminderMinutesBefore}m`
              : 'Off'
          } · Sehri ${
            settings.sehriAlarmEnabled
              ? `${settings.sehriAlarmMinutesBefore}m`
              : 'Off'
          } · Taraweeh ${
            settings.taraweehEnabled
              ? `${settings.taraweehDurationMinutes}m`
              : 'Off'
          }`}
          onPress={() => onChangeSection('ramadan')}
        />
        <View style={styles.dividerInset} />
        <MenuRow
          icon="volume"
          iconBg="#FBF3E4"
          iconColor="#8C6214"
          title="Audio & Restore"
          subtitle={`${audioSummary}${settings.muteMedia ? ' · Media muted' : ''}`}
          onPress={() => onChangeSection('audio')}
        />
        <View style={styles.dividerInset} />
        <MenuRow
          icon="map_pin"
          iconBg="#E6F0F8"
          iconColor="#22577A"
          title="Location & Calculation"
          subtitle={`${settings.location.label.split(',')[0]} · ${methodLabel} · ${
            settings.madhab === 'hanafi' ? 'Hanafi' : 'Shafi'
          }`}
          onPress={() => onChangeSection('location')}
        />
        <View style={styles.dividerInset} />
        <MenuRow
          icon="shield"
          iconBg={missingCritical ? Colors.dangerLight : '#E3F2EC'}
          iconColor={missingCritical ? Colors.danger : Colors.primary}
          title="Permissions & Reliability"
          subtitle={
            missingCritical
              ? 'Action needed for auto-silent'
              : 'DND, alarms, battery & notifications'
          }
          badgeText={missingCritical ? 'Fix' : `${grantedCount}/4`}
          badgeWarn={missingCritical}
          onPress={() => onChangeSection('permissions')}
        />
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() =>
          Alert.alert(
            'Reset to Defaults?',
            'This resets durations, offsets, audio modes, and reminders to factory defaults. Your saved Quran & Hadith bookmarks and Roza/Juz progress stay safe.',
            [
              {text: 'Cancel', style: 'cancel'},
              {
                text: 'Reset',
                style: 'destructive',
                onPress: onResetDefaults,
              },
            ],
          )
        }
        style={({pressed}) => [styles.resetRow, pressed && styles.pressed]}>
        <Icon name="undo" size={16} color={Colors.danger} />
        <Text style={styles.resetText}>Reset Schedule Settings to Default</Text>
      </Pressable>

      <Text style={styles.versionNote}>
        NamazSilent v1.3.0 · 100% Offline &amp; Private · No internet permission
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
  subHeader: {
    gap: 4,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    alignSelf: 'flex-start',
    paddingVertical: 4,
    paddingRight: 10,
  },
  menuIconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(182, 70, 61, 0.25)',
    paddingVertical: 13,
  },
  resetText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.danger,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    lineHeight: 18,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  menuCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  menuSub: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  menuRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  menuBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  menuBadgeOk: {
    backgroundColor: Colors.primaryLight,
  },
  menuBadgeWarn: {
    backgroundColor: Colors.dangerLight,
  },
  menuBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  menuBadgeTextOk: {
    color: Colors.primary,
  },
  menuBadgeTextWarn: {
    color: Colors.danger,
  },
  chevron: {
    fontSize: 22,
    color: Colors.textSubtle,
    lineHeight: 22,
  },
  dividerInset: {
    height: 1,
    backgroundColor: Colors.border,
    marginLeft: Spacing.lg,
  },
  quickRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  quickBtn: {
    flex: 1,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  quickBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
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
    marginTop: 1,
  },
  quickBtnSubActive: {
    color: Colors.textOnDarkMuted,
  },
  disabled: {
    opacity: 0.45,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  linkText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primary,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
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
  groupTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginTop: Spacing.xs,
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: 4,
  },
  statusDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotOk: {
    backgroundColor: Colors.primaryLight,
  },
  dotWarn: {
    backgroundColor: Colors.dangerLight,
  },
  dotOptional: {
    backgroundColor: Colors.accentLight,
  },
  statusDotText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
  },
  permTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  permBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.md,
  },
  permBtnText: {
    color: Colors.textOnDark,
    fontSize: 12,
    fontWeight: '700',
  },
  permBtnDone: {
    backgroundColor: Colors.surfaceAlt,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.md,
  },
  permBtnDoneText: {
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  testBtn: {
    marginTop: 4,
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(15,106,82,0.25)',
  },
  testBtnText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  currentLocBox: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  currentLocName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  btnRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  flex: {
    flex: 1,
  },
  primaryBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 11,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: Colors.textOnDark,
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryBtn: {
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    paddingVertical: 11,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  cityPicker: {
    gap: Spacing.xs,
  },
  input: {
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: Colors.text,
  },
  cityOption: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: Radius.sm,
    backgroundColor: Colors.bg,
  },
  cityOptionSelected: {
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  cityOptionText: {
    fontSize: 13,
    color: Colors.text,
    fontWeight: '500',
  },
  cityOptionTextSelected: {
    color: Colors.primary,
    fontWeight: '700',
  },
  manualBox: {
    gap: Spacing.sm,
  },
  methodGrid: {
    gap: 6,
  },
  methodChip: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingVertical: 9,
    paddingHorizontal: 12,
    backgroundColor: Colors.bg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  methodChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  methodLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  methodLabelActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  methodRegion: {
    fontSize: 11,
    color: Colors.textMuted,
    flexShrink: 1,
    textAlign: 'right',
  },
  methodRegionActive: {
    color: Colors.primary,
  },
  privacyBox: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(15,106,82,0.2)',
    gap: 4,
  },
  privacyTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  versionNote: {
    textAlign: 'center',
    fontSize: 12,
    color: Colors.textSubtle,
    marginTop: Spacing.xs,
  },
  pressed: {
    opacity: 0.78,
  },
});
