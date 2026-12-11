import type { Step, StepRequest, StepUpdate, TaskOutcome } from './task.domain';

export function markStepDone(
  steps: Step[],
  stepId: string,
  timeSpentSeconds: number | null
): Step[] {
  return steps.map(step =>
    step.id === stepId && !isStepEnded(step) ? { ...step, status: 'done', timeSpentSeconds } : step
  );
}

export function skipTask(steps: Step[]): Step[] {
  return steps.map(step => (isStepEnded(step) ? step : { ...step, status: 'skipped' }));
}

export function toTaskOutcome(steps: Pick<Step, 'status'>[]): TaskOutcome {
  const isEveryStepEnded = steps.every(isStepEnded);

  if (!isEveryStepEnded) {
    return 'open';
  }

  const hasDoneStep = steps.some(step => step.status === 'done');
  return hasDoneStep ? 'complete' : 'skipped';
}

export function keepStepProgress(savedSteps: Step[], stepRequests: StepRequest[]): StepUpdate[] {
  return stepRequests.map(stepRequest => {
    const saved = savedSteps.find(step => step.id === stepRequest.id);
    const status = saved?.status ?? 'ready';
    const timeSpentSeconds = saved?.timeSpentSeconds ?? null;
    return { ...stepRequest, status, timeSpentSeconds };
  });
}

function isStepEnded({ status }: Pick<Step, 'status'>): boolean {
  return status === 'done' || status === 'skipped';
}
