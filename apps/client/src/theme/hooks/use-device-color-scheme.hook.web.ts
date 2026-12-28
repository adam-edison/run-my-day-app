import type { ColorSchemeName } from '@run-my-day/core/theme';
import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
const ownDarkQuery = globalThis.matchMedia('(prefers-color-scheme: dark)');
let colorSchemeName = toColorSchemeName(ownDarkQuery.matches);

ownDarkQuery.addEventListener('change', ({ matches }) => {
  colorSchemeName = toColorSchemeName(matches);
  listeners.forEach(listener => listener());
});

export function useDeviceColorScheme(): ColorSchemeName {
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

function toColorSchemeName(isDark: boolean): ColorSchemeName {
  return isDark ? 'dark' : 'light';
}
