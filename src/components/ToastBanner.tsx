import React, {useEffect, useRef} from 'react';
import {Animated, Pressable, StyleSheet, Text, View} from 'react-native';
import {Colors, Radius, Spacing} from '../theme';
import {Icon} from './Icon';

export type ToastTone = 'success' | 'warning' | 'info';

export interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastBannerProps {
  toast: ToastState | null;
  onDismiss: () => void;
}

export function ToastBanner({toast, onDismiss}: ToastBannerProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    if (!toast) {
      return;
    }

    opacity.setValue(0);
    translateY.setValue(14);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();

    const duration = toast.onAction ? 3600 : 2200;
    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 12,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start(({finished}) => {
        if (finished) {
          onDismiss();
        }
      });
    }, duration);

    return () => clearTimeout(timer);
  }, [onDismiss, opacity, toast, translateY]);

  if (!toast) {
    return null;
  }

  const iconName =
    toast.tone === 'warning'
      ? 'alert'
      : toast.tone === 'info'
      ? 'info'
      : 'check';
  const iconColor =
    toast.tone === 'warning'
      ? '#F5C45E'
      : toast.tone === 'info'
      ? '#9CC7B7'
      : '#4ADE80';

  return (
    <View pointerEvents="box-none" style={styles.overlay}>
      <Animated.View
        style={[
          styles.banner,
          toast.tone === 'warning'
            ? styles.bannerWarn
            : toast.tone === 'info'
            ? styles.bannerInfo
            : styles.bannerSuccess,
          {opacity, transform: [{translateY}]},
        ]}>
        <Icon name={iconName} size={15} color={iconColor} />
        <Text style={styles.message} numberOfLines={2}>
          {toast.message}
        </Text>
        {toast.actionLabel && toast.onAction ? (
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => {
              const fn = toast.onAction;
              onDismiss();
              fn?.();
            }}
            style={styles.actionBtn}>
            <Icon name="undo" size={12} color="#A7F3D0" />
            <Text style={styles.actionText}>{toast.actionLabel}</Text>
          </Pressable>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    bottom: 82,
    alignItems: 'center',
    zIndex: 50,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    gap: Spacing.sm,
    maxWidth: '100%',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 8,
    shadowOffset: {width: 0, height: 3},
  },
  bannerSuccess: {
    backgroundColor: Colors.surfaceDark,
  },
  bannerWarn: {
    backgroundColor: '#5A3D09',
  },
  bannerInfo: {
    backgroundColor: '#23312C',
  },
  message: {
    flexShrink: 1,
    color: Colors.textOnDark,
    fontSize: 13,
    fontWeight: '600',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  actionText: {
    color: '#A7F3D0',
    fontSize: 12,
    fontWeight: '700',
  },
});
