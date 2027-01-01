import { useAnimatedStyle } from 'react-native-reanimated';

import type { DraggableRowMotion } from '../step-drop.domain';

export function useDraggableRowStyle({ isHeld, offset, slide }: DraggableRowMotion) {
  return useAnimatedStyle(() => ({
    transform: [{ translateY: isHeld ? offset.get() + slide.get() : 0 }],
  }));
}
