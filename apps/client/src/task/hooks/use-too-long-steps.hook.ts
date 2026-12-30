import type { TaskListPage } from '@run-my-day/core/task-screen';
import type { TaskViewLimit } from '@run-my-day/core/task-view';
import { useState } from 'react';

import type { TooLongStepsProps } from '../task.domain';

export function useTooLongSteps(
  page: TaskListPage | null,
  viewId: string | null,
  onRaiseLimit: (limit: TaskViewLimit) => void
): TooLongStepsProps {
  const [openedViewId, setOpenedViewId] = useState<string | null>(null);
  return {
    steps: page?.tooLongSteps ?? [],
    isListShown: page !== null && page.matchCount > 0,
    areAllShown: openedViewId !== null && openedViewId === viewId,
    onShowAll: () => setOpenedViewId(viewId),
    onRaiseLimit,
  };
}
