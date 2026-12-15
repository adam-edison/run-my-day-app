import { Appearance } from 'react-native';

import type { ColorSchemeName } from '../../../src/theme/theme.domain';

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
