import { useRootNavigationState } from 'expo-router';

import { toBackLabel, toPreviousScreen } from '../back-label';
import { useTrailNames } from './use-trail-names.hook';

export function useBackLabel(fallback: string): string {
  const state = useRootNavigationState();
  const screen = toPreviousScreen(state);
  const routineId = screen?.name === 'routines/[id]' ? screen.id : null;
  const names = useTrailNames(routineId === null ? [] : [routineId]);
  return toBackLabel(screen, { fallback, names });
}
