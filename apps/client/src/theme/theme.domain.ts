import type { LabelColor } from '@run-my-day/core/label';
import type { ColorSchemeName, ThemeChoice } from '@run-my-day/core/theme';
import type { ImageStyle, TextProps, TextStyle, ViewStyle } from 'react-native';

import { darkLabelColors, lightLabelColors } from './label-colors.domain';

type TextVariant = 'body' | 'muted' | 'label' | 'sectionTitle' | 'pageTitle' | 'error';

export interface ThemedTextProps extends TextProps {
  variant?: TextVariant;
}

export type ThemeColorName = Exclude<keyof ThemeColors, 'labels'>;

export interface ThemeColors {
  background: string;
  foreground: string;
  card: string;
  stripe: string;
  now: string;
  raisedShadow: string;
  scrim: string;
  menuScrim: string;
  primary: string;
  primaryForeground: string;
  mutedForeground: string;
  focus: string;
  highlight: string;
  timerFull: string;
  repeatDay: string;
  timerEmpty: string;
  timerOver: string;
  destructive: string;
  destructiveTint: string;
  border: string;
  input: string;
  switchOff: string;
  switchThumb: string;
  priorityUrgent: string;
  priorityHigh: string;
  priorityHighOutline: string;
  priorityMedium: string;
  priorityLow: string;
  toast: string;
  onToast: string;
  toastEdge: string;
  toastAction: string;
  labels: Record<LabelColor, string>;
}

export type ThemeColorsName = ColorSchemeName | 'darkRaised';

export interface ScreenSizes {
  pageTitle: number;
  inputHeight: number;
  buttonHeight: number;
}

export interface ThemeChoiceInterface {
  read(): ThemeChoice;
  save(choice: ThemeChoice): void;
}

export interface ThemeChoiceState {
  choice: ThemeChoice;
  choose: (choice: ThemeChoice) => void;
}

export type ScreenSizeName = 'desktop' | 'phone';

export type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

const lightColors: ThemeColors = {
  background: '#FBF7EF',
  foreground: '#2A2116',
  card: '#FFFDF8',
  stripe: '#F9F4E9',
  now: '#FBEEDB',
  raisedShadow: '0 14px 34px -12px rgba(42, 33, 22, 0.4)',
  scrim: 'rgba(42, 33, 22, 0.42)',
  menuScrim: 'rgba(42, 33, 22, 0.16)',
  primary: '#E2A33B',
  primaryForeground: '#2A2116',
  mutedForeground: '#74674F',
  focus: '#875100',
  highlight: '#EFD3A2',
  timerFull: '#EFD3A2',
  repeatDay: '#F9E8CB',
  timerEmpty: '#F4ECDC',
  timerOver: '#F9E3BD',
  destructive: '#A8321F',
  destructiveTint: 'rgba(168, 50, 31, 0.14)',
  border: '#EADFC9',
  input: '#B9A98C',
  switchOff: '#D9CBAF',
  switchThumb: '#FFFFFF',
  priorityUrgent: '#D14339',
  priorityHigh: '#FFD21F',
  priorityHighOutline: '#806000',
  priorityMedium: '#246FE0',
  priorityLow: '#757575',
  toast: '#2A2116',
  onToast: '#FFFDF8',
  toastEdge: '#EADFC9',
  toastAction: '#F5C46A',
  labels: lightLabelColors,
};

const darkColors: ThemeColors = {
  background: '#3D3D3D',
  foreground: '#D8D8D6',
  card: '#333333',
  stripe: '#434343',
  now: '#48443B',
  raisedShadow: '0 14px 34px -12px rgba(0, 0, 0, 0.45)',
  scrim: 'rgba(24, 24, 24, 0.5)',
  menuScrim: 'rgba(24, 24, 24, 0.28)',
  primary: '#CDAF6E',
  primaryForeground: '#262420',
  mutedForeground: '#B0B0AE',
  focus: '#DCC591',
  highlight: '#66523A',
  timerFull: '#6B6452',
  repeatDay: '#4C4C4C',
  timerEmpty: '#595959',
  timerOver: '#66523A',
  destructive: '#EDB9AE',
  destructiveTint: '#5E3F3A',
  border: '#535353',
  input: '#6E6E6E',
  switchOff: '#626262',
  switchThumb: '#D8D8D6',
  priorityUrgent: '#DE9A95',
  priorityHigh: '#E3C456',
  priorityHighOutline: '#E3C456',
  priorityMedium: '#8FB0E0',
  priorityLow: '#A8A8A8',
  toast: '#4F4F4F',
  onToast: '#D8D8D6',
  toastEdge: '#6E6E6E',
  toastAction: '#DCC591',
  labels: darkLabelColors,
};

export const themeColors: Record<ThemeColorsName, ThemeColors> = {
  light: lightColors,
  dark: darkColors,
  darkRaised: {
    ...darkColors,
    background: '#474747',
    card: '#414141',
    stripe: '#4C4C4C',
    border: '#565656',
    mutedForeground: '#BEBEBC',
  },
};

export const phoneWidthLimit = 600;

export const screenSizes: Record<ScreenSizeName, ScreenSizes> = {
  desktop: {
    pageTitle: 19,
    inputHeight: 42,
    buttonHeight: 44,
  },
  phone: {
    pageTitle: 19,
    inputHeight: 42,
    buttonHeight: 44,
  },
};

export const fontFamily = {
  regular: 'Outfit_400Regular',
  medium: 'Outfit_500Medium',
  semibold: 'Outfit_600SemiBold',
  bold: 'Outfit_700Bold',
};

export const fontSize = {
  noteTitle: 22,
  cardTitle: 17,
  typedTime: 25,
  caption: 13,
  iconLabel: 11,
  keyHint: 12,
  body: 15,
  label: 14,
  button: 14.5,
};

export const radius = {
  base: 4,
  checkbox: 3,
  sheet: 8,
  round: 999,
};

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const rowMinHeight = 50;

export const iconStrokeWidth = 1.75;

export const slideInMilliseconds = 250;

export const slideInDistance = 16;
