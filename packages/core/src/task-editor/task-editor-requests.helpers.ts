import { fromCallback } from 'xstate';

import type { DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type {
  MarkStepDoneRequest,
  RestoreProgressRequest,
  TaskIdRequest,
  UpdateTaskRequest,
} from '../task/task.domain';
import type {
  DeleteTaskResult,
  LoadTaskResult,
  MarkStepDoneResult,
  SaveTaskResult,
  TaskEditorApiInterface,
  TaskEditorApis,
  TaskEditorEvent,
} from './task-editor.domain';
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

function toDeleteEvent(result: DeleteTaskResult): TaskEditorEvent {
  if (result.type === 'deleted') {
    return { type: 'deleted' };
  }

  return { type: 'deleteRefused', rejection: result.rejection };
}
