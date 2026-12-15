import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';

import { slideInMilliseconds } from '../theme.domain';

export function useSlideIn(isSliding: boolean): Animated.Value {
  const [progress] = useState(() => new Animated.Value(1));
  const [isMotionReduced, setIsMotionReduced] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(isEnabled => {
      if (isCurrent) {
        setIsMotionReduced(isEnabled);
      }
    });
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setIsMotionReduced
    );
    return () => {
      isCurrent = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!isSliding || isMotionReduced) {
      progress.setValue(1);
      return;
    }

    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: slideInMilliseconds,
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [isSliding, isMotionReduced, progress]);

  return progress;
}
