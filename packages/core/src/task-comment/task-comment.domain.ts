import { z } from 'zod';

import { createRequiredTextSchemas } from '../task/task.domain';

const textSchemas = createRequiredTextSchemas('comment');

export const commentTextSchema = textSchemas.request;

export const taskCommentsRequestSchema = z.strictObject({ taskId: z.uuid() });

export const addTaskCommentRequestSchema = taskCommentsRequestSchema.extend({
  text: commentTextSchema,
});

export const taskCommentIdRequestSchema = taskCommentsRequestSchema.extend({ id: z.uuid() });

export const editTaskCommentRequestSchema = taskCommentIdRequestSchema.extend({
  text: commentTextSchema,
});

export const taskCommentSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  text: textSchemas.stored,
});

export const taskCommentListSchema = z.array(taskCommentSchema);

export type TaskCommentsRequest = z.infer<typeof taskCommentsRequestSchema>;

export type AddTaskCommentRequest = z.infer<typeof addTaskCommentRequestSchema>;

export type TaskCommentIdRequest = z.infer<typeof taskCommentIdRequestSchema>;

export type EditTaskCommentRequest = z.infer<typeof editTaskCommentRequestSchema>;

export type TaskComment = z.infer<typeof taskCommentSchema>;
