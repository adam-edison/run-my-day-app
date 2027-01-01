import { type AreaName, toShownArea } from '@run-my-day/core/area-pages';
import { useNavigationContainerRef, useRootNavigationState } from 'expo-router';
import { useEffect, useRef } from 'react';

import { askAboutHiddenPage, showArea } from '../area-switch';
import { toPageStack } from '../page-stack';
import { useAreaMemory } from './use-area-memory.hook';
import { useKeptScroll } from './use-kept-scroll.hook';
import { useLeaveGuards } from './use-leave-guards.hook';
import { useLeftArea } from './use-left-area.hook';

export function useAreaPages() {
  const container = useNavigationContainerRef();
  const rootState = useRootNavigationState();
  const stack = toPageStack(rootState);
  const memory = useAreaMemory(stack);
  const latestMemory = useRef(memory);
  const { addLeaveGuard, findLeaveGuards } = useLeaveGuards();
  const shownArea = toShownArea(stack, memory);
  const switchInput = { container, latestMemory, findLeaveGuards };

  useEffect(() => {
    latestMemory.current = memory;
  }, [memory]);

  useKeptScroll(stack);
  useLeftArea(shownArea, areaBefore => askAboutHiddenPage(switchInput, areaBefore));

  return {
    memory,
    shownArea,
    addLeaveGuard,
    showArea: (area: AreaName) => showArea(switchInput, area),
  };
}
