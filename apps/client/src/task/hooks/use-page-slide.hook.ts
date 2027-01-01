import { useCallback, useContext, useState } from 'react';
import {
  scrollTo,
  useAnimatedReaction,
  useScrollOffset,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

import { PageScrollContext } from '../../layout/page-scroll.context';
import { slideFrom } from '../step-drag.animations';

export function usePageSlide() {
  const pageScroll = useContext(PageScrollContext);
  const scrollOffset = useScrollOffset(pageScroll ?? null);
  const target = useSharedValue(0);
  const slide = useSharedValue(0);
  const [isSliding, setIsSliding] = useState(false);
  useAnimatedReaction(
    () => slide.get(),
    (distance, previous) => {
      if (pageScroll !== undefined && previous !== null && distance !== previous) {
        scrollTo(pageScroll, 0, target.get() + distance, false);
      }
    }
  );

  const endSlide = useCallback(() => setIsSliding(false), []);
  const slidePage = useCallback(
    (distance: number) => {
      setIsSliding(true);
      scheduleOnUI(() => {
        'worklet';
        target.set(scrollOffset.get() + distance);
        slideFrom(slide, -distance, endSlide);
      });
    },
    [endSlide, scrollOffset, slide, target]
  );

  return { slide, isSliding, slidePage };
}
