// Values from the GoO prototype (design system GoO, font Instrument Sans).
export const colors = {
  background: '#FCFCFF',
  surface: '#FFFFFF',
  ink: '#14110D',
  inkInverse: '#FFFFFF',
  text: '#14110D',
  textSecondary: '#4A4640',
  textMuted: '#5F5A54',
  textFaint: '#8A847C',
  border: '#E2DFD9',
  borderSoft: '#EFECE7',
  neutralSoft: '#F6F5F2',
  avatar: '#F1EFEB',
  keypad: '#F3F1EE',
  keypadPressed: '#E8E4DE',
  avatarLarge: '#FFE3C2',
  roundBorder: '#ECEAE6',
  neutralWarm: '#F6F4F0',
  primary: '#FF8800',
  primarySoft: '#FFF0DE',
  primaryTint: '#FFF6EA',
  iconTile: '#FFF3E5',
  primaryStrong: '#C96B00',
  link: '#8A4B00',
  info: '#1D4ED8',
  infoSoft: '#EEF4FF',
  infoBorder: '#C9DAFF',
  success: '#0A7A2A',
  received: '#0A6B26',
  successSoft: '#E7F6EC',
  danger: '#B3261E',
  dangerSoft: '#FCEBEA',
  disabled: '#F1E6D8',
  disabledText: '#9A8F80',
  overlay: 'rgba(20, 17, 13, 0.5)',
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  head: 28,
  sheet: 30,
  pill: 999,
} as const;

export const fontFamily = {
  regular: 'InstrumentSans-Regular',
  medium: 'InstrumentSans-Medium',
  semibold: 'InstrumentSans-SemiBold',
  bold: 'InstrumentSans-Bold',
} as const;

export const fontSize = {
  caption: 12,
  small: 14,
  sub: 15,
  body: 16,
  bodyLarge: 17,
  title: 20,
  heading: 30,
  headline: 28,
  amount: 44,
  code: 54,
} as const;

export const lineHeight = {
  caption: 16,
  small: 20,
  sub: 20,
  body: 22,
  bodyLarge: 24,
  title: 26,
  heading: 36,
  headline: 34,
  amount: 48,
  code: 60,
} as const;

export const sizes = {
  touchTarget: 44,
  button: 52,
  round: 56,
  skeletonCard: 180,
  skeletonRow: 56,
  skeletonHeader: 120,
  toastOffset: 96,
} as const;

export const durations = {
  toast: 2000,
  splash: 2000,
} as const;
