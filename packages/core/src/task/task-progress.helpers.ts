import { toFirstDayOfWeekAt, toUserDate } from '../day-and-time/user-date.helpers';
import { toNextDueDate } from './next-due-date.helpers';
import type {
  CompletionMoment,
  Step,
  StepRequest,
  StepUpdate,
  Task,
  TaskOutcome,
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
  const date = toNextDueDate({ repeat, dueDate: due.date, today, firstDayOfWeek });
  const steps = task.steps.map(step => ({
    ...step,
    status: 'ready' as const,
    timeSpentSeconds: null,
  }));
  return { ...task, status: 'ready', steps, due: { ...due, date } };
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
