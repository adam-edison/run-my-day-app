import { Platform } from 'react-native';

import type { PressEvent } from './button.domain';

export function toPressStartProps(onPressStart: ((event: PressEvent) => void) | undefined) {
  return Platform.OS === 'web' ? { onPointerDown: onPressStart } : { onPressIn: onPressStart };
}
