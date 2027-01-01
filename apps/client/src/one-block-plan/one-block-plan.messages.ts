import type { OneBlockSpan, PlanViewRow } from '@run-my-day/core/plan-view';

import type { SegmentChoice } from '../form/segment.domain';

export const ONE_BLOCK_SPAN_CHOICES: SegmentChoice<OneBlockSpan>[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];

export function toPlannedRowLabel({ title, timeText }: PlanViewRow): string {
  return `${title}, ${timeText}`;
}
