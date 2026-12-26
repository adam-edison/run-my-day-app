import { fromCallback } from 'xstate';

import { type Task, taskTitleSchema } from './task.domain';
import { type NewTaskDraft, newTaskDraftSchema, type NewTaskErrors } from './new-task.domain';
import type {
  CreateTaskInput,
  CreateTaskRequest,
  CreateTaskResult,
  TaskCreateApiInterface,
  TaskSaveEvent,
} from './task-create.domain';

export const noNewTaskErrors: NewTaskErrors = { titleError: null, dueError: null };

export function isTitleInvalid(title: string): boolean {
  return !taskTitleSchema.safeParse(title).success;
}

export function readTitleError(title: string): string {
  const parsed = taskTitleSchema.safeParse(title);
  return parsed.error?.issues[0]?.message ?? 'Enter a valid title.';
}

export function isNewTaskInvalid(draft: NewTaskDraft): boolean {
  return !newTaskDraftSchema.safeParse(draft).success;
}

export function readNewTaskErrors(draft: NewTaskDraft): NewTaskErrors {
  const issues = newTaskDraftSchema.safeParse(draft).error?.issues ?? [];
  const titleIssue = issues.find(issue => issue.path[0] === 'title');
  const dueIssue = issues.find(issue => issue.path[0] !== 'title');
  return { titleError: titleIssue?.message ?? null, dueError: dueIssue?.message ?? null };
}

export function toCreateTaskRequest(draft: NewTaskDraft, operationId?: string): CreateTaskRequest {
  return { ...newTaskDraftSchema.parse(draft), operationId };
}

export function toRetryRequest<Request extends { operationId?: string }>(
  unconfirmedRequest: Request | null,
  request: Request
): Request {
  const isSameTask =
    unconfirmedRequest !== null && toTaskText(unconfirmedRequest) === toTaskText(request);
  return isSameTask ? unconfirmedRequest : request;
}

export function createTaskSaveRequest(taskApi: TaskCreateApiInterface) {
  return fromCallback<TaskSaveEvent, CreateTaskInput>(({ input, sendBack }) => {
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

function toTaskText(request: { operationId?: string }): string {
  return JSON.stringify({ ...request, operationId: undefined });
}

async function attemptTaskSave(
  taskApi: TaskCreateApiInterface,
  request: CreateTaskInput,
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
