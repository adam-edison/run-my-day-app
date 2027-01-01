import type { OneBlockRow, OneBlockSpan } from '@run-my-day/core/plan-view';

import type { SegmentChoice } from '../form/segment.domain';

export const ONE_BLOCK_SPAN_CHOICES: SegmentChoice<OneBlockSpan>[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];

export const DOES_NOT_FIT_TEXT = 'does not fit';

export function toPlannedRowLabel({ title, timeText, doesFit }: OneBlockRow): string {
  const label = `${title}, ${timeText}`;
  return doesFit ? label : `${label}, ${DOES_NOT_FIT_TEXT}`;
}
