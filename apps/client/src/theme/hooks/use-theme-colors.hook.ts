import { themeColors, type ThemeColors } from '../theme.domain';
import { useThemeColorsName } from './use-theme-colors-name.hook';

export function useThemeColors(): ThemeColors {
  return themeColors[useThemeColorsName()];
}
