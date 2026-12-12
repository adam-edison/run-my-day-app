import { useSyncExternalStore } from 'react';
import { Appearance } from 'react-native';

import type { ColorSchemeName } from '../theme.domain';

export function useColorSchemeName(): ColorSchemeName {
  return useSyncExternalStore(subscribeToColorScheme, readColorSchemeName, readColorSchemeName);
}

function subscribeToColorScheme(onChange: () => void): () => void {
  const subscription = Appearance.addChangeListener(onChange);
  return () => subscription.remove();
}

function readColorSchemeName(): ColorSchemeName {
  return Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
}
