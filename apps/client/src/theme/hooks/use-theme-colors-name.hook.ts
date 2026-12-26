import { useContext } from 'react';

import { RaisedSurfaceContext } from '../raised-surface.context';
import type { ThemeColorsName } from '../theme.domain';
import { useColorSchemeName } from './use-color-scheme-name.hook';

export function useThemeColorsName(): ThemeColorsName {
  const isRaised = useContext(RaisedSurfaceContext);
  const colorSchemeName = useColorSchemeName();
  return isRaised && colorSchemeName === 'dark' ? 'darkRaised' : colorSchemeName;
}
