import { fromCallback } from 'xstate';

import { type Task, taskTitleSchema } from './task.domain';
import {
  type CreateTaskRequest,
  type CreateTaskResult,
  type TaskCreateApiInterface,
  type TaskSaveEvent,
} from './task-create.domain';

export function isTitleInvalid(title: string): boolean {
  return !taskTitleSchema.safeParse(title).success;
}

export function readTitleError(title: string): string {
  const parsed = taskTitleSchema.safeParse(title);
  return parsed.error?.issues[0]?.message ?? 'Enter a valid title.';
}

export function toCreateTaskRequest(title: string, operationId?: string): CreateTaskRequest {
  return { title: taskTitleSchema.parse(title), operationId };
}

export function toRetryRequest(
  unconfirmedRequest: CreateTaskRequest | null,
  title: string,
  operationId: string
): CreateTaskRequest {
  const request = toCreateTaskRequest(title, operationId);
  return unconfirmedRequest?.title === request.title ? unconfirmedRequest : request;
}

export function createTaskSaveRequest(taskApi: TaskCreateApiInterface) {
  return fromCallback<TaskSaveEvent, CreateTaskRequest>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attemptTaskSave(taskApi, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

export function mergeTask(tasks: Task[], savedTask: Task): Task[] {
  const alreadySaved = tasks.some(task => task.id === savedTask.id);

  if (alreadySaved) {
    return tasks.map(task => (task.id === savedTask.id ? savedTask : task));
  }

  return [...tasks, savedTask];
}

async function attemptTaskSave(
  taskApi: TaskCreateApiInterface,
  request: CreateTaskRequest,
  signal: AbortSignal
): Promise<TaskSaveEvent> {
  try {
    const result = await taskApi.createTask(request, signal);
    return toSaveEvent(result);
  } catch {
    return { type: 'saveUnconfirmed' };
  }
}

function toSaveEvent(result: CreateTaskResult): TaskSaveEvent {
  if (result.type === 'created') {
    return { type: 'saved', task: result.task };
  }

  return { type: 'saveRefused', rejection: result.rejection };
}
