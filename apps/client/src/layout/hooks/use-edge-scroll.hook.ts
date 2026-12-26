import { type ComponentRef, useEffect, useRef } from 'react';
import type { ScrollView } from 'react-native';

import type { ScrollRequest } from '../layout.domain';

export function useEdgeScroll({ edge, count }: ScrollRequest) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    if (edge === 'end') {
      scrollRef.current?.scrollToEnd();
    }

    if (edge === 'start') {
      scrollRef.current?.scrollTo({ y: 0 });
    }
  }, [edge, count]);

  return scrollRef;
}
