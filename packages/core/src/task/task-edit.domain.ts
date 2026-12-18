import type { Step, StepRequest, Task } from './task.domain';

export type StepEdit = StepRequest & Pick<Step, 'loopCount' | 'waitForDone'>;

export type StepUpdate = StepEdit & Pick<Step, 'status' | 'timeSpentSeconds'>;

export type EstimatedStep = Pick<Step, 'estimateSeconds' | 'loopCount'>;

export type TaskEdit = Pick<Task, 'title' | 'priority' | 'notes' | 'due' | 'repeat'> & {
  steps: StepEdit[];
};
