import { toFirstDayOfWeekAt, toUserDate } from '../day-and-time/user-date.helpers';
import { isAnnouncementOn } from './announcement-setting.helpers';
import { isKeepingDone } from './completion-record.helpers';
import { toNextOccurrence } from './next-occurrence.helpers';
import {
  defaultStepLoopCount,
  defaultStepRunsInBackground,
  defaultStepWaitForDone,
} from './step-limits.domain';
import type { StepProgress } from './step-loops.domain';
import {
  finishEveryLoop,
  finishLoop,
  freshProgress,
  toRoundCount,
  toStepProgress,
} from './step-loops.helpers';
import type { DoneState, StepEdit, StepUpdate } from './task-edit.domain';
import type {
  CompletionMoment,
  NextDueTask,
  Step,
  StepGroup,
  Task,
  TaskStatus,
} from './task.domain';
import type { StepRequest } from './step-request.domain';
import type { CompleteTaskRequest } from './task-change.domain';
import type { MarkStepDoneRequest, TaskProgress } from './task-request.domain';

export function markStepDone(
  steps: Step[],
  groups: StepGroup[],
  { stepId, timeSpentSeconds }: Pick<MarkStepDoneRequest, 'stepId' | 'timeSpentSeconds'>
): Step[] {
  return steps.map(step => {
    const roundCount = toRoundCount(step.groupId, groups);
    const isMarked = step.id === stepId && step.status !== 'done';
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
    return step.status === 'done' ? step : finishEveryLoop(step, roundCount);
  });
}

export function toCompletedProgress(
  { steps, groups, status }: Pick<Task, 'steps' | 'groups' | 'status'>,
  { keepsOpenSteps }: Pick<CompleteTaskRequest, 'keepsOpenSteps'>
): Pick<Task, 'steps' | 'status'> {
  return {
    steps: keepsOpenSteps ? steps : completeAllSteps(steps, groups),
    status: status === 'archived' ? status : 'done',
  };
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
  statusBeforeDone,
}: Omit<TaskProgress, 'steps'> & Pick<Task, 'steps'>): TaskProgress {
  const stepProgress = steps.map(step => ({ id: step.id, ...toStepProgress(step) }));
  const counts = { completionCount, postponeCount };
  const schedule = { due, repeat };
  return { status, steps: stepProgress, ...schedule, lastCompletedAt, ...counts, statusBeforeDone };
}

export function isMovingBack(from: DoneState, to: TaskStatus): boolean {
  if (isKeepingDone(to)) {
    return false;
  }

  return from.status === 'done' || isDoneBeforeArchive(from);
}

export function isEveryStepDone(steps: Pick<Step, 'status'>[]): boolean {
  return steps.every(step => step.status === 'done');
}

export function toStatusAfterSteps(steps: Pick<Step, 'status'>[], status: TaskStatus): TaskStatus {
  return status !== 'archived' && isEveryStepDone(steps) ? 'done' : status;
}

export function restartRecurringTask(task: Task, moment: CompletionMoment): Task {
  if (task.status !== 'done' || task.repeat === null) {
    return task;
  }

  const next = toNextDueTask(task, moment);

  if (next.type === 'ended') {
    return { ...task, repeat: null };
  }

  const steps = toFreshSteps(task.steps);
  return { ...next.task, status: 'ready', statusBeforeDone: undefined, steps };
}

const newStepSettings: Pick<
  StepRequest,
  'loopCount' | 'waitForDone' | 'runsInBackground' | 'announcesStart'
> & { loopCount: number; waitForDone: boolean } = {
  loopCount: defaultStepLoopCount,
  waitForDone: defaultStepWaitForDone,
  runsInBackground: defaultStepRunsInBackground,
};

export function toFreshSteps(steps: Step[]): Step[] {
  return steps.map(step => ({ ...step, ...freshProgress }));
}

export function keepStepSettings(savedSteps: Step[], stepRequests: StepRequest[]): StepEdit[] {
  return stepRequests.map(stepRequest => {
    const saved = savedSteps.find(step => step.id === stepRequest.id) ?? newStepSettings;
    const loopCount = stepRequest.loopCount ?? saved.loopCount;
    const waitForDone = stepRequest.waitForDone ?? saved.waitForDone;
    const runsInBackground = stepRequest.runsInBackground ?? saved.runsInBackground;
    const announcesStart = stepRequest.announcesStart ?? saved.announcesStart;
    return { ...stepRequest, loopCount, waitForDone, runsInBackground, announcesStart };
  });
}

export function keepStepProgress(
  saved: Pick<Task, 'status' | 'steps' | 'statusBeforeDone'>,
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
        requested.waitForDone === doneStep.waitForDone &&
        (requested.runsInBackground ?? defaultStepRunsInBackground) ===
          (doneStep.runsInBackground ?? defaultStepRunsInBackground) &&
        isAnnouncementOn(requested.announcesStart) === isAnnouncementOn(doneStep.announcesStart));
    return !isSame;
  });
}

function toKeptProgress(
  savedStep: Step | undefined,
  groupId: string | null,
  progress: StepProgress
): StepProgress {
  if (savedStep === undefined) {
    return progress;
  }

  const isKept = savedStep.groupId === groupId || savedStep.status === 'done';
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

function isDoneBeforeArchive({ status, steps, statusBeforeDone }: DoneState): boolean {
  return status === 'archived' && (statusBeforeDone !== undefined || isEveryStepDone(steps));
}
