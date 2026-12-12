import { toFirstDayOfWeekAt, toUserDate } from '../day-and-time/user-date.helpers';
import { toNextDueDate } from './next-due-date.helpers';
import type { Repeat } from './repeat.domain';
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
  const next = toNextDueDate({ repeat, dueDate: due.date, today, firstDayOfWeek });

  if (next.type === 'ended') {
    return task;
  }

  const steps = task.steps.map(step => ({
    ...step,
    status: 'ready' as const,
    timeSpentSeconds: null,
  }));
  const nextRepeat = toRepeatAfterMove(repeat);
  return { ...task, status: 'ready', steps, due: { ...due, date: next.date }, repeat: nextRepeat };
}

export function moveOnMissedTask(task: Task, { history, now }: CompletionMoment): Task {
  if (!isMovedOnAtDayEnd(task)) {
    return task;
  }

  const today = toUserDate(history, now);
  const firstDayOfWeek = toFirstDayOfWeekAt(history, now);
  let moved = task;

  while (moved.due !== null && moved.repeat !== null && moved.due.date < today) {
    const { due, repeat } = moved;
    const next = toNextDueDate({ repeat, dueDate: due.date, today: due.date, firstDayOfWeek });

    if (next.type === 'ended') {
      return moved;
    }

    moved = { ...moved, due: { ...due, date: next.date }, repeat: toRepeatAfterMove(repeat) };
  }

  return moved;
}

export function hasOnlyOwnStepIds(savedSteps: Step[], stepRequests: StepRequest[]): boolean {
  const savedIdList = savedSteps.map(step => step.id);
  const savedIds = new Set(savedIdList);
  const requestIds = stepRequests.flatMap(({ id }) => (id === undefined ? [] : [id]));
  const uniqueRequestIds = new Set(requestIds);
  const isEachIdOwned = requestIds.every(id => savedIds.has(id));
  const isEachIdUnique = uniqueRequestIds.size === requestIds.length;
  return isEachIdOwned && isEachIdUnique;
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

function toRepeatAfterMove(repeat: Repeat): Repeat {
  if (repeat.type === 'dates' || repeat.ends.type !== 'afterRepeats') {
    return repeat;
  }

  const ends = { ...repeat.ends, repeats: repeat.ends.repeats - 1 };
  return { ...repeat, ends };
}

function isMovedOnAtDayEnd({ status, repeat }: Task): boolean {
  if (status === 'done' || status === 'canceled' || repeat === null) {
    return false;
  }

  const isByDueDate = repeat.type === 'dates' || repeat.basis === 'dueDate';
  return isByDueDate && repeat.ifMissed === 'moveOn';
}
