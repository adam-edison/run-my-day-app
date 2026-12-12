import { fromCallback } from 'xstate';

import { type CreateTaskRequest, taskTitleSchema } from '../task/task.domain';
import type { CreateTaskResult, TaskApiInterface, TaskSaveEvent } from './task-screen.domain';

export function isTitleInvalid(title: string): boolean {
  return !taskTitleSchema.safeParse(title).success;
}

export function readTitleError(title: string): string {
  const parsed = taskTitleSchema.safeParse(title);
  return parsed.error?.issues[0]?.message ?? 'Enter a valid title.';
}

export function toCreateTaskRequest(title: string): CreateTaskRequest {
  return { title: taskTitleSchema.parse(title) };
}

export function createTaskSaveRequest(taskApi: TaskApiInterface) {
  return fromCallback<TaskSaveEvent, CreateTaskRequest>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attemptTaskSave(taskApi, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptTaskSave(
  taskApi: TaskApiInterface,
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
