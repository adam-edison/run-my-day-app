import { toPlanSource, toTaskViewPlanPage } from '@run-my-day/core/task-view-plan';
import { useMemo } from 'react';

import type { LoadedPlanProps } from '../task-view-plan.domain';

export function usePlanPage({
  read,
  place,
  moment,
}: Pick<LoadedPlanProps, 'read' | 'place' | 'moment'>) {
  const { span, move, chosenId } = place;
  const { deviceTimeZone, now } = moment;
  const source = useMemo(
    () => toPlanSource({ ...read, deviceTimeZone, now }, { span, move }),
    [read, deviceTimeZone, now, span, move]
  );
  return useMemo(() => toTaskViewPlanPage(source, chosenId), [source, chosenId]);
}
