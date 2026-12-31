import { useRootNavigationState } from 'expo-router';

import { ROUTINE_PAGE, toBackLabel, toPreviousScreen } from '../back-label';
import { useTrailNames } from './use-trail-names.hook';

export function useBackLabel(fallback: string): string {
  const state = useRootNavigationState();
  const screen = toPreviousScreen(state);
  const routineId = screen?.name === ROUTINE_PAGE ? screen.id : null;
  const names = useTrailNames(routineId === null ? [] : [routineId]);
  return toBackLabel(screen, { fallback, names });
}
