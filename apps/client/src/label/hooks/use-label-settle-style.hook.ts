import { useAnimatedStyle } from 'react-native-reanimated';

import type { LabelSettle } from '../label-spot.domain';

export function useLabelSettleStyle(labelId: string, { id, share, distance }: LabelSettle) {
  return useAnimatedStyle(() => ({
    transform: [{ translateY: id.get() === labelId ? share.get() * distance.get() : 0 }],
  }));
}
