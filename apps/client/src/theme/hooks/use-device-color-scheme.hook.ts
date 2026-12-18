import type { ColorSchemeName } from '@run-my-day/core/theme';
import { useSyncExternalStore } from 'react';
import { Appearance } from 'react-native';

export function useDeviceColorScheme(): ColorSchemeName {
  return useSyncExternalStore(subscribeToColorScheme, readColorSchemeName, readColorSchemeName);
}

function subscribeToColorScheme(onChange: () => void): () => void {
  const subscription = Appearance.addChangeListener(onChange);
  return () => subscription.remove();
}

function readColorSchemeName(): ColorSchemeName {
  return Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
}
