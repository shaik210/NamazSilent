import React from 'react';
import {Image, ImageStyle, StyleProp} from 'react-native';

const ICONS = {
  home: require('../assets/icons/home.png'),
  home_filled: require('../assets/icons/home_filled.png'),
  compass: require('../assets/icons/compass.png'),
  compass_filled: require('../assets/icons/compass_filled.png'),
  calendar: require('../assets/icons/calendar.png'),
  calendar_filled: require('../assets/icons/calendar_filled.png'),
  book: require('../assets/icons/book.png'),
  book_filled: require('../assets/icons/book_filled.png'),
  settings: require('../assets/icons/settings.png'),
  settings_filled: require('../assets/icons/settings_filled.png'),
  bookmark: require('../assets/icons/bookmark.png'),
  bookmark_filled: require('../assets/icons/bookmark_filled.png'),
  share: require('../assets/icons/share.png'),
  refresh: require('../assets/icons/refresh.png'),
  chevron_right: require('../assets/icons/chevron_right.png'),
  chevron_left: require('../assets/icons/chevron_left.png'),
  bell: require('../assets/icons/bell.png'),
  bell_off: require('../assets/icons/bell_off.png'),
  vibrate: require('../assets/icons/vibrate.png'),
  moon: require('../assets/icons/moon.png'),
  volume: require('../assets/icons/volume.png'),
  map_pin: require('../assets/icons/map_pin.png'),
  shield: require('../assets/icons/shield.png'),
  clock: require('../assets/icons/clock.png'),
  check: require('../assets/icons/check.png'),
  alert: require('../assets/icons/alert.png'),
  info: require('../assets/icons/info.png'),
  undo: require('../assets/icons/undo.png'),
} as const;

export type IconName = keyof typeof ICONS;

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  style?: StyleProp<ImageStyle>;
}

export function Icon({name, size = 20, color, style}: IconProps) {
  return (
    <Image
      source={ICONS[name]}
      resizeMode="contain"
      accessibilityIgnoresInvertColors
      style={[
        {width: size, height: size, tintColor: color},
        style,
      ]}
    />
  );
}
