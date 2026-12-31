import type { Label } from '@run-my-day/core/label';
import type { TaskListQuery, TaskListRange } from '@run-my-day/core/task-screen';
import type {
  LimitUse,
  OrderedTaskViewQuery,
  TaskViewLimit,
  TooLongStep,
} from '@run-my-day/core/task-view';
import type { SQL } from 'drizzle-orm';

import type { TaskValuesMoment } from './device-data.domain';

export type RoutineTaskRead = (askingViewId: string | null) => string[];

export interface TaskListMoment extends Pick<TaskValuesMoment, 'versions' | 'now' | 'today'> {
  labels: Label[];
  readRoutineTaskIds: RoutineTaskRead;
}

export interface TaskQueryMoment {
  today: string;
  labels: Label[];
  readRoutineTaskIds: () => string[];
}

export type ShownView = OrderedTaskViewQuery & { id?: string | null };

export interface PlacedParts {
  firstIds: string[];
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
  withinIds: string[];
  tooLongTaskIds: string[];
  tooLongSteps: TooLongStep[];
  limitUse: LimitUse;
}

export interface LongTasksRead {
  view: ShownView;
  limit: TaskViewLimit;
  search: string;
}

export interface TasksWithinLimit {
  ids: string[];
  use: LimitUse;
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
