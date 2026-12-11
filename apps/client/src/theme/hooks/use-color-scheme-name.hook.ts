import { useColorScheme } from 'react-native';

import type { ColorSchemeName } from '../theme.domain';

export function useColorSchemeName(): ColorSchemeName {
  return useColorScheme() === 'dark' ? 'dark' : 'light';
}
