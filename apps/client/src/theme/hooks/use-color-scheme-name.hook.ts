import { type ColorSchemeName, toColorSchemeName } from '@run-my-day/core/theme';
import { useContext } from 'react';

import { ThemeChoiceContext } from '../theme-choice.context';
import { useDeviceColorScheme } from './use-device-color-scheme.hook';

export function useColorSchemeName(): ColorSchemeName {
  const choice = useContext(ThemeChoiceContext)?.choice ?? 'system';
  const deviceColorScheme = useDeviceColorScheme();
  return toColorSchemeName(choice, deviceColorScheme);
}
