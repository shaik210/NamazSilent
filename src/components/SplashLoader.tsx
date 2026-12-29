import React, {useEffect, useRef} from 'react';
import {ActivityIndicator, Animated, StyleSheet, Text, View} from 'react-native';
import {Colors, Spacing} from '../theme';
import {Icon} from './Icon';

interface SplashLoaderProps {
  visible: boolean;
  onHidden: () => void;
}

export function SplashLoader({visible, onHidden}: SplashLoaderProps) {
  const opacity = useRef(new Animated.Value(1)).current;
  const pulse = useRef(new Animated.Value(0.94)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.04,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.94,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  useEffect(() => {
    if (!visible) {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 280,
        useNativeDriver: true,
      }).start(({finished}) => {
        if (finished) {
          onHidden();
        }
      });
    }
  }, [onHidden, opacity, visible]);

  return (
    <Animated.View style={[styles.overlay, {opacity}]}>
      <View style={styles.geoOuter} />
      <View style={styles.geoInner} />

      <Animated.View
        style={[styles.emblem, {transform: [{scale: pulse}]}]}>
        <Icon name="moon" size={38} color={Colors.silentAccent} />
      </Animated.View>

      <Text style={styles.brand}>NamazSilent</Text>
      <Text style={styles.tagline}>Silent for namaz · Offline Quran &amp; Qibla</Text>

      <View style={styles.loaderWrap}>
        <ActivityIndicator size="small" color="#A7F3D0" />
        <Text style={styles.loadingText}>Preparing prayer schedules…</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: Colors.surfaceDark,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    paddingHorizontal: Spacing.xxl,
  },
  geoOuter: {
    position: 'absolute',
    width: 340,
    height: 340,
    borderRadius: 170,
    borderWidth: 1,
    borderColor: 'rgba(167, 243, 208, 0.08)',
  },
  geoInner: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(167, 243, 208, 0.04)',
  },
  emblem: {
    width: 84,
    height: 84,
    borderRadius: 26,
    backgroundColor: Colors.surfaceDarkMid,
    borderWidth: 1,
    borderColor: 'rgba(229, 178, 93, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  brand: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.textOnDark,
    letterSpacing: -0.4,
  },
  tagline: {
    fontSize: 13,
    color: Colors.textOnDarkMuted,
    marginTop: 6,
  },
  loaderWrap: {
    position: 'absolute',
    bottom: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#A7F3D0',
  },
});
