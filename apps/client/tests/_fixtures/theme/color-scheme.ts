import type { ColorSchemeName } from '@run-my-day/core/theme';
import { Appearance } from 'react-native';

export async function withColorScheme(
  colorScheme: ColorSchemeName,
  check: () => Promise<void>
): Promise<void> {
  const readColorScheme = jest.spyOn(Appearance, 'getColorScheme').mockReturnValue(colorScheme);

  try {
    await check();
  } finally {
    readColorScheme.mockRestore();
  }
}
