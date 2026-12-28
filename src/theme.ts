export const Colors = {
  // Calm deep emerald + warm off-white palette
  bg: '#F4F6F4',
  surface: '#FFFFFF',
  surfaceAlt: '#EBF0EC',
  surfaceDark: '#0D2E25',
  surfaceDarkMid: '#154236',
  border: '#DFE6E0',
  borderStrong: '#C5D2C7',

  primary: '#0F6A52',
  primaryLight: '#E3F2EC',
  primaryPressed: '#0B503E',

  accent: '#C9963B',
  accentLight: '#FBF3E4',

  danger: '#B6463D',
  dangerLight: '#FBECEB',

  text: '#13221D',
  textMuted: '#5B6E66',
  textSubtle: '#7E8F87',
  textOnDark: '#F6FBF8',
  textOnDarkMuted: '#B2CEC4',

  silentBg: '#1C2434',
  silentMid: '#263248',
  silentAccent: '#E5B25D',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;
