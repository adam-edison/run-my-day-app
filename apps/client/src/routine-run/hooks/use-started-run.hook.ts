import type { RunSource } from '@run-my-day/core/routine-run';
import { router } from 'expo-router';
import { useCallback } from 'react';

import type { StartedRunPhase } from '../routine-run.domain';
import { toRunPath } from '../run-paths';
import { useGoingRuns, useRunStart } from './use-routine-run.hook';

export function useStartedRun() {
  const goingRuns = useGoingRuns();
  const startRun = useRunStart();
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
      const going = goingRuns.find(run => run.sourceId === sourceId);

      if (going === undefined) {
        return 'none';
      }

      return going.phase === 'paused' ? 'paused' : 'running';
    },
    openRun,
  };
}
