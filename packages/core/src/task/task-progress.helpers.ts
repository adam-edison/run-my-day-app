import type {
  Step,
  StepRequest,
  StepUpdate,
  TaskOutcome,
  Task,
  TaskProgress,
  TaskStatus,
} from './task.domain';

export function markStepDone(
  steps: Step[],
  stepId: string,
  timeSpentSeconds: number | null
): Step[] {
  return steps.map(step =>
    step.id === stepId && !isStepEnded(step) ? { ...step, status: 'done', timeSpentSeconds } : step
  );
}

export function completeAllSteps(steps: Step[]): Step[] {
  return steps.map(step =>
    isStepEnded(step) ? step : { ...step, status: 'done', timeSpentSeconds: step.estimateSeconds }
  );
}

export function reopenSteps<Progress extends StepUpdate>(
  steps: Progress[],
  stepIds: string[]
): Progress[] {
  return steps.map(step =>
    step.id !== undefined && stepIds.includes(step.id) && step.status === 'done'
      ? { ...step, status: 'ready', timeSpentSeconds: null }
      : step
  );
}

export function toStatusAfterReopen(
  steps: Pick<Step, 'status'>[],
  status: TaskStatus,
  statusBeforeDone: TaskStatus
): TaskStatus {
  const isStillComplete = toTaskOutcome(steps) === 'complete';
  return status === 'done' && !isStillComplete ? statusBeforeDone : status;
}

export function applyStepProgress(steps: Step[], progress: TaskProgress['steps']): Step[] {
  return steps.map(step => {
    const restored = progress.find(stepProgress => stepProgress.id === step.id);
    return restored === undefined ? step : { ...step, ...restored };
  });
}

export function toTaskProgress({ status, steps }: Pick<Task, 'status' | 'steps'>): TaskProgress {
  const stepProgress = steps.map(({ id, status: stepStatus, timeSpentSeconds }) => ({
    id,
    status: stepStatus,
    timeSpentSeconds,
  }));
  return { status, steps: stepProgress };
}

export function toTaskOutcome(steps: Pick<Step, 'status'>[]): TaskOutcome {
  const isEveryStepEnded = steps.every(isStepEnded);

  if (!isEveryStepEnded) {
    return 'open';
  }

  const hasDoneStep = steps.some(step => step.status === 'done');
  return hasDoneStep ? 'complete' : 'skipped';
}

export function toStatusAfterSteps(steps: Pick<Step, 'status'>[], status: TaskStatus): TaskStatus {
  return toTaskOutcome(steps) === 'complete' ? 'done' : status;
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
