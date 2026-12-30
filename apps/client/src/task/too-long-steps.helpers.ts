import type { TooLongStep } from '@run-my-day/core/task-view';

import { rowMinHeight } from '../theme/theme.domain';
import type { TooLongStepsProps } from './task.domain';

export const tooLongHeaderHeight = 42;

export const moreRowHeight = 42;

const FIRST_STEPS = 3;

export function listShownTooLong({
  steps,
  areAllShown,
}: Pick<TooLongStepsProps, 'steps' | 'areAllShown'>): TooLongStep[] {
  return areAllShown ? steps : steps.slice(0, FIRST_STEPS);
}

export function toTooLongHeight(props: TooLongStepsProps): number {
  const { steps, isListShown } = props;

  if (steps.length === 0) {
    return 0;
  }

  const shown = listShownTooLong(props);
  const moreHeight = shown.length < steps.length ? moreRowHeight : 0;
  const fitsHeight = isListShown ? tooLongHeaderHeight : 0;
  return tooLongHeaderHeight + shown.length * rowMinHeight + moreHeight + fitsHeight;
}
