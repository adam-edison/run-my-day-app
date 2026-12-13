import { oc } from '@orpc/contract';
import { z } from 'zod';

import {
  createTaskRequestSchema,
  markStepDoneRequestSchema,
  restoreProgressRequestSchema,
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
      summary: "Save a task's title, status, steps, and due date",
    })
    .input(updateTaskRequestSchema)
    .output(savedTaskSchema),
  markStepDone: oc
    .route({
      method: 'POST',
      path: '/tasks/{id}/steps/{stepId}/done',
      summary: 'Mark a step done by hand with its time spent',
    })
    .input(markStepDoneRequestSchema)
    .output(taskSchema),
  restoreProgress: oc
    .route({
      method: 'PUT',
      path: '/tasks/{id}/progress',
      summary: "Restore a task's status and its steps' statuses and times spent",
    })
    .input(restoreProgressRequestSchema)
    .output(taskSchema),
  complete: oc
    .route({
      method: 'POST',
      path: '/tasks/{id}/complete',
      summary: 'Complete a task by hand, marking each open step done at its estimate',
    })
    .input(taskIdRequestSchema)
    .output(taskSchema),
  skipOccurrence: oc
    .route({
      method: 'POST',
      path: '/tasks/{id}/skip-occurrence',
      summary: 'Move a recurring task to its next due date without completing it',
    })
    .input(taskIdRequestSchema)
    .output(taskSchema),
  delete: oc
    .route({ method: 'DELETE', path: '/tasks/{id}', summary: 'Delete a task' })
    .input(taskIdRequestSchema)
    .output(z.strictObject({})),
};
