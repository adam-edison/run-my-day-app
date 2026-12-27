import { assertEvent } from 'xstate';

import { isWholeTaskChange } from '../task/completion-undo.helpers';
import { toTaskProgress } from '../task/task-progress.helpers';
import type { CompletionUndoInput } from '../task-editor/task-editor-api.domain';
import type {
  TaskMenuEffects,
  TaskMenuNotice,
  TaskMenuPieceInput,
  TaskMenuRequest,
  TaskMenuUndo,
  UndoableNotice,
} from './task-menu.domain';

export function isOpenable({ event }: TaskMenuPieceInput): boolean {
  assertEvent(event, 'opened');
  return event.task.status !== 'archived';
}

export function toOpenedContents({ event }: TaskMenuPieceInput) {
  assertEvent(event, 'opened');
  return { task: event.task };
}

export function toRequestContents(
  effects: TaskMenuEffects,
  { context, event }: TaskMenuPieceInput
) {
  assertEvent(event, 'changeChosen');

  if (context.task === null) {
    throw new Error('A change needs the task that the menu was opened for');
  }

  const { change } = event;
  return { request: { task: context.task, changeId: effects.createId(), change }, notice: null };
}

export function toChangedContents({ context, event }: TaskMenuPieceInput) {
  assertEvent(event, 'changed');
  const { task, changeId } = readRequest({ context });
  const completion = { before: toTaskProgress(task), after: toTaskProgress(event.task) };
  const undo = { taskId: task.id, completionId: changeId, completion };
  const isNoticed = isWholeTaskChange(completion) || event.task.due !== null;
  return { notice: isNoticed ? toChangeNotice(undo) : null };
}

export function toRefusedContents({ event }: TaskMenuPieceInput) {
  assertEvent(event, 'refused');
  const { rejection } = event;
  return { notice: { type: 'refused' as const, rejection } };
}

export function hasUndo({ context }: Pick<TaskMenuPieceInput, 'context'>): boolean {
  return isUndoable(context.notice);
}

export function readRequest({ context }: Pick<TaskMenuPieceInput, 'context'>): TaskMenuRequest {
  if (context.request === null) {
    throw new Error('A change is sent only after it is chosen');
  }

  return context.request;
}

export function readUndoRequest({
  context,
}: Pick<TaskMenuPieceInput, 'context'>): CompletionUndoInput {
  if (!isUndoable(context.notice)) {
    throw new Error('Only a change that was made can be undone');
  }

  const { undo } = context.notice;
  return { id: undo.taskId, completionId: undo.completionId, completion: undo.completion };
}

export function isUndoable(notice: TaskMenuNotice | null): notice is UndoableNotice {
  return notice !== null && 'undo' in notice && notice.undo !== null;
}

function toChangeNotice(undo: TaskMenuUndo): TaskMenuNotice {
  const { after } = undo.completion;

  if (after.status === 'archived') {
    return { type: 'archived', undo };
  }

  if (after.due === null) {
    return { type: 'dateRemoved', undo };
  }

  return {
    type: 'dueMoved',
    due: after.due,
    undo: isWholeTaskChange(undo.completion) ? undo : null,
  };
}
