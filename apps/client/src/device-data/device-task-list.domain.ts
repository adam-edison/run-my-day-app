import type { Label } from '@run-my-day/core/label';
import type { SkippedTask } from '@run-my-day/core/skipped-task';
import type { TaskListQuery, TaskListRange } from '@run-my-day/core/task-screen';
import type { LimitUse, OrderedTaskViewQuery, TaskViewLimit } from '@run-my-day/core/task-view';
import type { SQL } from 'drizzle-orm';

import type { TaskValuesMoment } from './device-data.domain';

export type RoutineTaskRead = (askingViewId: string | null) => string[];

export interface TaskListMoment extends Pick<
  TaskValuesMoment,
  'versions' | 'history' | 'now' | 'today'
> {
  labels: Label[];
  skippedTasks: SkippedTask[];
  readRoutineTaskIds: RoutineTaskRead;
}

export interface TaskQueryMoment extends Pick<
  TaskListMoment,
  'history' | 'today' | 'labels' | 'skippedTasks'
> {
  readRoutineTaskIds: () => string[];
}

export type ShownView = OrderedTaskViewQuery & { id?: string | null };

export interface PlacedParts {
  leadingIds: string[][];
  isLast: SQL;
}

export interface PlacedRead {
  view: OrderedTaskViewQuery | null;
  moment: TaskQueryMoment;
  condition: SQL | undefined;
  range: TaskListRange;
  parts?: PlacedParts;
}

export interface LimitedView {
  playedIds: string[];
  withinIds: string[];
  tooLongIds: string[];
  fittingLimit: TaskViewLimit | null;
  limitUse: LimitUse;
}

export interface LongTasksRead {
  view: ShownView;
  limit: TaskViewLimit;
  search: string;
}

export interface TaskPageRead {
  query: TaskListQuery;
  moment: TaskListMoment;
  limitedViews: LimitedView[];
}

export interface ViewTasksRead {
  view: ShownView;
  moment: TaskListMoment;
  range: TaskListRange;
  extraCondition: SQL | undefined;
}
