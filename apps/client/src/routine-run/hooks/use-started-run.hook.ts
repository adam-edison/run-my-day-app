import type { RunSource } from '@run-my-day/core/routine-run';
import { router } from 'expo-router';
import { useCallback } from 'react';

import type { StartedRunPhase } from '../routine-run.domain';
import { toRunPath } from '../run-paths';
import { useRunningRoutine, useRunStart, useWaitingRuns } from './use-routine-run.hook';

export function useStartedRun() {
  const { state, isGoing } = useRunningRoutine(false);
  const waitingRuns = useWaitingRuns();
  const startRun = useRunStart();
  const goingPhase: StartedRunPhase = state.phase === 'paused' ? 'paused' : 'running';
  const openRun = useCallback(
    (source: RunSource) => {
      const path = toRunPath(source);
      startRun(source);
      router.push(path);
    },
    [startRun]
  );

  return {
    toRunPhase: (sourceId: string): StartedRunPhase => {
      if (isGoing && state.source.id === sourceId) {
        return goingPhase;
      }

      return waitingRuns.some(run => run.source.id === sourceId) ? 'paused' : 'none';
    },
    openRun,
  };
}
