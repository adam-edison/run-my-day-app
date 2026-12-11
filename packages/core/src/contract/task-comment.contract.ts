import { oc } from '@orpc/contract';
import { z } from 'zod';

import {
  addTaskCommentRequestSchema,
  taskCommentIdRequestSchema,
  taskCommentListSchema,
  taskCommentSchema,
  taskCommentsRequestSchema,
  updateTaskCommentRequestSchema,
} from '../task-comment/task-comment.domain';

export const taskCommentContract = {
  list: oc
    .route({
      method: 'GET',
      path: '/tasks/{taskId}/comments',
      summary: 'List a task’s comments, newest first',
    })
    .input(taskCommentsRequestSchema)
    .output(taskCommentListSchema),
  add: oc
    .route({ method: 'POST', path: '/tasks/{taskId}/comments', summary: 'Add a comment to a task' })
    .input(addTaskCommentRequestSchema)
    .output(taskCommentSchema),
  edit: oc
    .route({
      method: 'PATCH',
      path: '/tasks/{taskId}/comments/{id}',
      summary: "Edit a comment's text",
    })
    .input(updateTaskCommentRequestSchema)
    .output(taskCommentSchema),
  delete: oc
    .route({
      method: 'DELETE',
      path: '/tasks/{taskId}/comments/{id}',
      summary: 'Delete a comment',
    })
    .input(taskCommentIdRequestSchema)
    .output(z.strictObject({})),
};
