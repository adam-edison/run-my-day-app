import { router } from 'expo-router';
import { useCallback } from 'react';

import type { StartedRunPhase } from '../routine-run.domain';
import { useRunningRoutine, useRunStart } from './use-routine-run.hook';

export function useStartedRoutine() {
  const { state, isGoing, resume } = useRunningRoutine(false);
  const startRun = useRunStart();
  const { phase, routineId: startedId } = state;
  const isPaused = phase === 'paused';
  const goingPhase: StartedRunPhase = isPaused ? 'paused' : 'running';
  const openRun = useCallback(
    (routineId: string) => {
      if (isPaused && startedId === routineId) {
        resume();
      } else {
        startRun(routineId);
      }
      router.push({ pathname: '/routines/[id]/run', params: { id: routineId } });
    },
    [isPaused, startedId, resume, startRun]
  );

  return {
    toRunPhase: (routineId: string): StartedRunPhase =>
      isGoing && startedId === routineId ? goingPhase : 'none',
    openRun,
  };
}
