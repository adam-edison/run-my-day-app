import type { PlanRow, PlanSpan } from '@run-my-day/core/task-view-plan';

import type { SegmentChoice } from '../form/segment.domain';

export const PLAN_SPAN_CHOICES: SegmentChoice<PlanSpan>[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];

export const PLAN_ARROW_LABELS: Record<PlanSpan, { back: string; forward: string }> = {
  week: { back: 'Previous 7 days', forward: 'Next 7 days' },
  month: { back: 'Previous 5 weeks', forward: 'Next 5 weeks' },
  year: { back: 'Previous 12 months', forward: 'Next 12 months' },
};

export const NO_TASKS_TEXT = 'No tasks';

export const ANY_DAY_TEXT = 'Any day';

export const VIEW_NOT_FOUND_MESSAGE = 'This view could not be found.';

export const PLAN_LOADING_MESSAGE = 'Loading the plan…';

export const PLAN_LOAD_FAILED_MESSAGE = 'The plan could not be loaded.';

export function toPlanRowLabel({ title, timesText, detail }: PlanRow): string {
  return [title, timesText, detail].filter(text => text !== null).join(', ');
}
