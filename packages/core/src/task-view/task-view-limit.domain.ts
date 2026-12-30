import type { Step } from '../task/task.domain';

export interface TooLongStep {
  taskId: string;
  stepId: string;
  stepTitle: string;
  estimateSeconds: number;
  limitSeconds: number;
}

export interface LimitedTasks<ViewTask> {
  tasks: ViewTask[];
  isReached: boolean;
}

export interface LimitedStep extends Pick<Step, 'estimateSeconds'> {
  runsInBackground?: boolean | undefined;
}
