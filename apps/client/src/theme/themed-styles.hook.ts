import { StyleSheet } from 'react-native';

import { useColorSchemeName } from './hooks/use-color-scheme-name.hook';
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
    light: {
      desktop: createSheet(create, themeColors.light, screenSizes.desktop),
      phone: createSheet(create, themeColors.light, screenSizes.phone),
    },
    dark: {
      desktop: createSheet(create, themeColors.dark, screenSizes.desktop),
      phone: createSheet(create, themeColors.dark, screenSizes.phone),
    },
  };

  return () => styles[useColorSchemeName()][useScreenSizeName()];
}

function createSheet<T extends NamedStyles<T>>(
  create: (colors: ThemeColors, sizes: ScreenSizes) => T,
  colors: ThemeColors,
  sizes: ScreenSizes
) {
  const namedStyles = create(colors, sizes);
  return StyleSheet.create(namedStyles);
}
