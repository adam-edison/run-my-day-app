import { assertEvent } from 'xstate';

import type { TaskEditorPieceInput } from './task-editor.domain';

export function isRecurringCompletion({ context, event }: TaskEditorPieceInput): boolean {
  assertEvent(event, ['stepMarkedDone', 'taskCompleted']);
  const { task } = event;
  const isRestarted = task.status !== 'done' && task.steps.every(step => step.status !== 'done');
  return context.savedProgress.repeat !== null && task.repeat !== null && isRestarted;
}

export function toCompletionContents({ context }: TaskEditorPieceInput) {
  return { completedDue: context.savedProgress.due };
}

const hidden = '.hidden';

const recurringCompletion = { guard: 'isRecurringCompletion', target: '.moving' } as const;

export const completionRegion = {
  initial: 'hidden',
  on: {
    stepMarkedDone: recurringCompletion,
    taskCompleted: recurringCompletion,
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
  },
} as const;
