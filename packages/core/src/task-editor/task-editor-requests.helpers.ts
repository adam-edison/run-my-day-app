import { fromCallback } from 'xstate';

import type { DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type { CompleteTaskRequest, SetStepReadyRequest } from '../task/task-change.domain';
import type {
  MarkStepDoneRequest,
  RestoreProgressRequest,
  TaskIdRequest,
  UpdateTaskRequest,
} from '../task/task-request.domain';
import type { TaskEditorApis, TaskEditorEvent } from './task-editor.domain';
import type {
  CompletionUndoInput,
  LoadTaskResult,
  MarkStepDoneResult,
  RestoreProgressResult,
  SaveTaskResult,
  TaskEditorApiInterface,
} from './task-editor-api.domain';
import type { AttemptTaskEditorRequest } from './task-editor-actor.domain';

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

export function createTaskLoadRequest({ taskApi, dayAndTimeApi }: TaskEditorApis) {
  return fromCallback<TaskEditorEvent, TaskIdRequest>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attemptTaskLoad({ taskApi, dayAndTimeApi }, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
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

    if (result.type === 'rejected' && result.rejection === 'alreadyDone') {
      return await toStepFoundDoneEvent(taskApi, request, signal);
    }

    return toStepDoneEvent(result);
  } catch {
    return { type: 'markUnconfirmed' };
  }
}

export async function attemptStepReady(
  taskApi: TaskEditorApiInterface,
  request: SetStepReadyRequest,
  signal: AbortSignal
): Promise<TaskEditorEvent> {
  try {
    const result = await taskApi.setStepReady(request, signal);
    return result.type === 'setReady'
      ? { type: 'stepSetReady', task: result.task }
      : { type: 'readyRefused', rejection: result.rejection };
  } catch {
    return { type: 'readyUnconfirmed' };
  }
}

export async function attemptTaskComplete(
  taskApi: TaskEditorApiInterface,
  request: CompleteTaskRequest,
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

export async function attemptProgressRestore(
  taskApi: TaskEditorApiInterface,
  request: RestoreProgressRequest,
  signal: AbortSignal
): Promise<TaskEditorEvent> {
  try {
    const result = await taskApi.restoreProgress(request, signal);
    return toRestoreEvent(result);
  } catch {
    return { type: 'restoreUnconfirmed' };
  }
}

export async function attemptCompletionUndo(
  taskApi: TaskEditorApiInterface,
  request: CompletionUndoInput,
  signal: AbortSignal
): Promise<TaskEditorEvent> {
  try {
    const result = await taskApi.undoCompletion(request, signal);
    return toRestoreEvent(result);
  } catch {
    return { type: 'restoreUnconfirmed' };
  }
}

async function attemptTaskLoad(
  { taskApi, dayAndTimeApi }: TaskEditorApis,
  request: TaskIdRequest,
  signal: AbortSignal
): Promise<TaskEditorEvent> {
  try {
    const taskLoad = taskApi.getTask(request, signal);
    const history = dayAndTimeApi.listDayAndTimeHistory(signal);
    const [result, dayAndTimeHistory] = await Promise.all([taskLoad, history]);
    return toLoadEvent(result, dayAndTimeHistory);
  } catch {
    return { type: 'loadFailed' };
  }
}

function toRestoreEvent(result: RestoreProgressResult): TaskEditorEvent {
  return result.type === 'restored'
    ? { type: 'progressRestored', task: result.task }
    : { type: 'restoreRefused', rejection: result.rejection };
}

function toLoadEvent(
  result: LoadTaskResult,
  dayAndTimeHistory: DayAndTimeVersion[]
): TaskEditorEvent {
  if (result.type === 'loaded') {
    return { type: 'loaded', task: result.task, dayAndTimeHistory };
  }

  return { type: 'loadRefused', rejection: result.rejection };
}

function toSaveEvent(result: SaveTaskResult): TaskEditorEvent {
  if (result.type === 'saved') {
    return { type: 'saved', savedTask: result.savedTask };
  }

  if (result.type === 'routinesTooLong') {
    const tooLongRoutineNames = result.routineNames;
    return { type: 'saveRefused', rejection: 'routineTooLong', tooLongRoutineNames };
  }

  return { type: 'saveRefused', rejection: result.rejection, tooLongRoutineNames: [] };
}

async function toStepFoundDoneEvent(
  taskApi: TaskEditorApiInterface,
  { id }: MarkStepDoneRequest,
  signal: AbortSignal
): Promise<TaskEditorEvent> {
  const result = await taskApi.getTask({ id }, signal);
  return result.type === 'loaded'
    ? { type: 'stepFoundDone', task: result.task }
    : { type: 'markRefused', rejection: result.rejection };
}

function toStepDoneEvent(result: MarkStepDoneResult): TaskEditorEvent {
  if (result.type === 'markedDone') {
    return { type: 'stepMarkedDone', task: result.task };
  }

  return { type: 'markRefused', rejection: result.rejection };
}
