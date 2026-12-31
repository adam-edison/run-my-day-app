import type { DayMoment } from '../task/task.domain';
import type { TaskViewLimit } from './task-view.domain';

export interface TooLongStep {
  taskId: string;
  taskTitle: string;
  stepId: string;
  stepTitle: string;
  estimateSeconds: number;
}

export interface LimitedTasks<ViewTask> {
  tasks: ViewTask[];
  isReached: boolean;
}

export interface LimitUse {
  limit: TaskViewLimit;
  used: number;
}

export interface LimitPartsInput<ViewTask> {
  tasks: ViewTask[];
  limit: TaskViewLimit | null;
  withinCount: number;
  moment: DayMoment;
}

export interface LimitParts<ViewTask> {
  tooLong: ViewTask[];
  within: ViewTask[];
  after: ViewTask[];
  notDue: ViewTask[];
}
