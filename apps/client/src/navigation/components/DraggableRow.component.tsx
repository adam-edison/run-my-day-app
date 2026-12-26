import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { dragTiming } from '../page-list-drag.animations';
import { type DraggableRowProps, noDraggedIndex } from '../page-list-drag.domain';
import { toRowShift } from '../page-list-drag.helpers';

const restingOpacity = 0.5;

export function DraggableRow({ index, itemHeight, dragState, children }: DraggableRowProps) {
  const { fromIndex, toIndex, isDropping } = dragState;
  const style = useAnimatedStyle(() => {
    const from = fromIndex.get();

    if (from === noDraggedIndex) {
      return { opacity: 1, transform: [{ translateY: 0 }] };
    }

    const to = toIndex.get();
    const shift = toRowShift(index, from, to) * itemHeight;
    const opacity = isDropping.get() ? 1 : restingOpacity;
    return {
      opacity: index === from ? 0 : withTiming(opacity, dragTiming),
      transform: [{ translateY: withTiming(shift, dragTiming) }],
    };
  });

  return <Animated.View style={style}>{children}</Animated.View>;
}
