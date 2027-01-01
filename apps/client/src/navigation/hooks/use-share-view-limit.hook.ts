import type { TaskViewLimit } from '@run-my-day/core/task-view';
import { useContext, useEffect } from 'react';

import { ViewLimitContext } from '../view-limit.context';

export function useShareViewLimit(limit: TaskViewLimit | null): void {
  const { share } = useContext(ViewLimitContext);

  useEffect(() => {
    share(limit);
  }, [share, limit]);

  useEffect(() => () => share(null), [share]);
}
