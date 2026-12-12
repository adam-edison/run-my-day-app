import { act } from '@testing-library/react-native';
import { Dimensions } from 'react-native';

export async function withPhoneScreen(check: () => Promise<void>): Promise<void> {
  const window = Dimensions.get('window');
  const screen = Dimensions.get('screen');
  Dimensions.set({ window: { ...window, width: 412, height: 915 }, screen });

  try {
    await check();
  } finally {
    await act(() => Dimensions.set({ window, screen }));
  }
}
