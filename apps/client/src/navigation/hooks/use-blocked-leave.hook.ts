import { usePreventRemove, useRoute } from 'expo-router';
import { useContext, useEffect, useEffectEvent, useRef } from 'react';

import { LeaveGuardsContext } from '../leave-guards.context';
import type { LeaveRequest } from '../leave-guards.domain';
import type { BlockedLeaveInput } from '../navigation.domain';

export function useBlockedLeave({
  isLeaveBlocked,
  hasError,
  isDone,
  onDone,
  send,
}: BlockedLeaveInput) {
  const blockedLeave = useRef<LeaveRequest | null>(null);
  const { key: pageKey } = useRoute();
  const addLeaveGuard = useContext(LeaveGuardsContext);

  const disablePrevention = usePreventRemove(isLeaveBlocked, ({ repeat }) => {
    blockedLeave.current = { onLeave: repeat };
    send({ type: 'leaveRequested' });
  });

  const askToLeave = useEffectEvent(({ onLeave, onStay }: LeaveRequest) => {
    blockedLeave.current = {
      onStay,
      onLeave: () => {
        disablePrevention();
        onLeave();
      },
    };
    send({ type: 'leaveRequested' });
  });

  useEffect(() => {
    return hasError ? addLeaveGuard(pageKey, askToLeave) : undefined;
  }, [addLeaveGuard, hasError, pageKey]);

  useEffect(() => {
    if (!isDone) {
      return;
    }

    const repeatLeave = blockedLeave.current?.onLeave;
    blockedLeave.current = null;
    (repeatLeave ?? onDone)();
  }, [isDone, onDone]);

  return {
    requestLeave(): void {
      blockedLeave.current = null;
      send({ type: 'leaveRequested' });
    },
    cancelLeave(): void {
      const stay = blockedLeave.current?.onStay;
      blockedLeave.current = null;
      send({ type: 'leaveCanceled' });
      stay?.();
    },
    leaveWithoutChange(): void {
      send({ type: 'changesDiscarded' });
    },
  };
}
