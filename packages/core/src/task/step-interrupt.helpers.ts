import type { StepDoneResult } from './step-done.domain';
import type { InterruptStepRequest } from './task-change.domain';
import { isLockedStatus } from './task-lock.helpers';
import type { Task } from './task.domain';

export function toStepInterrupted(before: Task, request: InterruptStepRequest): StepDoneResult {
  const { stepId, elapsedSeconds, completionCount } = request;
  const step = before.steps.find(candidate => candidate.id === stepId);

  if (completionCount < before.completionCount || step?.status === 'done') {
    return { type: 'unchanged' };
  }

  if (step === undefined) {
    return { type: 'refused', refusal: 'notFound' };
  }

  if (isLockedStatus(before.status)) {
    return { type: 'refused', refusal: 'taskLocked' };
  }

  const steps = before.steps.map(saved =>
    saved.id === stepId ? { ...saved, status: 'interrupted' as const, elapsedSeconds } : saved
  );
  return { type: 'progress', steps, status: before.status };
}
