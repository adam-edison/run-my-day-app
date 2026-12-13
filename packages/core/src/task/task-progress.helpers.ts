import { toFirstDayOfWeekAt, toUserDate } from '../day-and-time/user-date.helpers';
import { toNextOccurrence } from './next-occurrence.helpers';
import type {
  CompletionMoment,
  Step,
  StepRequest,
  StepUpdate,
  Task,
  TaskOutcome,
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

export function applyStepProgress(steps: Step[], progress: TaskProgress['steps']): Step[] {
  return steps.map(step => {
    const restored = progress.find(stepProgress => stepProgress.id === step.id);
    return restored === undefined ? step : { ...step, ...restored };
  });
}

export function toTaskProgress({
  status,
  steps,
  due,
}: Pick<Task, 'status' | 'steps' | 'due'>): TaskProgress {
  const stepProgress = steps.map(({ id, status: stepStatus, timeSpentSeconds }) => ({
    id,
    status: stepStatus,
    timeSpentSeconds,
  }));
  return { status, steps: stepProgress, due };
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

export function restartRecurringTask(task: Task, { history, now }: CompletionMoment): Task {
  const { status, due, repeat } = task;

  if (status !== 'done' || due === null || repeat === null) {
    return task;
  }

  const today = toUserDate(history, now);
  const firstDayOfWeek = toFirstDayOfWeekAt(history, now);
  const next = toNextOccurrence({ repeat, dueDate: due.date, today, firstDayOfWeek });

  if (next.type === 'ended') {
    return task;
  }

  const steps = task.steps.map(step => ({
    ...step,
    status: 'ready' as const,
    timeSpentSeconds: null,
  }));
  return {
    ...task,
    status: 'ready',
    steps,
    due: { ...due, date: next.dueDate },
    repeat: next.repeat,
  };
}

export function keepStepProgress(savedSteps: Step[], stepRequests: StepRequest[]): StepUpdate[] {
  return stepRequests.map(stepRequest => {
    const saved = savedSteps.find(step => step.id === stepRequest.id);
    const status = saved?.status ?? 'ready';
    const timeSpentSeconds = saved?.timeSpentSeconds ?? null;
    return { ...stepRequest, status, timeSpentSeconds };
  });
}

export function isDoneStepChanged(savedSteps: Step[], stepRequests: StepRequest[]): boolean {
  const doneSteps = savedSteps.filter(step => step.status === 'done');
  return doneSteps.some(doneStep => {
    const requested = stepRequests.find(stepRequest => stepRequest.id === doneStep.id);
    const isSame =
      requested?.title === doneStep.title && requested.estimateSeconds === doneStep.estimateSeconds;
    return !isSame;
  });
}

function isStepEnded({ status }: Pick<Step, 'status'>): boolean {
  return status === 'done' || status === 'skipped';
}
