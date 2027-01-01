import type { OpenPage } from '@run-my-day/core/area-pages';
import { useCallback, useRef } from 'react';

import type { AddLeaveGuard, AskToLeave, LeaveGuard } from '../leave-guards.domain';

export function useLeaveGuards() {
  const guards = useRef(new Map<string, AskToLeave>());

  const addLeaveGuard = useCallback<AddLeaveGuard>((pageKey, ask) => {
    guards.current.set(pageKey, ask);
    return () => guards.current.delete(pageKey);
  }, []);

  const findLeaveGuards = useCallback(
    (pages: readonly OpenPage[]): LeaveGuard[] =>
      pages.flatMap(({ key: pageKey = '' }) => {
        const ask = guards.current.get(pageKey);
        return ask === undefined ? [] : [{ pageKey, ask }];
      }),
    []
  );

  return { addLeaveGuard, findLeaveGuards };
}
