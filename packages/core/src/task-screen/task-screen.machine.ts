import type { CreateItemResult } from '../list-screen/list-screen.domain';
import { createListScreenMachine } from '../list-screen/list-screen.machine';
import {
  type CreateTaskRequest,
  createTaskRequestSchema,
  type Task,
  type TaskRejection,
} from '../task/task.domain';
import type { TaskApiInterface, TaskScreenEffects } from './task-screen.domain';

export function createTaskScreenMachine(taskApi: TaskApiInterface, effects: TaskScreenEffects) {
  return createListScreenMachine<Task, CreateTaskRequest, TaskRejection>({
    loadItems: signal => taskApi.listTasks(signal),
    createItem: (request, signal) => createTask(taskApi, request, signal),
    parseText: title => createTaskRequestSchema.safeParse({ title }),
    clearText: () => effects.clearTitle(),
  });
}

async function createTask(
  taskApi: TaskApiInterface,
  request: CreateTaskRequest,
  signal: AbortSignal
): Promise<CreateItemResult<Task, TaskRejection>> {
  const result = await taskApi.createTask(request, signal);
  return result.type === 'created' ? { type: 'created', item: result.task } : result;
}
