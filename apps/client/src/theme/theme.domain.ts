import {
  type ImageStyle,
  Platform,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

type TextVariant = 'body' | 'muted' | 'label' | 'sectionTitle' | 'pageTitle' | 'error';

export interface ThemedTextProps extends TextProps {
  variant?: TextVariant;
}

export interface ThemeColors {
  background: string;
  foreground: string;
  card: string;
  cardShadow: string;
  scrim: string;
  popover: string;
  primary: string;
  primaryForeground: string;
  muted: string;
  mutedForeground: string;
  accentForeground: string;
  destructive: string;
  destructiveTint: string;
  border: string;
  input: string;
}

export interface ScreenSizes {
  pageTitle: number;
  brand: number;
  brandIcon: number;
  authenticationTitle: number;
  authenticationCardPadding: number;
  inputHeight: number;
  buttonHeight: number;
}

export type ColorSchemeName = 'light' | 'dark';

export type ScreenSizeName = 'desktop' | 'phone';

export type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

export const themeColors: Record<ColorSchemeName, ThemeColors> = {
  light: {
    background: '#FBF7EF',
    foreground: '#2A2116',
    card: '#FFFDF8',
    cardShadow: '0 30px 80px -40px rgba(42, 33, 22, 0.28)',
    scrim: 'rgba(0, 0, 0, 0.24)',
    popover: '#FFFDF8',
    primary: '#E2A33B',
    primaryForeground: '#2A2116',
    muted: '#F5EEDF',
    mutedForeground: '#6B5C47',
    accentForeground: '#875100',
    destructive: '#A8321F',
    destructiveTint: 'rgba(168, 50, 31, 0.14)',
    border: '#EADFC9',
    input: '#EADFC9',
  },
  dark: {
    background: '#22211E',
    foreground: '#EEEDE8',
    card: '#393834',
    cardShadow: 'inset 0 1px 0 rgba(255, 248, 238, 0.04)',
    scrim: 'rgba(0, 0, 0, 0.5)',
    popover: '#42413D',
    primary: '#DEBE73',
    primaryForeground: '#221E0B',
    muted: '#42413D',
    mutedForeground: '#C1BFB9',
    accentForeground: '#EBD28E',
    destructive: '#F6B0A0',
    destructiveTint: '#42413D',
    border: 'rgba(255, 248, 238, 0.08)',
    input: '#575651',
  },
};

export const phoneWidthLimit = 600;

export const screenSizes: Record<ScreenSizeName, ScreenSizes> = {
  desktop: {
    pageTitle: 34,
    brand: 26,
    brandIcon: 34,
    authenticationTitle: 32,
    authenticationCardPadding: 36,
    inputHeight: 48,
    buttonHeight: 52,
  },
  phone: {
    pageTitle: 26,
    brand: 24,
    brandIcon: 32,
    authenticationTitle: 28,
    authenticationCardPadding: 22,
    inputHeight: 52,
    buttonHeight: 56,
  },
};

export const fontFamily = {
  regular: 'Outfit_400Regular',
  medium: 'Outfit_500Medium',
  semibold: 'Outfit_600SemiBold',
  mono: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
};

export const fontSize = {
  sectionTitle: 22,
  subsectionTitle: 18,
  caption: 13,
  body: 15,
  label: 14,
  button: 16,
};

export const radius = {
  row: 12,
  card: 28,
  pill: 999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const rowMinHeight = 60;

export const iconStrokeWidth = 1.75;
