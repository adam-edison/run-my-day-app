import { assertEvent } from 'xstate';

import type {
  MarkStepDoneRequest,
  RestoreProgressRequest,
  TaskIdRequest,
} from '../task/task.domain';
import { toTaskProgress } from '../task/task-progress.helpers';
import { toDraftWithSavedProgress } from './task-editor-saved-progress.helpers';
import type {
  HistoryEntry,
  ProgressAction,
  TaskEditorEvent,
  TaskEditorPieceInput,
} from './task-editor.domain';

export function toStepMarkedDoneContents({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, ['stepMarkedDone', 'taskCompleted', 'occurrenceSkipped', 'progressRestored']);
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
  assertEvent(event, ['stepDoneConfirmed', 'taskCompleteConfirmed', 'occurrenceSkipConfirmed']);
  return { pendingAction: toProgressAction(event), isReplaying: false };
}

export function toReplayedActionContents({ event }: TaskEditorPieceInput) {
  assertEvent(event, 'progressRedoRequested');
  return { pendingAction: event.action, isReplaying: true };
}

export function isRedoMark({ event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'progressRedoRequested');
  return event.action.type === 'markStepDone';
}

export function isRedoSkip({ event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'progressRedoRequested');
  return event.action.type === 'skipOccurrence';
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
        occurrenceSkipConfirmed: {
          guard: 'isSaved',
          target: 'skipping',
          actions: ['clearErrors', 'recordPendingAction'],
        },
        progressRestoreRequested: { target: 'restoring', actions: 'clearErrors' },
        progressRedoRequested: [
          {
            guard: 'isRedoMark',
            target: 'marking',
            actions: ['clearErrors', 'recordReplayedAction'],
          },
          {
            guard: 'isRedoSkip',
            target: 'skipping',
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
    skipping: {
      invoke: { src: 'skipOccurrence', input: readCompleteRequest },
      on: {
        occurrenceSkipped: {
          target: 'idle',
          actions: ['recordProgressHistory', 'recordStepMarkedDone'],
        },
        skipRefused: { target: 'idle', actions: 'recordRefusal' },
        skipUnconfirmed: { target: 'idle', actions: 'recordSkipUnconfirmed' },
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

function readRestoreRequest({ context, event }: TaskEditorPieceInput): RestoreProgressRequest {
  assertEvent(event, 'progressRestoreRequested');
  return { id: context.taskId, ...event.progress };
}

function readCompleteRequest({ context }: TaskEditorPieceInput): TaskIdRequest {
  return { id: context.taskId };
}

function toProgressAction(
  event: Extract<
    TaskEditorEvent,
    { type: 'stepDoneConfirmed' | 'taskCompleteConfirmed' | 'occurrenceSkipConfirmed' }
  >
): ProgressAction {
  if (event.type === 'stepDoneConfirmed') {
    const { stepId, timeSpentSeconds } = event;
    return { type: 'markStepDone', stepId, timeSpentSeconds };
  }

  return event.type === 'taskCompleteConfirmed'
    ? { type: 'completeTask' }
    : { type: 'skipOccurrence' };
}
