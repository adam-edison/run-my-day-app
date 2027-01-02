import { useScrollOffset } from 'react-native-reanimated';

import type { PageScrollProviderProps } from '../layout.domain';
import { PageScrollContext, PageScrollOffsetContext } from '../page-scroll.context';

export function PageScrollProvider({ scrollRef, children }: PageScrollProviderProps) {
  const scrollOffset = useScrollOffset(scrollRef);

  return (
    <PageScrollContext value={scrollRef}>
      <PageScrollOffsetContext value={scrollOffset}>{children}</PageScrollOffsetContext>
    </PageScrollContext>
  );
}
