import { assertEvent } from 'xstate';

import { toTaskProgress } from '../task/task-progress.helpers';
import { toMergedContents } from './task-editor-merge.helpers';
import {
  readCompleteRequest,
  readRestoreRequest,
  readStepDoneRequest,
  readStepReadyRequest,
  readUndoRequest,
} from './task-editor-progress-requests.helpers';
import type {
  HistoryEntry,
  ProgressAction,
  TaskEditorContext,
  TaskEditorEffects,
  TaskEditorEvent,
  TaskEditorPieceInput,
} from './task-editor.domain';

export function toStepMarkedDoneContents({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, [
    'stepMarkedDone',
    'stepSetReady',
    'taskCompleted',
    'progressRestored',
    'stepFoundDone',
  ]);
  const merged = toMergedContents(context, event.task);
  return { ...merged, rejection: null };
}

export function toStepFoundDoneContents(input: TaskEditorPieceInput) {
  const { context } = input;
  const replayed = findReplayedEntries(context);
  const marked = toStepMarkedDoneContents(input);
  return {
    ...marked,
    undoEntries: context.undoEntries.filter(entry => !replayed.includes(entry)),
    redoEntries: [],
    isReplaying: false,
    rejection: 'alreadyDone' as const,
  };
}

export function toRecordedProgress({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, ['stepMarkedDone', 'stepSetReady', 'taskCompleted']);
  const { savedProgress: before, pendingCompletionId: id, pendingAction: action } = context;
  const after = toTaskProgress(event.task);
  const recorded: HistoryEntry = { kind: 'progress', completion: { id, before, after }, action };

  if (!context.isReplaying) {
    return { undoEntries: [...context.undoEntries, recorded], redoEntries: [] };
  }

  const replayed = findReplayedEntries(context);
  const undoEntries = context.undoEntries.map(entry =>
    replayed.includes(entry) ? recorded : entry
  );
  return { undoEntries, isReplaying: false };
}

export function toPendingActionContents(
  effects: TaskEditorEffects,
  { event }: TaskEditorPieceInput
) {
  assertEvent(event, ['stepDoneConfirmed', 'stepReadyChosen', 'taskCompleteConfirmed']);
  const pendingCompletionId = effects.createId();
  return { pendingAction: toProgressAction(event), pendingCompletionId, isReplaying: false };
}

export function toReplayedActionContents(
  effects: TaskEditorEffects,
  { event }: TaskEditorPieceInput
) {
  assertEvent(event, 'progressRedoRequested');
  const pendingCompletionId = effects.createId();
  return { pendingAction: event.action, pendingCompletionId, isReplaying: true };
}

export function toRefusedUndoContents({ context }: TaskEditorPieceInput) {
  const refused = context.redoEntries.filter(entry => entry.kind === 'progress').at(-1);
  return { redoEntries: context.redoEntries.filter(entry => entry !== refused) };
}

export function isRedoMark({ event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'progressRedoRequested');
  return event.action.type === 'markStepDone';
}

export function isRedoReady({ event }: TaskEditorPieceInput): boolean {
  assertEvent(event, 'progressRedoRequested');
  return event.action.type === 'setStepReady';
}

const restoreAnswers = {
  progressRestored: { target: 'idle', actions: 'recordStepMarkedDone' },
  restoreRefused: { target: 'idle', actions: 'recordRefusal' },
  restoreUnconfirmed: { target: 'idle', actions: 'recordRestoreUnconfirmed' },
} as const;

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
        stepReadyChosen: {
          guard: 'isSaved',
          target: 'settingReady',
          actions: ['clearErrors', 'recordPendingAction'],
        },
        taskCompleteConfirmed: {
          guard: 'isSaved',
          target: 'completing',
          actions: ['clearErrors', 'recordPendingAction'],
        },
        progressRestoreRequested: { target: 'restoring', actions: 'clearErrors' },
        completionUndoRequested: { target: 'undoing', actions: 'clearErrors' },
        progressRedoRequested: [
          {
            guard: 'isRedoMark',
            target: 'marking',
            actions: ['clearErrors', 'recordReplayedAction'],
          },
          {
            guard: 'isRedoReady',
            target: 'settingReady',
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
          actions: ['recordCompletion', 'recordProgressHistory', 'recordStepMarkedDone'],
        },
        stepFoundDone: { target: 'idle', actions: 'recordStepFoundDone' },
        markRefused: { target: 'idle', actions: 'recordRefusal' },
        markUnconfirmed: { target: 'idle', actions: 'recordStepDoneUnconfirmed' },
      },
    },
    settingReady: {
      invoke: { src: 'setStepReady', input: readStepReadyRequest },
      on: {
        stepSetReady: {
          target: 'idle',
          actions: ['recordProgressHistory', 'recordStepMarkedDone'],
        },
        readyRefused: { target: 'idle', actions: 'recordRefusal' },
        readyUnconfirmed: { target: 'idle', actions: 'recordReadyUnconfirmed' },
      },
    },
    restoring: {
      invoke: { src: 'restoreProgress', input: readRestoreRequest },
      on: restoreAnswers,
    },
    undoing: {
      invoke: { src: 'undoCompletion', input: readUndoRequest },
      on: {
        ...restoreAnswers,
        restoreRefused: { target: 'idle', actions: ['recordRefusal', 'dropRefusedUndo'] },
      },
    },
    completing: {
      invoke: { src: 'completeTask', input: readCompleteRequest },
      on: {
        taskCompleted: {
          target: 'idle',
          actions: ['recordCompletion', 'recordProgressHistory', 'recordStepMarkedDone'],
        },
        completeRefused: { target: 'idle', actions: 'recordRefusal' },
        completeUnconfirmed: { target: 'idle', actions: 'recordCompleteUnconfirmed' },
      },
    },
  },
} as const;

function findReplayedEntries({ isReplaying, undoEntries }: TaskEditorContext): HistoryEntry[] {
  const recorded = undoEntries.filter(entry => entry.kind === 'progress');
  return isReplaying ? recorded.slice(-1) : [];
}

function toProgressAction(
  event: Extract<
    TaskEditorEvent,
    { type: 'stepDoneConfirmed' | 'stepReadyChosen' | 'taskCompleteConfirmed' }
  >
): ProgressAction {
  if (event.type === 'taskCompleteConfirmed') {
    return { type: 'completeTask', keepsOpenSteps: event.keepsOpenSteps };
  }

  if (event.type === 'stepReadyChosen') {
    return { type: 'setStepReady', stepId: event.stepId };
  }

  const { stepId, timeSpentSeconds } = event;
  return { type: 'markStepDone', stepId, timeSpentSeconds };
}
