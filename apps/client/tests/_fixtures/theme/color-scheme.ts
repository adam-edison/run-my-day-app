import type { ColorSchemeName } from '@run-my-day/core/theme';
import { act } from '@testing-library/react-native';
import { Appearance } from 'react-native';

type ChangeColorScheme = (colorScheme: ColorSchemeName) => Promise<void>;

export async function withColorScheme(
  colorScheme: ColorSchemeName,
  check: (changeColorScheme: ChangeColorScheme) => Promise<void>
): Promise<void> {
  const listeners = new Set<Parameters<typeof Appearance.addChangeListener>[0]>();
  const readColorScheme = jest.spyOn(Appearance, 'getColorScheme').mockReturnValue(colorScheme);
  const addListener = jest.spyOn(Appearance, 'addChangeListener').mockImplementation(listener => {
    listeners.add(listener);
    return { remove: () => listeners.delete(listener) };
  });

  try {
    await check(async nextColorScheme => {
      readColorScheme.mockReturnValue(nextColorScheme);
      await act(async () =>
        listeners.forEach(listener => listener({ colorScheme: nextColorScheme }))
      );
    });
  } finally {
    readColorScheme.mockRestore();
    addListener.mockRestore();
  }
}
