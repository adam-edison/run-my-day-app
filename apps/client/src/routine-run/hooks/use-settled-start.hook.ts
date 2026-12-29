import { useEffect, useState } from 'react';

import type { RunStartInput } from '../routine-run.domain';
import { useStartedRun } from './use-started-run.hook';

const goingActions = { running: 'open', paused: 'resume' } as const;

export function useSettledStart({ source, canStart, saveStatus, isSettled }: RunStartInput) {
  const { toRunPhase, openRun } = useStartedRun();
  const [isWaiting, setWaiting] = useState(false);
  const isStopped = saveStatus === 'invalid' || saveStatus === 'refused';
  const runPhase = toRunPhase(source.id);

  useEffect(() => {
    if (!isWaiting || (!isSettled && !isStopped)) {
      return;
    }

    setWaiting(false);
    if (isSettled) {
      openRun(source);
    }
  }, [isWaiting, isSettled, isStopped, openRun, source]);

  if (runPhase !== 'none') {
    return {
      action: goingActions[runPhase],
      isBusy: false,
      canPress: true,
      onPress: () => openRun(source),
    };
  }

  return {
    action: 'start' as const,
    isBusy: isWaiting,
    canPress: canStart && !isStopped,
    onPress: () => setWaiting(true),
  };
}
