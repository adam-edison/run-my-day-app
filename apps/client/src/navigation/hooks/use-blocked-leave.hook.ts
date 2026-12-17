import { usePreventRemove } from 'expo-router';
import { useEffect, useRef } from 'react';

import type { BlockedLeaveInput } from '../navigation.domain';

export function useBlockedLeave({ isLeaveBlocked, isDone, onDone, send }: BlockedLeaveInput) {
  const blockedLeave = useRef<(() => void) | null>(null);

  usePreventRemove(isLeaveBlocked, ({ repeat }) => {
    blockedLeave.current = repeat;
    send({ type: 'leaveRequested' });
  });

  useEffect(() => {
    if (!isDone) {
      return;
    }

    const repeatLeave = blockedLeave.current;
    blockedLeave.current = null;
    (repeatLeave ?? onDone)();
  }, [isDone, onDone]);

  return {
    requestLeave(): void {
      blockedLeave.current = null;
      send({ type: 'leaveRequested' });
    },
    cancelLeave(): void {
      blockedLeave.current = null;
      send({ type: 'leaveCanceled' });
    },
    leaveWithoutChange(): void {
      send({ type: 'changesDiscarded' });
    },
  };
}
