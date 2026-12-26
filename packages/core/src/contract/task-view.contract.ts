import { oc } from '@orpc/contract';
import { z } from 'zod';

import {
  createTaskViewRequestSchema,
  deleteTaskViewRequestSchema,
  manualOrderRequestSchema,
  renameTaskViewRequestSchema,
  taskViewIdRequestSchema,
  taskViewListSchema,
  taskViewSchema,
  updateTaskViewRequestSchema,
} from '../task-view/task-view.domain';

export const taskViewContract = {
  create: oc
    .route({ method: 'POST', path: '/task-views', summary: 'Add a task view' })
    .input(createTaskViewRequestSchema)
    .output(taskViewSchema),
  list: oc
    .route({ method: 'GET', path: '/task-views', summary: 'List the signed-in user’s task views' })
    .input(z.strictObject({}))
    .output(taskViewListSchema),
  get: oc
    .route({ method: 'GET', path: '/task-views/{id}', summary: 'Get a task view' })
    .input(taskViewIdRequestSchema)
    .output(taskViewSchema),
  update: oc
    .route({
      method: 'PATCH',
      path: '/task-views/{id}',
      summary: "Save a task view's filter and sort",
    })
    .input(updateTaskViewRequestSchema)
    .output(taskViewSchema),
  rename: oc
    .route({ method: 'PATCH', path: '/task-views/{id}/name', summary: 'Rename a task view' })
    .input(renameTaskViewRequestSchema)
    .output(taskViewSchema),
  delete: oc
    .route({ method: 'DELETE', path: '/task-views/{id}', summary: 'Delete a task view' })
    .input(deleteTaskViewRequestSchema)
    .output(z.strictObject({})),
  saveManualOrder: oc
    .route({
      method: 'PUT',
      path: '/task-views/{id}/manual-order',
      summary: "Save a task view's manual order",
    })
    .input(manualOrderRequestSchema)
    .output(taskViewSchema),
  addToManualOrder: oc
    .route({
      method: 'POST',
      path: '/task-views/{id}/manual-order',
      summary: "Add tasks without a place at the end of a task view's manual order",
    })
    .input(manualOrderRequestSchema)
    .output(taskViewSchema),
};
