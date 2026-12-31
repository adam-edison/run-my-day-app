import type {
  CompleteTaskRequest,
  SetStepReadyRequest,
  StepDoneResult,
  Task,
} from '@run-my-day/core/task';

interface TimedSave
  extends Pick<CompleteTaskRequest, 'changeId' | 'isExtra'>, Pick<SetStepReadyRequest, 'runId'> {
  occurredAt?: string;
}

export interface StepSave extends TimedSave {
  result: StepDoneResult;
}

export interface ProgressSave extends TimedSave, Pick<Task, 'steps' | 'status'> {}
