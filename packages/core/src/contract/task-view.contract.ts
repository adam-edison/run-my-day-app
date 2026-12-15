import { oc } from '@orpc/contract';
import { z } from 'zod';

import {
  createTaskViewRequestSchema,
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
      summary: "Save a task view's name, filter, and sort",
    })
    .input(updateTaskViewRequestSchema)
    .output(taskViewSchema),
};
