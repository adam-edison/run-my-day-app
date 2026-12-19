import type { Step, StepRequest, Task } from './task.domain';

export type StepEdit = StepRequest & Pick<Step, 'loopCount' | 'waitForDone'>;

export type StepUpdate = StepEdit & Pick<Step, 'status' | 'timeSpentSeconds'>;

export type EstimatedStep = Pick<Step, 'estimateSeconds' | 'loopCount'>;

export type TaskEdit = Pick<Task, 'title' | 'priority' | 'notes' | 'due' | 'repeat'> & {
  steps: StepEdit[];
};

export type TaskUpdate = Pick<
  Task,
  'id' | 'title' | 'status' | 'priority' | 'notes' | 'due' | 'repeat' | 'lastCompletedAt'
> & {
  steps: StepUpdate[];
  removedRepeat?: Task['repeat'];
};

export type TaskEditRefusal = 'taskLocked' | 'doneStepLocked' | 'endCountBelowCompletions';

export type TaskUpdateResult =
  | { type: 'update'; update: TaskUpdate; edit: TaskEdit }
  | { type: 'refused'; refusal: TaskEditRefusal };

export interface TaskUpdateMoment {
  previousRepeat: Task['repeat'];
  now: string;
}
