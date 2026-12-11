import type { ImageStyle, TextProps, TextStyle, ViewStyle } from 'react-native';

type TextVariant = 'body' | 'muted' | 'label' | 'sectionTitle' | 'pageTitle' | 'error';

export interface ThemedTextProps extends TextProps {
  variant?: TextVariant;
}

export interface ThemeColors {
  background: string;
  foreground: string;
  card: string;
  primary: string;
  primaryForeground: string;
  mutedForeground: string;
  accentForeground: string;
  destructive: string;
  border: string;
  input: string;
}

export type ColorSchemeName = 'light' | 'dark';

export type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

export const themeColors: Record<ColorSchemeName, ThemeColors> = {
  light: {
    background: '#FBF7EF',
    foreground: '#2A2116',
    card: '#FFFDF8',
    primary: '#E2A33B',
    primaryForeground: '#2A2116',
    mutedForeground: '#6B5C47',
    accentForeground: '#875100',
    destructive: '#A8321F',
    border: '#EADFC9',
    input: '#EADFC9',
  },
  dark: {
    background: '#22211E',
    foreground: '#EEEDE8',
    card: '#393834',
    primary: '#DEBE73',
    primaryForeground: '#221E0B',
    mutedForeground: '#C1BFB9',
    accentForeground: '#EBD28E',
    destructive: '#F6B0A0',
    border: 'rgba(255, 248, 238, 0.08)',
    input: '#575651',
  },
};

export const fontFamily = {
  regular: 'Outfit_400Regular',
  medium: 'Outfit_500Medium',
  semibold: 'Outfit_600SemiBold',
};

export const fontSize = {
  pageTitle: 34,
  sectionTitle: 22,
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

export const controlHeight = {
  input: 48,
  button: 52,
};
