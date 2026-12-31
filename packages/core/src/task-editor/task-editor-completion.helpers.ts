import { assertEvent } from 'xstate';

import { isSameValue } from '../change/item-changes.helpers';
import type { TaskEditorPieceInput } from './task-editor.domain';

export function isRecurringCompletion({ context, event }: TaskEditorPieceInput): boolean {
  assertEvent(event, ['stepMarkedDone', 'taskCompleted']);
  const { task } = event;
  const isRestarted = task.status !== 'done' && task.steps.every(step => step.status !== 'done');
  return context.savedProgress.repeat !== null && task.repeat !== null && isRestarted;
}

export function isDueKeptCompletion({ context, event }: TaskEditorPieceInput): boolean {
  assertEvent(event, ['stepMarkedDone', 'taskCompleted']);
  const { status, completionCount, due, extraCompletions } = event.task;
  const { savedProgress } = context;
  const isCompletion = completionCount !== savedProgress.completionCount;
  const isReadyAgain = isCompletion && status !== 'done';
  return extraCompletions === true && isReadyAgain && isSameValue(due, savedProgress.due);
}

export function toCompletionContents({ context }: TaskEditorPieceInput) {
  return { completedDue: context.savedProgress.due };
}

const hidden = '.hidden';

const restartedCompletion = [
  { guard: 'isDueKeptCompletion', target: '.stayed' },
  { guard: 'isRecurringCompletion', target: '.moving' },
] as const;

export const completionRegion = {
  initial: 'hidden',
  on: {
    stepMarkedDone: restartedCompletion,
    taskCompleted: restartedCompletion,
    draftChanged: hidden,
    stepDoneConfirmed: hidden,
    stepReadyChosen: hidden,
    taskCompleteConfirmed: hidden,
    progressRestoreRequested: hidden,
    completionUndoRequested: hidden,
    progressRedoRequested: hidden,
    completionClosed: hidden,
  },
  states: {
    hidden: {},
    moving: { after: { completionMoveDelay: 'moved' } },
    moved: {},
    stayed: {},
  },
} as const;
