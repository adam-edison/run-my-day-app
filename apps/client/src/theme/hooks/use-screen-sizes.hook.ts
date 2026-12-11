import { screenSizes, type ScreenSizes } from '../theme.domain';
import { useScreenSizeName } from './use-screen-size-name.hook';

export function useScreenSizes(): ScreenSizes {
  return screenSizes[useScreenSizeName()];
}
