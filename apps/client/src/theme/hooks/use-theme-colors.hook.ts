import { themeColors, type ThemeColors } from '../theme.domain';
import { useColorSchemeName } from './use-color-scheme-name.hook';

export function useThemeColors(): ThemeColors {
  return themeColors[useColorSchemeName()];
}
