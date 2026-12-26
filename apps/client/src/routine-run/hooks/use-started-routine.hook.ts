import { router } from 'expo-router';
import { useCallback } from 'react';

import type { StartedRunPhase } from '../routine-run.domain';
import { useRunningRoutine } from './use-routine-run.hook';

export function useStartedRoutine() {
  const { state, isGoing, resume } = useRunningRoutine(false);
  const { phase, routineId: startedId } = state;
  const isPaused = phase === 'paused';
  const goingPhase: StartedRunPhase = isPaused ? 'paused' : 'running';
  const openRun = useCallback(
    (routineId: string) => {
      if (isPaused && startedId === routineId) {
        resume();
      }
      router.push({ pathname: '/routines/[id]/run', params: { id: routineId } });
    },
    [isPaused, startedId, resume]
  );

  return {
    toRunPhase: (routineId: string): StartedRunPhase =>
      isGoing && startedId === routineId ? goingPhase : 'none',
    openRun,
  };
}
