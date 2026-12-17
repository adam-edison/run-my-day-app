import { useSyncExternalStore } from 'react';
import { Appearance, type ColorSchemeName as AppearanceName } from 'react-native';

import type { ColorSchemeName } from '../theme.domain';

const listeners = new Set<() => void>();
const startingAppearance = Appearance.getColorScheme();
let colorSchemeName = toColorSchemeName(startingAppearance);

Appearance.addChangeListener(({ colorScheme }) => {
  colorSchemeName = toColorSchemeName(colorScheme);
  listeners.forEach(listener => listener());
});

export function useColorSchemeName(): ColorSchemeName {
  return useSyncExternalStore(subscribeToColorScheme, readColorSchemeName, readColorSchemeName);
}

function subscribeToColorScheme(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

function readColorSchemeName(): ColorSchemeName {
  return colorSchemeName;
}

function toColorSchemeName(appearanceName: AppearanceName | null): ColorSchemeName {
  return appearanceName === 'dark' ? 'dark' : 'light';
}
