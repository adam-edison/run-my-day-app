import { useCallback, useContext, useState } from 'react';
import { scrollTo, useAnimatedReaction, useSharedValue } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

import { PageScrollContext, PageScrollOffsetContext } from '../../layout/page-scroll.context';
import { toNextSlide } from '../page-slide.helpers';
import { slideFrom } from '../step-drag.animations';

export function usePageSlide() {
  const pageScroll = useContext(PageScrollContext);
  const scrollOffset = useContext(PageScrollOffsetContext);
  const pageTarget = useSharedValue(0);
  const slide = useSharedValue(0);
  const [isSliding, setIsSliding] = useState(false);
  useAnimatedReaction(
    () => slide.get(),
    (distance, previous) => {
      if (pageScroll !== undefined && previous !== null && distance !== previous) {
        scrollTo(pageScroll, 0, pageTarget.get() + distance, false);
      }
    }
  );

  const endSlide = useCallback(() => setIsSliding(false), []);
  const slidePage = useCallback(
    (distance: number) => {
      setIsSliding(true);
      scheduleOnUI(() => {
        'worklet';
        const current = { target: pageTarget.get(), slide: slide.get() };
        const next = toNextSlide(current, scrollOffset?.get() ?? 0, distance);
        pageTarget.set(next.target);
        slideFrom(slide, next.slide, endSlide);

        if (pageScroll !== undefined && distance !== 0) {
          scrollTo(pageScroll, 0, next.target + slide.get(), false);
        }
      });
    },
    [endSlide, pageScroll, pageTarget, scrollOffset, slide]
  );

  return { slide, pageTarget, isSliding, slidePage };
}
