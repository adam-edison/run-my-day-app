import { toFirstDayOfWeekAt, toUserDate } from '../day-and-time/user-date.helpers';
import { toNextOccurrence } from './next-occurrence.helpers';
import { defaultStepLoopCount, defaultStepWaitForDone } from './step-limits.domain';
import type { StepEdit, StepUpdate } from './task-edit.domain';
import type {
  CompletionMoment,
  NextDueTask,
  Step,
  StepRequest,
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
  return steps.map(step => {
    if (step.id !== stepId || isStepEnded(step)) {
      return step;
    }

    const prior = step.status === 'interrupted' ? (step.timeSpentSeconds ?? 0) : 0;
    const total = timeSpentSeconds === null ? null : prior + timeSpentSeconds;
    return { ...step, status: 'done', timeSpentSeconds: total };
  });
}

export function isStepDone(steps: Step[], stepId: string): boolean {
  return steps.some(step => step.id === stepId && step.status === 'done');
}

export function interruptStep(steps: Step[], stepId: string, timeSpentSeconds: number): Step[] {
  return steps.map(step => {
    if (step.id !== stepId || isStepEnded(step)) {
      return step;
    }

    const elapsed = (step.timeSpentSeconds ?? 0) + Math.max(0, timeSpentSeconds);
    return { ...step, status: 'interrupted', timeSpentSeconds: elapsed || null };
  });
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
  repeat,
  lastCompletedAt,
}: Pick<Task, 'status' | 'steps' | 'due' | 'repeat' | 'lastCompletedAt'>): TaskProgress {
  const stepProgress = steps.map(({ id, status: stepStatus, timeSpentSeconds }) => ({
    id,
    status: stepStatus,
    timeSpentSeconds,
  }));
  return { status, steps: stepProgress, due, repeat, lastCompletedAt };
}

export function toLastCompletedAt(
  before: Pick<Task, 'status' | 'lastCompletedAt'>,
  status: TaskStatus,
  now: string
) {
  const isCompleted = status === 'done' && before.status !== 'done';
  return isCompleted ? now : before.lastCompletedAt;
}

export function isMovingBack(
  from: { status: TaskStatus; steps: Pick<Step, 'status'>[] },
  to: TaskStatus
): boolean {
  if (to === 'done' || to === 'archived') {
    return false;
  }

  return from.status === 'done' || isDoneBeforeArchive(from);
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
  return status !== 'archived' && toTaskOutcome(steps) === 'complete' ? 'done' : status;
}

export function restartRecurringTask(task: Task, moment: CompletionMoment): Task {
  if (task.status !== 'done' || task.repeat === null) {
    return task;
  }

  const next = toNextDueTask(task, moment);

  if (next.type === 'ended') {
    return { ...task, repeat: null };
  }

  return { ...next.task, status: 'ready', steps: toFreshSteps(task.steps) };
}

export function toFreshSteps(steps: Step[]): Step[] {
  return steps.map(step => ({ ...step, status: 'ready', timeSpentSeconds: null }));
}

export function keepStepSettings(savedSteps: Step[], stepRequests: StepRequest[]): StepEdit[] {
  return stepRequests.map(stepRequest => {
    const saved = savedSteps.find(step => step.id === stepRequest.id);
    const loopCount = stepRequest.loopCount ?? saved?.loopCount ?? defaultStepLoopCount;
    const waitForDone = stepRequest.waitForDone ?? saved?.waitForDone ?? defaultStepWaitForDone;
    return { ...stepRequest, loopCount, waitForDone };
  });
}

export function keepStepProgress(
  saved: Pick<Task, 'status' | 'steps'>,
  stepEdits: StepEdit[],
  status: TaskStatus
): StepUpdate[] {
  const isMovedBack = isMovingBack(saved, status);
  return stepEdits.map(stepEdit => {
    const savedStep = isMovedBack ? undefined : saved.steps.find(step => step.id === stepEdit.id);
    const stepStatus = savedStep?.status ?? 'ready';
    const timeSpentSeconds = savedStep?.timeSpentSeconds ?? null;
    return { ...stepEdit, status: stepStatus, timeSpentSeconds };
  });
}

export function isDoneStepChanged(savedSteps: Step[], stepEdits: StepEdit[]): boolean {
  const doneSteps = savedSteps.filter(step => step.status === 'done');
  return doneSteps.some(doneStep => {
    const requested = stepEdits.find(stepEdit => stepEdit.id === doneStep.id);
    const isSame =
      requested?.title === doneStep.title &&
      requested.estimateSeconds === doneStep.estimateSeconds &&
      requested.loopCount === doneStep.loopCount &&
      requested.waitForDone === doneStep.waitForDone;
    return !isSame;
  });
}

export function isStepEnded({ status }: Pick<Step, 'status'>): boolean {
  return status === 'done' || status === 'skipped';
}

function toNextDueTask(task: Task, { history, now }: CompletionMoment): NextDueTask {
  const { due, repeat } = task;

  if (due === null || repeat === null) {
    return { type: 'ended' };
  }

  const today = toUserDate(history, now);
  const firstDayOfWeek = toFirstDayOfWeekAt(history, now);
  const next = toNextOccurrence({ repeat, dueDate: due.date, today, firstDayOfWeek });

  if (next.type === 'ended') {
    return next;
  }

  const moved = { ...task, due: { ...due, date: next.dueDate }, repeat: next.repeat };
  return { type: 'moved', task: moved };
}

function isDoneBeforeArchive(task: { status: TaskStatus; steps: Pick<Step, 'status'>[] }): boolean {
  return task.status === 'archived' && toTaskOutcome(task.steps) === 'complete';
}
