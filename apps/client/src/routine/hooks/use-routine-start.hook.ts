import { useEffect, useState } from 'react';

import { useStartedRoutine } from '../../routine-run/hooks/use-started-routine.hook';
import type { RoutineStartInput } from '../routine.domain';

export function useRoutineStart({ id, saveStatus, isSettled }: RoutineStartInput) {
  const { toRunPhase, openRun } = useStartedRoutine();
  const [isWaiting, setWaiting] = useState(false);
  const isStopped = saveStatus === 'invalid' || saveStatus === 'refused';

  useEffect(() => {
    if (!isWaiting || (!isSettled && !isStopped)) {
      return;
    }

    setWaiting(false);
    if (isSettled) {
      openRun(id);
    }
  }, [isWaiting, isSettled, isStopped, openRun, id]);

  return {
    runPhase: toRunPhase(id),
    isWaiting,
    canStart: !isStopped,
    start: () => setWaiting(true),
    open: () => openRun(id),
  };
}
