import { fromCallback } from 'xstate';

import type {
  MarkStepDoneRequest,
  RestoreProgressRequest,
  TaskIdRequest,
  UpdateTaskRequest,
} from '../task/task.domain';
import type { AttemptTaskEditorRequest, TaskEditorEvent } from './task-editor.domain';
import type {
  DeleteTaskResult,
  LoadTaskResult,
  MarkStepDoneResult,
  SaveTaskResult,
  TaskEditorApiInterface,
} from './task-editor-api.domain';

export function createTaskEditorRequest<Request extends TaskIdRequest>(
  taskApi: TaskEditorApiInterface,
  attempt: AttemptTaskEditorRequest<Request>
) {
  return fromCallback<TaskEditorEvent, Request>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attempt(taskApi, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

export async function attemptTaskLoad(
  taskApi: TaskEditorApiInterface,
  request: TaskIdRequest,
  signal: AbortSignal
): Promise<TaskEditorEvent> {
  try {
    const result = await taskApi.getTask(request, signal);
    return toLoadEvent(result);
  } catch {
    return { type: 'loadFailed' };
  }
}

export async function attemptTaskSave(
  taskApi: TaskEditorApiInterface,
  request: UpdateTaskRequest,
  signal: AbortSignal
): Promise<TaskEditorEvent> {
  try {
    const result = await taskApi.saveTask(request, signal);
    return toSaveEvent(result);
  } catch {
    return { type: 'saveUnconfirmed' };
  }
}

export async function attemptStepDone(
  taskApi: TaskEditorApiInterface,
  request: MarkStepDoneRequest,
  signal: AbortSignal
): Promise<TaskEditorEvent> {
  try {
    const result = await taskApi.markStepDone(request, signal);
    return toStepDoneEvent(result);
  } catch {
    return { type: 'markUnconfirmed' };
  }
}

export async function attemptTaskComplete(
  taskApi: TaskEditorApiInterface,
  request: TaskIdRequest,
  signal: AbortSignal
): Promise<TaskEditorEvent> {
  try {
    const result = await taskApi.completeTask(request, signal);
    return result.type === 'completed'
      ? { type: 'taskCompleted', task: result.task }
      : { type: 'completeRefused', rejection: result.rejection };
  } catch {
    return { type: 'completeUnconfirmed' };
  }
}

export async function attemptOccurrenceSkip(
  taskApi: TaskEditorApiInterface,
  request: TaskIdRequest,
  signal: AbortSignal
): Promise<TaskEditorEvent> {
  try {
    const result = await taskApi.skipOccurrence(request, signal);
    return result.type === 'skipped'
      ? { type: 'occurrenceSkipped', task: result.task }
      : { type: 'skipRefused', rejection: result.rejection };
  } catch {
    return { type: 'skipUnconfirmed' };
  }
}

export async function attemptProgressRestore(
  taskApi: TaskEditorApiInterface,
  request: RestoreProgressRequest,
  signal: AbortSignal
): Promise<TaskEditorEvent> {
  try {
    const result = await taskApi.restoreProgress(request, signal);
    return result.type === 'restored'
      ? { type: 'progressRestored', task: result.task }
      : { type: 'restoreRefused', rejection: result.rejection };
  } catch {
    return { type: 'restoreUnconfirmed' };
  }
}

export async function attemptTaskDelete(
  taskApi: TaskEditorApiInterface,
  request: TaskIdRequest,
  signal: AbortSignal
): Promise<TaskEditorEvent> {
  try {
    const result = await taskApi.deleteTask(request, signal);
    return toDeleteEvent(result);
  } catch {
    return { type: 'deleteUnconfirmed' };
  }
}

function toLoadEvent(result: LoadTaskResult): TaskEditorEvent {
  if (result.type === 'loaded') {
    return { type: 'loaded', task: result.task };
  }

  return { type: 'loadRefused', rejection: result.rejection };
}

function toSaveEvent(result: SaveTaskResult): TaskEditorEvent {
  if (result.type === 'saved') {
    return { type: 'saved', savedTask: result.savedTask };
  }

  return { type: 'saveRefused', rejection: result.rejection };
}

function toStepDoneEvent(result: MarkStepDoneResult): TaskEditorEvent {
  if (result.type === 'markedDone') {
    return { type: 'stepMarkedDone', task: result.task };
  }

  return { type: 'markRefused', rejection: result.rejection };
}

function toDeleteEvent(result: DeleteTaskResult): TaskEditorEvent {
  if (result.type === 'deleted') {
    return { type: 'deleted' };
  }

  return { type: 'deleteRefused', rejection: result.rejection };
}
