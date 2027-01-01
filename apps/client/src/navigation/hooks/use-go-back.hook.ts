import { hasPageBelow } from '@run-my-day/core/area-pages';
import { type Href, router, useNavigationContainerRef } from 'expo-router';
import { useContext } from 'react';

import { AreaMemoryContext } from '../area-memory.context';
import { readPageStack } from '../page-stack';

export function useGoBack(): (fallback: Href) => void {
  const container = useNavigationContainerRef();
  const memory = useContext(AreaMemoryContext);

  return fallback => {
    const stack = readPageStack(container);

    if (router.canGoBack() && hasPageBelow(stack, memory)) {
      router.back();
      return;
    }

    router.replace(fallback);
  };
}
