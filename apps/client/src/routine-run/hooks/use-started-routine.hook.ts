import { router } from 'expo-router';
import { useCallback } from 'react';

import type { StartedRunPhase } from '../routine-run.domain';
import { useGoingRuns, useRunStart } from './use-routine-run.hook';

export function useStartedRoutine() {
  const goingRuns = useGoingRuns();
  const startRun = useRunStart();
  const openRun = useCallback(
    (routineId: string) => {
      startRun(routineId);
      router.push({ pathname: '/routines/[id]/run', params: { id: routineId } });
    },
    [startRun]
  );

  return {
    toRunPhase: (routineId: string): StartedRunPhase => {
      const going = goingRuns.find(run => run.routineId === routineId);

      if (going === undefined) {
        return 'none';
      }

      return going.phase === 'paused' ? 'paused' : 'running';
    },
    openRun,
  };
}
