import { toOverText } from '@run-my-day/core/block-screen';
import type { PlanViewBlock, PlanViewSpan } from '@run-my-day/core/plan-view';

import type { SegmentChoice } from '../form/segment.domain';

export const PLAN_VIEW_SPAN_CHOICES: SegmentChoice<PlanViewSpan>[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'overbooked', label: 'Overbooked' },
];

export const PLAN_VIEW_ARROW_LABELS: Record<
  PlanViewSpan,
  { back: string; forward: string } | null
> = {
  day: { back: 'Previous day', forward: 'Next day' },
  week: { back: 'Previous week', forward: 'Next week' },
  overbooked: null,
};

export const SCHEDULE_LOADING_MESSAGE = 'Loading your schedule…';

export const SCHEDULE_LOAD_FAILED_MESSAGE = 'Your schedule could not be loaded.';

export const NEVER_READ_MESSAGE = 'No calendar events yet';

export function toPlanViewBlockLabel({
  time,
  name,
  isNow,
  workText,
  overMinutes,
}: PlanViewBlock): string {
  const detail = overMinutes > 0 ? toOverText(overMinutes) : workText;
  return [time, name, ...(isNow ? ['now'] : []), detail].join(', ');
}
