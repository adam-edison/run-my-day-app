import { fromCallback } from 'xstate';

import {
  type CreateTaskInput,
  type CreateTaskRequest,
  type NewTaskDraft,
  newTaskDraftSchema,
  type NewTaskErrors,
  type OpenSavedTaskInput,
  type SavedTaskEvent,
} from './new-task.domain';
import {
  type CreateTaskResult,
  type TaskCreateApiInterface,
  type TaskSaveEvent,
  taskTitleSchema,
} from './task.domain';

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

export function toCreateTaskRequest(draft: NewTaskDraft): CreateTaskRequest {
  return newTaskDraftSchema.parse(draft);
}

export function openSavedTask(openTask: (id: string) => void) {
  return ({ context, event }: OpenSavedTaskInput): void => {
    if (context.opensTask && isSavedEvent(event)) {
      openTask(event.task.id);
    }
  };
}

export function createTaskSaveRequest(taskApi: TaskCreateApiInterface) {
  return fromCallback<TaskSaveEvent, CreateTaskInput>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attemptTaskSave(taskApi, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

function isSavedEvent(event: { type: string }): event is SavedTaskEvent {
  return event.type === 'saved';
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
