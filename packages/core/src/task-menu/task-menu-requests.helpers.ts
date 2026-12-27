import { fromCallback } from 'xstate';

import type { TaskEditorRefusal } from '../task-editor/task-editor-api.domain';
import type {
  TaskMenuApiInterface,
  TaskMenuEntry,
  TaskMenuEvent,
  TaskMenuRequest,
} from './task-menu.domain';

export function createTaskMenuRequest<Input>(
  taskApi: TaskMenuApiInterface,
  attempt: (
    taskApi: TaskMenuApiInterface,
    input: Input,
    signal: AbortSignal
  ) => Promise<TaskMenuEvent>
) {
  return fromCallback<TaskMenuEvent, Input>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attempt(taskApi, input, controller.signal);
    void answer.catch(() => ({ type: 'failed' as const })).then(sendBack);

    return () => controller.abort();
  });
}

export async function sendMenuChange(
  taskApi: TaskMenuApiInterface,
  { task: before, changeId, change }: TaskMenuRequest,
  signal: AbortSignal
): Promise<TaskMenuEvent> {
  const { id } = before;

  if (change.type === 'nextDate') {
    const result = await taskApi.moveToNextDate({ id, changeId }, signal);
    return result.type === 'moved'
      ? { type: 'changed', before, task: result.task }
      : toRefusal(result);
  }

  const request = { id, ...change.fields, editEventId: null, changeId };
  const result = await taskApi.saveTask(request, signal);

  if (result.type === 'saved') {
    return { type: 'changed', before, task: result.savedTask.task };
  }

  return result.type === 'routinesTooLong'
    ? { type: 'refused', rejection: 'routineTooLong' }
    : toRefusal(result);
}

export async function sendMenuUndo(
  taskApi: TaskMenuApiInterface,
  { request: { task, changeId }, completion }: TaskMenuEntry,
  signal: AbortSignal
): Promise<TaskMenuEvent> {
  const undo = { id: task.id, completionId: changeId, completion };
  const result = await taskApi.undoCompletion(undo, signal);
  return result.type === 'restored' ? { type: 'undone' } : toRefusal(result);
}

export async function sendMenuRedo(
  taskApi: TaskMenuApiInterface,
  request: TaskMenuRequest,
  signal: AbortSignal
): Promise<TaskMenuEvent> {
  const result = await taskApi.getTask({ id: request.task.id }, signal);
  return result.type === 'loaded'
    ? sendMenuChange(taskApi, { ...request, task: result.task }, signal)
    : toRefusal(result);
}

function toRefusal({ rejection }: TaskEditorRefusal): TaskMenuEvent {
  return { type: 'refused', rejection };
}
