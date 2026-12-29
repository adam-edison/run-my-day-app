import {
  moveRunHere,
  type RunSource,
  toRoutineRunState,
  toRunListState,
} from '@run-my-day/core/routine-run';
import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect } from 'react';

import { goBackOr } from '../../navigation/go-back';
import { toRunPath, toStartPath } from '../run-paths';
import { useRoutineRunActorRef, useRunList, useRunningRoutineState } from './use-routine-run.hook';

export function useRunsElsewhere() {
  const actor = useRoutineRunActorRef();
  const { runsElsewhere } = useRunList(actor);
  const runHere = useCallback(
    async (runId: string) => {
      const { phase, source } = await moveRunHere(actor, runId);

      if (phase === 'running' || phase === 'paused') {
        const path = toRunPath(source);
        router.push(path);
      }
    },
    [actor]
  );

  return { runsElsewhere, runHere };
}

export function useLeaveMovedRun(source: RunSource): void {
  const actor = useRoutineRunActorRef();
  const { phase } = useRunningRoutineState(actor);
  const { hasOtherRunningDevice } = useRunList(actor);
  const isFocused = useIsFocused();
  const startPath = toStartPath(source);

  useEffect(() => {
    const snapshot = actor.getSnapshot();
    const isIdle = toRoutineRunState(snapshot).phase === 'idle';

    if (isFocused && isIdle && toRunListState(snapshot).hasOtherRunningDevice) {
      goBackOr(startPath);
    }
  }, [actor, isFocused, phase, hasOtherRunningDevice, startPath]);
}
