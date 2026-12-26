import { createContext } from 'react';
import type Animated from 'react-native-reanimated';
import type { AnimatedRef } from 'react-native-reanimated';

export const PageScrollContext = createContext<AnimatedRef<Animated.ScrollView> | undefined>(
  undefined
);
