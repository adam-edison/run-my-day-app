import { StyleSheet } from 'react-native';

import { useColorSchemeName } from './hooks/use-color-scheme-name.hook';
import { themeColors, type NamedStyles, type ThemeColors } from './theme.domain';

export function themedStyles<T extends NamedStyles<T>>(create: (colors: ThemeColors) => T) {
  const lightStyles = create(themeColors.light);
  const darkStyles = create(themeColors.dark);
  const styles = {
    light: StyleSheet.create(lightStyles),
    dark: StyleSheet.create(darkStyles),
  };

  return () => styles[useColorSchemeName()];
}
