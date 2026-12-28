import React, {useMemo, useState} from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {StepperRow} from '../components/StepperRow';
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
  CALCULATION_METHOD_OPTIONS,
  CalculationMethodId,
  LocationConfig,
  NativeStatus,
  PRAYER_LABELS,
  PRAYER_ORDER,
  PrayerKey,
} from '../prayer/types';
import {Colors, Radius, Spacing} from '../theme';

interface SetupScreenProps {
  settings: AppSettings;
  status: NativeStatus;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onUpdateAdjustment: (prayer: PrayerKey, minutes: number) => void;
  onRefreshStatus: () => void;
  onTestCycle: () => void;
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
        <Text style={styles.statusDotText}>{granted ? '✓' : '!'}</Text>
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

export function SetupScreen({
  settings,
  status,
  onUpdate,
  onUpdateAdjustment,
  onRefreshStatus,
  onTestCycle,
}: SetupScreenProps) {
  const [cityQuery, setCityQuery] = useState('');
  const [showCities, setShowCities] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [latInput, setLatInput] = useState(String(settings.location.latitude));
  const [lngInput, setLngInput] = useState(String(settings.location.longitude));
  const [labelInput, setLabelInput] = useState(settings.location.label);
  const [locLoading, setLocLoading] = useState(false);

  const filteredCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) {
      return CITY_PRESETS.slice(0, 10);
    }
    return CITY_PRESETS.filter(c => c.label.toLowerCase().includes(q));
  }, [cityQuery]);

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

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Setup & Location</Text>
      <Text style={styles.subtitle}>
        Grant these Android permissions once so auto-silent works even when the
        app is closed or your phone restarts.
      </Text>

      <View style={styles.card}>
        <View style={styles.cardTopRow}>
          <Text style={styles.cardHeading}>Permissions Health Check</Text>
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
          description='Shows silent countdown with "Restore Sound Now" button.'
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
                style={[styles.methodChip, active && styles.methodChipActive]}>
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
          Match your local masjid&apos;s Azan timetable by ± minutes if needed.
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

      <View style={styles.privacyBox}>
        <Text style={styles.privacyTitle}>100% Offline & Private</Text>
        <Text style={styles.helper}>
          NamazSilent does not request internet permission, create accounts, or
          send your location anywhere. All 30-day schedules are calculated and
          stored directly on your phone.
        </Text>
      </View>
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
    marginTop: 2,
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
    marginTop: 2,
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
  pressed: {
    opacity: 0.8,
  },
});
