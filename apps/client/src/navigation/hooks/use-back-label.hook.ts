import { toAreaStack } from '@run-my-day/core/area-pages';
import { useRootNavigationState } from 'expo-router';
import { useContext } from 'react';

import { AreaMemoryContext } from '../area-memory.context';
import { ROUTINE_PAGE, toBackLabel, toPreviousScreen } from '../back-label';
import { toPageStack } from '../page-stack';
import { useTrailNames } from './use-trail-names.hook';

export function useBackLabel(fallback: string): string {
  const state = useRootNavigationState();
  const memory = useContext(AreaMemoryContext);
  const stack = toPageStack(state);
  const areaStack = toAreaStack(stack, memory);
  const screen = toPreviousScreen(areaStack);
  const routineId = screen?.name === ROUTINE_PAGE ? screen.id : null;
  const names = useTrailNames(routineId === null ? [] : [routineId]);
  return toBackLabel(screen, { fallback, names });
}
