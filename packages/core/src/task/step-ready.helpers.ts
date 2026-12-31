import { freshProgress } from './step-loops.helpers';
import type { StepReadyResult } from './step-ready.domain';
import type { SetStepReadyRequest } from './task-change.domain';
import type { Task } from './task.domain';

export function toStepReady(
  before: Task,
  { stepId }: Pick<SetStepReadyRequest, 'stepId'>
): StepReadyResult {
  const step = before.steps.find(candidate => candidate.id === stepId);

  if (step === undefined) {
    return { type: 'refused', refusal: 'notFound' };
  }

  if (before.status === 'canceled' || before.status === 'archived') {
    return { type: 'refused', refusal: 'taskLocked' };
  }

  if (step.status === 'interrupted') {
    const steps = before.steps.map(saved =>
      saved.id === stepId
        ? { ...saved, status: 'ready' as const, elapsedSeconds: undefined }
        : saved
    );
    return { type: 'progress', steps, status: before.status };
  }

  if (step.status !== 'done') {
    return { type: 'unchanged' };
  }

  const steps = before.steps.map(saved =>
    saved.id === stepId ? { ...saved, ...freshProgress } : saved
  );
  const reopened = before.statusBeforeDone ?? 'ready';
  return { type: 'progress', steps, status: before.status === 'done' ? reopened : before.status };
}
