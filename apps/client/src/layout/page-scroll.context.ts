import { createContext } from 'react';
import type Animated from 'react-native-reanimated';
import type { AnimatedRef, SharedValue } from 'react-native-reanimated';

export const PageScrollContext = createContext<AnimatedRef<Animated.ScrollView> | undefined>(
  undefined
);

export const PageScrollOffsetContext = createContext<SharedValue<number> | undefined>(undefined);
