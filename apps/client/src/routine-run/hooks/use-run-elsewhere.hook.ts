import {
  isGoingPhase,
  moveRunHere,
  type RunSource,
  toRoutineRunState,
  toRunListState,
} from '@run-my-day/core/routine-run';
import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useEffectEvent } from 'react';

import { useGoBack } from '../../navigation/hooks/use-go-back.hook';
import { toRunPath, toStartPath } from '../run-paths';
import { useRunListActor, useRunList, useRunningRoutineState } from './use-routine-run.hook';

export function useRunsElsewhere() {
  const actor = useRunListActor();
  const { runsElsewhere } = useRunList(actor);
  const runHere = useCallback(
    async (runId: string) => {
      const { phase, source } = await moveRunHere(actor, runId);

      if (isGoingPhase(phase)) {
        const path = toRunPath(source);
        router.push(path);
      }
    },
    [actor]
  );

  return { runsElsewhere, runHere };
}

export function useLeaveMovedRun(source: RunSource): void {
  const actor = useRunListActor();
  const { phase } = useRunningRoutineState(actor);
  const { hasOtherRunningDevice } = useRunList(actor);
  const isFocused = useIsFocused();
  const goBack = useGoBack();
  const startPath = toStartPath(source);
  const leave = useEffectEvent(() => goBack(startPath));

  useEffect(() => {
    const snapshot = actor.getSnapshot();
    const isIdle = toRoutineRunState(snapshot).phase === 'idle';

    if (isFocused && isIdle && toRunListState(snapshot).hasOtherRunningDevice) {
      leave();
    }
  }, [actor, isFocused, phase, hasOtherRunningDevice]);
}
