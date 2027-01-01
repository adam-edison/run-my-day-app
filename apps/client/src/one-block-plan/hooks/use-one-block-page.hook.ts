import { type OneBlockPlace, toOneBlockPage, toPlanViewSource } from '@run-my-day/core/plan-view';
import { useMemo } from 'react';

import type { OneBlockPlanProps } from '../one-block-plan.domain';

export function useOneBlockPage(
  { blockId, moment }: Pick<OneBlockPlanProps, 'blockId' | 'moment'>,
  place: OneBlockPlace
) {
  const source = useMemo(() => toPlanViewSource(moment), [moment]);
  return useMemo(() => toOneBlockPage(source, blockId, place), [source, blockId, place]);
}
