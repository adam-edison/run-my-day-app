import { moveRunHere, toRoutineRunState, toRunListState } from '@run-my-day/core/routine-run';
import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect } from 'react';

import { goBackOr } from '../../navigation/go-back';
import { useRoutineRunActorRef, useRunList, useRunningRoutineState } from './use-routine-run.hook';

export function useRunsElsewhere() {
  const actor = useRoutineRunActorRef();
  const { runsElsewhere } = useRunList(actor);
  const runHere = useCallback(
    async (runId: string) => {
      const { phase, routineId } = await moveRunHere(actor, runId);

      if (phase === 'running' || phase === 'paused') {
        router.push({ pathname: '/routines/[id]/run', params: { id: routineId } });
      }
    },
    [actor]
  );

  return { runsElsewhere, runHere };
}

export function useLeaveMovedRun(): void {
  const actor = useRoutineRunActorRef();
  const { phase } = useRunningRoutineState(actor);
  const { hasOtherRunningDevice } = useRunList(actor);
  const isFocused = useIsFocused();

  useEffect(() => {
    const snapshot = actor.getSnapshot();
    const isIdle = toRoutineRunState(snapshot).phase === 'idle';

    if (isFocused && isIdle && toRunListState(snapshot).hasOtherRunningDevice) {
      goBackOr('/routines');
    }
  }, [actor, isFocused, phase, hasOtherRunningDevice]);
}
