import { toFirstDayOfWeekAt, toUserDate } from '../day-and-time/user-date.helpers';
import { toNextOccurrence } from './next-occurrence.helpers';
import { defaultStepLoopCount, defaultStepWaitForDone } from './step-limits.domain';
import type { StepProgress } from './step-loops.domain';
import {
  finishEveryLoop,
  finishLoop,
  freshProgress,
  toRoundCount,
  toStepProgress,
} from './step-loops.helpers';
import type {
  CompletionRecord,
  StepEdit,
  StepUpdate,
  TaskCompletionState,
} from './task-edit.domain';
import type {
  CompletionMoment,
  NextDueTask,
  Step,
  StepGroup,
  Task,
  TaskOutcome,
  TaskStatus,
} from './task.domain';
import type { StepRequest } from './step-request.domain';
import type { MarkStepDoneRequest, TaskProgress } from './task-request.domain';

export function markStepDone(
  steps: Step[],
  groups: StepGroup[],
  { stepId, timeSpentSeconds }: Pick<MarkStepDoneRequest, 'stepId' | 'timeSpentSeconds'>
): Step[] {
  return steps.map(step => {
    const roundCount = toRoundCount(step.groupId, groups);
    const isMarked = step.id === stepId && !isStepEnded(step);
    return isMarked ? finishLoop(step, roundCount, timeSpentSeconds) : step;
  });
}

export function toShareDone(steps: Pick<Step, 'status'>[]): number {
  const doneCount = steps.filter(step => step.status === 'done').length;
  return steps.length === 0 ? 0 : doneCount / steps.length;
}

export function isStepDone(steps: Step[], stepId: string): boolean {
  return steps.some(step => step.id === stepId && step.status === 'done');
}

export function completeAllSteps(steps: Step[], groups: StepGroup[]): Step[] {
  return steps.map(step => {
    const roundCount = toRoundCount(step.groupId, groups);
    return isStepEnded(step) ? step : finishEveryLoop(step, roundCount);
  });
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
  completionCount,
  postponeCount,
}: Omit<TaskProgress, 'steps'> & Pick<Task, 'steps'>): TaskProgress {
  const stepProgress = steps.map(step => ({ id: step.id, ...toStepProgress(step) }));
  const counts = { completionCount, postponeCount };
  return { status, steps: stepProgress, due, repeat, lastCompletedAt, ...counts };
}

export function toCompletionRecord(
  { status: statusBefore, lastCompletedAt, completionCount, postponeCount }: TaskCompletionState,
  status: TaskStatus,
  now: string
): CompletionRecord {
  const isCompleted = status === 'done' && statusBefore !== 'done';
  return isCompleted
    ? { lastCompletedAt: now, completionCount: completionCount + 1, postponeCount: 0 }
    : { lastCompletedAt, completionCount, postponeCount };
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
  return steps.map(step => ({ ...step, ...freshProgress }));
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
  return stepEdits.map(({ progress = freshProgress, ...stepEdit }) => {
    const savedStep = saved.steps.find(step => step.id === stepEdit.id);
    const kept = toKeptProgress(savedStep, stepEdit.groupId ?? null, progress);
    return { ...stepEdit, ...(isMovedBack ? freshProgress : kept) };
  });
}

export function isDoneStepChanged(savedSteps: Step[], stepEdits: StepEdit[]): boolean {
  const doneSteps = savedSteps.filter(step => step.status === 'done');
  return doneSteps.some(doneStep => {
    const requested = stepEdits.find(stepEdit => stepEdit.id === doneStep.id);
    const isSame =
      requested === undefined ||
      (requested.title === doneStep.title &&
        requested.estimateSeconds === doneStep.estimateSeconds &&
        requested.loopCount === doneStep.loopCount &&
        requested.waitForDone === doneStep.waitForDone);
    return !isSame;
  });
}

export function isStepEnded({ status }: Pick<Step, 'status'>): boolean {
  return status === 'done' || status === 'skipped';
}

function toKeptProgress(
  savedStep: Step | undefined,
  groupId: string | null,
  progress: StepProgress
): StepProgress {
  if (savedStep === undefined) {
    return progress;
  }

  const isKept = savedStep.groupId === groupId || isStepEnded(savedStep);
  return isKept ? toStepProgress(savedStep) : { ...progress, status: savedStep.status };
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
