import { assertEvent } from 'xstate';

import type { CompleteTaskRequest, SetStepReadyRequest } from '../task/task-change.domain';
import type { MarkStepDoneRequest, RestoreProgressRequest } from '../task/task-request.domain';
import type { CompletionUndoInput } from './task-editor-api.domain';
import type { TaskEditorPieceInput } from './task-editor.domain';

export function readStepDoneRequest({ context }: TaskEditorPieceInput): MarkStepDoneRequest {
  const action = context.pendingAction;

  if (action.type !== 'markStepDone') {
    throw new Error('Marking a step done needs a step');
  }

  const { stepId, timeSpentSeconds } = action;
  return { id: context.taskId, stepId, timeSpentSeconds, changeId: context.pendingCompletionId };
}

export function readStepReadyRequest({ context }: TaskEditorPieceInput): SetStepReadyRequest {
  const action = context.pendingAction;

  if (action.type !== 'setStepReady') {
    throw new Error('Setting a step to Ready needs a step');
  }

  return { id: context.taskId, stepId: action.stepId, changeId: context.pendingCompletionId };
}

export function readRestoreRequest({
  context,
  event,
}: TaskEditorPieceInput): RestoreProgressRequest {
  assertEvent(event, 'progressRestoreRequested');
  return { id: context.taskId, ...event.progress };
}

export function readUndoRequest({ context, event }: TaskEditorPieceInput): CompletionUndoInput {
  assertEvent(event, 'completionUndoRequested');
  const { id: completionId, ...completion } = event.completion;
  return { id: context.taskId, completionId, completion };
}

export function readCompleteRequest({ context }: TaskEditorPieceInput): CompleteTaskRequest {
  const action = context.pendingAction;

  if (action.type !== 'completeTask') {
    throw new Error('Completing a task needs a choice for its open steps');
  }

  const { keepsOpenSteps } = action;
  return { id: context.taskId, changeId: context.pendingCompletionId, keepsOpenSteps };
}
