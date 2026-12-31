import type { Step } from '../task/task.domain';
import type { TaskViewLimit } from './task-view.domain';

export interface TooLongStep {
  taskId: string;
  taskTitle: string;
  stepId: string;
  stepTitle: string;
  estimateSeconds: number;
  limitSeconds: number;
}

export interface LimitedTasks<ViewTask> {
  tasks: ViewTask[];
  isReached: boolean;
}

export interface LimitUse {
  limit: TaskViewLimit;
  used: number;
  nextSeconds: number | null;
}

export interface LimitPartsInput<ViewTask> {
  tasks: ViewTask[];
  limit: TaskViewLimit | null;
  withinCount: number;
  today: string;
}

export interface LimitParts<ViewTask> {
  within: ViewTask[];
  after: ViewTask[];
  otherDays: ViewTask[];
}

export interface LimitedStep extends Pick<Step, 'estimateSeconds'> {
  runsInBackground?: boolean | undefined;
}
