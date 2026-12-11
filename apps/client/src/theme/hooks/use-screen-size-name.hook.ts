import { useWindowDimensions } from 'react-native';

import { phoneWidthLimit, type ScreenSizeName } from '../theme.domain';

export function useScreenSizeName(): ScreenSizeName {
  const { width } = useWindowDimensions();
  return width < phoneWidthLimit ? 'phone' : 'desktop';
}
