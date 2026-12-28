import React, {useEffect, useMemo, useRef, useState} from 'react';
import {AppState, ScrollView, StyleSheet, Text, View} from 'react-native';
import {Icon} from '../components/Icon';
import {
  checkCompassAvailable,
  startCompass,
  stopCompass,
  subscribeCompassHeading,
  triggerHaptic,
} from '../native/NamazSilentBridge';
import {
  bearingToCardinal,
  calculateDistanceToKaabaKm,
  calculateQiblaBearing,
  shortestAngleDelta,
} from '../prayer/qibla';
import {AppSettings} from '../prayer/types';
import {Colors, Radius, Spacing} from '../theme';

interface QiblaScreenProps {
  settings: AppSettings;
}

const DIAL_SIZE = 248;

export function QiblaScreen({settings}: QiblaScreenProps) {
  const [sensorAvailable, setSensorAvailable] = useState<boolean | null>(null);
  const [heading, setHeading] = useState<number>(0);
  const [accuracy, setAccuracy] = useState<number>(3);
  const [declination, setDeclination] = useState<number>(0);
  const wasAlignedRef = useRef(false);

  const qiblaBearing = useMemo(
    () =>
      calculateQiblaBearing(
        settings.location.latitude,
        settings.location.longitude,
      ),
    [settings.location.latitude, settings.location.longitude],
  );

  const distanceKm = useMemo(
    () =>
      calculateDistanceToKaabaKm(
        settings.location.latitude,
        settings.location.longitude,
      ),
    [settings.location.latitude, settings.location.longitude],
  );

  const cardinal = bearingToCardinal(qiblaBearing);
  const delta = shortestAngleDelta(qiblaBearing, heading);
  const isAligned = Boolean(sensorAvailable) && Math.abs(delta) <= 5;
  const needsCalibration = Boolean(sensorAvailable) && accuracy <= 1;

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};

    const start = async () => {
      const check = await checkCompassAvailable().catch(() => ({
        available: false,
        sensorType: 'none',
      }));
      if (!active) {
        return;
      }
      setSensorAvailable(check.available);
      if (!check.available) {
        return;
      }
      unsubscribe = subscribeCompassHeading(ev => {
        setHeading(ev.heading);
        setAccuracy(ev.accuracy);
        setDeclination(ev.declination);
      });
      await startCompass(
        settings.location.latitude,
        settings.location.longitude,
      ).catch(() => false);
    };

    start();

    const appSub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        startCompass(
          settings.location.latitude,
          settings.location.longitude,
        ).catch(() => false);
      } else {
        stopCompass();
      }
    });

    return () => {
      active = false;
      unsubscribe();
      appSub.remove();
      stopCompass();
    };
  }, [settings.location.latitude, settings.location.longitude]);

  useEffect(() => {
    if (isAligned && !wasAlignedRef.current) {
      if (settings.hapticsEnabled) {
        triggerHaptic('align');
      }
    }
    wasAlignedRef.current = isAligned;
  }, [isAligned, settings.hapticsEnabled]);

  const dialRotation = `${(-heading).toFixed(1)}deg`;
  const needleRotation = `${(qiblaBearing - heading).toFixed(1)}deg`;

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Qibla Compass</Text>
      <Text style={styles.subtitle}>
        {settings.location.label} · {Math.round(qiblaBearing)}° {cardinal} ·{' '}
        {distanceKm.toLocaleString()} km to Makkah
      </Text>

      {needsCalibration ? (
        <View style={styles.warnBanner}>
          <Icon name="alert" size={16} color="#8C6214" />
          <Text style={[styles.warnText, styles.flex]}>
            Low compass accuracy. Move your phone slowly in a figure-8 away from
            magnets or laptops to calibrate.
          </Text>
        </View>
      ) : null}

      <View style={[styles.compassCard, isAligned && styles.compassCardAligned]}>
        <View style={styles.topMarkerWrap}>
          <View
            style={[
              styles.topMarker,
              isAligned && styles.topMarkerAligned,
            ]}
          />
        </View>

        <View style={styles.dialContainer}>
          {/* Rotating compass ring with cardinal points */}
          <View
            style={[
              styles.dialRing,
              isAligned && styles.dialRingAligned,
              {transform: [{rotate: dialRotation}]},
            ]}>
            <Text style={[styles.cardinal, styles.cardinalN]}>N</Text>
            <Text style={[styles.cardinal, styles.cardinalS]}>S</Text>
            <Text style={[styles.cardinal, styles.cardinalE]}>E</Text>
            <Text style={[styles.cardinal, styles.cardinalW]}>W</Text>
          </View>

          {/* Qibla direction pointer */}
          <View
            style={[
              styles.needleLayer,
              {transform: [{rotate: needleRotation}]},
            ]}>
            <View style={styles.kaabaPin}>
              <View style={styles.kaabaBand} />
            </View>
            <View
              style={[
                styles.needleStem,
                isAligned && styles.needleStemAligned,
              ]}
            />
          </View>

          {/* Center hub */}
          <View style={[styles.hub, isAligned && styles.hubAligned]}>
            <Text style={styles.hubDegree}>{Math.round(qiblaBearing)}°</Text>
            <Text style={styles.hubCardinal}>{cardinal}</Text>
          </View>
        </View>

        {sensorAvailable === false ? (
          <View style={styles.noSensorBox}>
            <Text style={styles.noSensorTitle}>Compass sensor unavailable</Text>
            <Text style={styles.noSensorSub}>
              This device doesn&apos;t report a magnetometer. Face{' '}
              {Math.round(qiblaBearing)}° {cardinal} from true North to align
              with the Kaaba.
            </Text>
          </View>
        ) : (
          <Text style={[styles.statusText, isAligned && styles.statusAligned]}>
            {isAligned
              ? 'Aligned with Qibla'
              : delta > 0
              ? `Turn ${Math.abs(Math.round(delta))}° right`
              : `Turn ${Math.abs(Math.round(delta))}° left`}
          </Text>
        )}
      </View>

      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Qibla Bearing</Text>
          <Text style={styles.infoVal}>
            {qiblaBearing.toFixed(1)}° {cardinal}
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Current Heading</Text>
          <Text style={styles.infoVal}>
            {sensorAvailable === false ? '—' : `${Math.round(heading)}°`}
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Distance to Makkah</Text>
          <Text style={styles.infoVal}>{distanceKm.toLocaleString()} km</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Magnetic Declination</Text>
          <Text style={styles.infoVal}>
            {declination >= 0
              ? `+${declination.toFixed(1)}°`
              : `${declination.toFixed(1)}°`}
          </Text>
        </View>
      </View>

      <Text style={styles.tipText}>
        Hold your phone flat for the most accurate reading. Sensor runs offline
        only while this tab is open.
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
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: -6,
  },
  warnBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.accentLight,
    borderWidth: 1,
    borderColor: 'rgba(201, 150, 59, 0.5)',
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  flex: {
    flex: 1,
  },
  warnText: {
    fontSize: 12,
    color: '#6E4B0A',
    lineHeight: 17,
    fontWeight: '500',
  },
  compassCard: {
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.xl,
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    gap: Spacing.md,
    borderWidth: 2,
    borderColor: Colors.surfaceDark,
  },
  compassCardAligned: {
    borderColor: Colors.silentAccent,
  },
  topMarkerWrap: {
    alignItems: 'center',
    marginBottom: -Spacing.xs,
  },
  topMarker: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 11,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: 'rgba(255,255,255,0.45)',
  },
  topMarkerAligned: {
    borderTopColor: '#4ADE80',
  },
  dialContainer: {
    width: DIAL_SIZE,
    height: DIAL_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialRing: {
    width: DIAL_SIZE,
    height: DIAL_SIZE,
    borderRadius: DIAL_SIZE / 2,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: Colors.surfaceDarkMid,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialRingAligned: {
    borderColor: 'rgba(74, 222, 128, 0.7)',
  },
  cardinal: {
    position: 'absolute',
    color: Colors.textOnDarkMuted,
    fontSize: 14,
    fontWeight: '800',
  },
  cardinalN: {
    top: 12,
    color: Colors.silentAccent,
  },
  cardinalS: {
    bottom: 12,
  },
  cardinalE: {
    right: 14,
  },
  cardinalW: {
    left: 14,
  },
  needleLayer: {
    position: 'absolute',
    width: DIAL_SIZE,
    height: DIAL_SIZE,
    alignItems: 'center',
  },
  kaabaPin: {
    marginTop: 28,
    width: 22,
    height: 22,
    borderRadius: 4,
    backgroundColor: '#121212',
    borderWidth: 2,
    borderColor: Colors.silentAccent,
    justifyContent: 'center',
  },
  kaabaBand: {
    height: 3,
    backgroundColor: Colors.silentAccent,
    marginTop: -6,
  },
  needleStem: {
    width: 3,
    height: 70,
    backgroundColor: Colors.silentAccent,
    borderRadius: 2,
    marginTop: 2,
  },
  needleStemAligned: {
    backgroundColor: '#4ADE80',
  },
  hub: {
    position: 'absolute',
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: Colors.surfaceDark,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubAligned: {
    borderColor: '#4ADE80',
  },
  hubDegree: {
    color: Colors.textOnDark,
    fontSize: 18,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  hubCardinal: {
    color: Colors.silentAccent,
    fontSize: 11,
    fontWeight: '700',
  },
  statusText: {
    color: Colors.textOnDark,
    fontSize: 16,
    fontWeight: '700',
  },
  statusAligned: {
    color: '#4ADE80',
  },
  noSensorBox: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 4,
    alignItems: 'center',
  },
  noSensorTitle: {
    color: Colors.silentAccent,
    fontSize: 13,
    fontWeight: '700',
  },
  noSensorSub: {
    color: Colors.textOnDarkMuted,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
  },
  infoCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.lg,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  infoLabel: {
    fontSize: 13,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  infoVal: {
    fontSize: 13,
    color: Colors.text,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  tipText: {
    textAlign: 'center',
    fontSize: 12,
    color: Colors.textSubtle,
    lineHeight: 17,
  },
});
