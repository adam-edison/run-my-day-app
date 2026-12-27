import { router } from 'expo-router';
import { useCallback } from 'react';

import type { StartedRunPhase } from '../routine-run.domain';
import { useRunningRoutine, useRunStart, useWaitingRuns } from './use-routine-run.hook';

export function useStartedRoutine() {
  const { state, isGoing } = useRunningRoutine(false);
  const waitingRuns = useWaitingRuns();
  const startRun = useRunStart();
  const goingPhase: StartedRunPhase = state.phase === 'paused' ? 'paused' : 'running';
  const openRun = useCallback(
    (routineId: string) => {
      startRun(routineId);
      router.push({ pathname: '/routines/[id]/run', params: { id: routineId } });
    },
    [startRun]
  );

  return {
    toRunPhase: (routineId: string): StartedRunPhase => {
      if (isGoing && state.routineId === routineId) {
        return goingPhase;
      }

      return waitingRuns.some(run => run.routineId === routineId) ? 'paused' : 'none';
    },
    openRun,
  };
}
