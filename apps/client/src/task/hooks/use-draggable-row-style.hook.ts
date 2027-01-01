import { useAnimatedStyle } from 'react-native-reanimated';
import { useItemContext } from 'react-native-sortables';

import type { DraggableRowMotion } from '../step-drop.domain';

export function useDraggableRowStyle({ offset, slide }: DraggableRowMotion) {
  const { isActive } = useItemContext();
  return useAnimatedStyle(() => ({
    transform: [{ translateY: isActive.get() ? offset.get() + slide.get() : 0 }],
  }));
}
