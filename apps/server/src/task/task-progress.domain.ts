import type { SetStepReadyRequest, StepDoneResult, Task } from '@run-my-day/core/task';

interface TimedSave extends Pick<SetStepReadyRequest, 'changeId' | 'runId'> {
  occurredAt?: string;
}

export interface StepSave extends TimedSave {
  result: StepDoneResult;
}

export interface ProgressSave extends TimedSave, Pick<Task, 'steps' | 'status'> {}
