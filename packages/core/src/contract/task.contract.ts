import { oc } from '@orpc/contract';
import { z } from 'zod';

import {
  createTaskRequestSchema,
  savedTaskSchema,
  taskIdRequestSchema,
  taskListSchema,
  taskSchema,
  updateTaskRequestSchema,
} from '../task/task.domain';

export const taskContract = {
  create: oc
    .route({ method: 'POST', path: '/tasks', summary: 'Add a task' })
    .input(createTaskRequestSchema)
    .output(taskSchema),
  list: oc
    .route({ method: 'GET', path: '/tasks', summary: 'List the signed-in user’s tasks' })
    .input(z.strictObject({}))
    .output(taskListSchema),
  get: oc
    .route({ method: 'GET', path: '/tasks/{id}', summary: 'Get a task' })
    .input(taskIdRequestSchema)
    .output(taskSchema),
  update: oc
    .route({
      method: 'PATCH',
      path: '/tasks/{id}',
      summary: "Save a task's title, steps, and due date",
    })
    .input(updateTaskRequestSchema)
    .output(savedTaskSchema),
  delete: oc
    .route({ method: 'DELETE', path: '/tasks/{id}', summary: 'Delete a task' })
    .input(taskIdRequestSchema)
    .output(z.strictObject({})),
};
