import type { StepDoneResult, Task, TaskChangeRequest } from '@run-my-day/core/task';

interface TimedSave extends Pick<TaskChangeRequest, 'changeId'> {
  occurredAt?: string;
}

export interface StepSave extends TimedSave {
  result: StepDoneResult;
}

export interface ProgressSave extends TimedSave, Pick<Task, 'steps' | 'status'> {}
