import { emptyHistoryLists } from '@run-my-day/core/history-screen';
import { useMemo, useState } from 'react';

import type { LastHistoryProviderProps } from '../history.domain';
import { LastHistoryContext } from '../last-history.context';

export function LastHistoryProvider({ isShown, children }: LastHistoryProviderProps) {
  const [lists, keep] = useState(emptyHistoryLists);
  const lastHistory = useMemo(() => ({ lists, keep }), [lists]);

  if (!isShown && lists !== emptyHistoryLists) {
    keep(emptyHistoryLists);
  }

  return <LastHistoryContext value={lastHistory}>{children}</LastHistoryContext>;
}
