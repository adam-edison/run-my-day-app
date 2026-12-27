import { fromCallback } from 'xstate';

import type { CompletionUndoInput, TaskEditorRefusal } from '../task-editor/task-editor-api.domain';
import type { TaskMenuApiInterface, TaskMenuEvent, TaskMenuRequest } from './task-menu.domain';

export function createTaskMenuRequest<Request>(
  taskApi: TaskMenuApiInterface,
  attempt: (
    taskApi: TaskMenuApiInterface,
    request: Request,
    signal: AbortSignal
  ) => Promise<TaskMenuEvent>
) {
  return fromCallback<TaskMenuEvent, Request>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attempt(taskApi, input, controller.signal);
    void answer.catch(() => ({ type: 'failed' as const })).then(sendBack);

    return () => controller.abort();
  });
}

export async function sendMenuChange(
  taskApi: TaskMenuApiInterface,
  { task: { id }, changeId, change }: TaskMenuRequest,
  signal: AbortSignal
): Promise<TaskMenuEvent> {
  if (change.type === 'nextDate') {
    const result = await taskApi.moveToNextDate({ id, changeId }, signal);
    return result.type === 'moved' ? { type: 'changed', task: result.task } : toRefusal(result);
  }

  const request = { id, ...change.fields, editEventId: null, changeId };
  const result = await taskApi.saveTask(request, signal);

  if (result.type === 'saved') {
    return { type: 'changed', task: result.savedTask.task };
  }

  return result.type === 'routinesTooLong'
    ? { type: 'refused', rejection: 'routineTooLong' }
    : toRefusal(result);
}

export async function sendMenuUndo(
  taskApi: TaskMenuApiInterface,
  request: CompletionUndoInput,
  signal: AbortSignal
): Promise<TaskMenuEvent> {
  const result = await taskApi.undoCompletion(request, signal);
  return result.type === 'restored' ? { type: 'undone' } : toRefusal(result);
}

function toRefusal({ rejection }: TaskEditorRefusal): TaskMenuEvent {
  return { type: 'refused', rejection };
}
