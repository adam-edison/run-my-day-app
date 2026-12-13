import { assertEvent } from 'xstate';

import type {
  MarkStepDoneRequest,
  RestoreProgressRequest,
  StepStatus,
  Task,
  TaskIdRequest,
} from '../task/task.domain';
import type { Repeat, RepeatDraft } from '../task/repeat.domain';
import { toTaskProgress } from '../task/task-progress.helpers';
import { toDueDraft } from './task-changes.helpers';
import type {
  HistoryEntry,
  ProgressAction,
  TaskDraft,
  TaskEditorContext,
  TaskEditorPieceInput,
} from './task-editor.domain';

export function toStepMarkedDoneContents({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, ['stepMarkedDone', 'taskCompleted', 'progressRestored']);
  const { task } = event;
  const draft = toDraftWithSavedProgress(context, task);
  const savedProgress = toTaskProgress(task);
  return { draft, savedStatus: task.status, savedProgress, rejection: null };
}

export function toRecordedProgress({ context }: TaskEditorPieceInput) {
  if (context.isReplaying) {
    return { isReplaying: false };
  }

  const before = context.savedProgress;
  const entry: HistoryEntry = { kind: 'progress', before, action: context.pendingAction };
  return { undoEntries: [...context.undoEntries, entry], redoEntries: [] };
}

export function toPendingActionContents({ event }: TaskEditorPieceInput) {
  assertEvent(event, ['stepDoneConfirmed', 'taskCompleteConfirmed']);
  const pendingAction: ProgressAction =
    event.type === 'stepDoneConfirmed'
      ? {
          type: 'markStepDone',
          stepId: event.stepId,
          timeSpentSeconds: event.timeSpentSeconds,
        }
      : { type: 'completeTask' };
  return { pendingAction, isReplaying: false };
}

export function toReplayedActionContents({ event }: TaskEditorPieceInput) {
  assertEvent(event, 'progressRedoRequested');
  return { pendingAction: event.action, isReplaying: true };
}

export function isRedoMark({ event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'progressRedoRequested');
  return event.action.type === 'markStepDone';
}

export function toDraftWithSavedProgress(context: TaskEditorContext, task: Task): TaskDraft {
  const { draft, savedStatus } = context;
  const status = draft.status === savedStatus ? task.status : draft.status;
  const savedDue = toDueDraft(context.savedProgress.due);
  const isDueUnchanged = JSON.stringify(draft.due) === JSON.stringify(savedDue);
  const due = isDueUnchanged ? toDueDraft(task.due) : draft.due;
  const savedEntries = task.steps.map(step => [step.id, step.status] as const);
  const savedStatuses = new Map(savedEntries);
  const repeat = toDraftRepeatWithCount(draft.repeat, task.repeat);
  return { ...withStepStatuses(draft, savedStatuses), status, due, repeat };
}

export function keepCurrentProgress(restored: TaskDraft, current: TaskDraft): TaskDraft {
  const status = current.status === 'done' ? current.status : restored.status;
  const currentEntries = current.steps.map(step => [step.key, step.status] as const);
  const currentStatuses = new Map(currentEntries);
  return { ...withStepStatuses(restored, currentStatuses), status };
}

export const progressRegion = {
  initial: 'idle',
  states: {
    idle: {
      on: {
        stepDoneConfirmed: {
          guard: 'isSaved',
          target: 'marking',
          actions: ['clearErrors', 'recordPendingAction'],
        },
        taskCompleteConfirmed: {
          guard: 'isSaved',
          target: 'completing',
          actions: ['clearErrors', 'recordPendingAction'],
        },
        progressRestoreRequested: { target: 'restoring', actions: 'clearErrors' },
        progressRedoRequested: [
          {
            guard: 'isRedoMark',
            target: 'marking',
            actions: ['clearErrors', 'recordReplayedAction'],
          },
          { target: 'completing', actions: ['clearErrors', 'recordReplayedAction'] },
        ],
      },
    },
    marking: {
      invoke: { src: 'markStepDone', input: readStepDoneRequest },
      on: {
        stepMarkedDone: {
          target: 'idle',
          actions: ['recordProgressHistory', 'recordStepMarkedDone'],
        },
        markRefused: { target: 'idle', actions: 'recordRefusal' },
        markUnconfirmed: { target: 'idle', actions: 'recordStepDoneUnconfirmed' },
      },
    },
    restoring: {
      invoke: { src: 'restoreProgress', input: readRestoreRequest },
      on: {
        progressRestored: { target: 'idle', actions: 'recordStepMarkedDone' },
        restoreRefused: { target: 'idle', actions: 'recordRefusal' },
        restoreUnconfirmed: { target: 'idle', actions: 'recordRestoreUnconfirmed' },
      },
    },
    completing: {
      invoke: { src: 'completeTask', input: readCompleteRequest },
      on: {
        taskCompleted: {
          target: 'idle',
          actions: ['recordProgressHistory', 'recordStepMarkedDone'],
        },
        completeRefused: { target: 'idle', actions: 'recordRefusal' },
        completeUnconfirmed: { target: 'idle', actions: 'recordCompleteUnconfirmed' },
      },
    },
  },
} as const;

function readStepDoneRequest({ context }: TaskEditorPieceInput): MarkStepDoneRequest {
  const action = context.pendingAction;

  if (action.type !== 'markStepDone') {
    throw new Error('Marking a step done needs a step');
  }

  return { id: context.taskId, stepId: action.stepId, timeSpentSeconds: action.timeSpentSeconds };
}

function withStepStatuses(draft: TaskDraft, statuses: Map<string, StepStatus>): TaskDraft {
  const steps = draft.steps.map(step => ({
    ...step,
    status: statuses.get(step.key) ?? step.status,
  }));
  return { ...draft, steps };
}

function readRestoreRequest({ context, event }: TaskEditorPieceInput): RestoreProgressRequest {
  assertEvent(event, 'progressRestoreRequested');
  return { id: context.taskId, ...event.progress };
}

function readCompleteRequest({ context }: TaskEditorPieceInput): TaskIdRequest {
  return { id: context.taskId };
}

function toDraftRepeatWithCount(draft: RepeatDraft, saved: Repeat | null): RepeatDraft {
  const isCounted = saved !== null && saved.type !== 'specificDates' && draft.ends === 'afterCount';

  if (!isCounted || saved.ends.type !== 'afterCount') {
    return draft;
  }

  return { ...draft, endCount: String(saved.ends.count) };
}
