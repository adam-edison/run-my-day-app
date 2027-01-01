import {
  type PlanViewMoment,
  type PlanViewPlace,
  toPlanViewPage,
  toPlanViewSource,
} from '@run-my-day/core/plan-view';
import { useMemo } from 'react';

export function usePlanViewPage(moment: PlanViewMoment, { span, move }: PlanViewPlace) {
  const source = useMemo(() => toPlanViewSource(moment), [moment]);
  return useMemo(() => toPlanViewPage(source, { span, move }), [source, span, move]);
}
