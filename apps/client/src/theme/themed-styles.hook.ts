import { StyleSheet } from 'react-native';

import { useThemeColorsName } from './hooks/use-theme-colors-name.hook';
import { useScreenSizeName } from './hooks/use-screen-size-name.hook';
import {
  screenSizes,
  themeColors,
  type NamedStyles,
  type ScreenSizes,
  type ThemeColors,
} from './theme.domain';

export function themedStyles<T extends NamedStyles<T>>(
  create: (colors: ThemeColors, sizes: ScreenSizes) => T
) {
  const styles = {
    light: createSheets(create, themeColors.light),
    dark: createSheets(create, themeColors.dark),
    darkRaised: createSheets(create, themeColors.darkRaised),
  };

  return () => styles[useThemeColorsName()][useScreenSizeName()];
}

function createSheets<T extends NamedStyles<T>>(
  create: (colors: ThemeColors, sizes: ScreenSizes) => T,
  colors: ThemeColors
) {
  return {
    desktop: createSheet(create, colors, screenSizes.desktop),
    phone: createSheet(create, colors, screenSizes.phone),
  };
}

function createSheet<T extends NamedStyles<T>>(
  create: (colors: ThemeColors, sizes: ScreenSizes) => T,
  colors: ThemeColors,
  sizes: ScreenSizes
) {
  const namedStyles = create(colors, sizes);
  return StyleSheet.create(namedStyles);
}
