import { z } from 'zod';

import { createRequiredTextSchemas } from '../task/required-text.domain';

const textSchemas = createRequiredTextSchemas('comment');

export const commentTextSchema = textSchemas.request;

export const taskCommentsRequestSchema = z.strictObject({ taskId: z.uuid() });

const commentChangeRequestSchema = taskCommentsRequestSchema.extend({
  editEventId: z.uuid().nullable().default(null),
});

export const addTaskCommentRequestSchema = commentChangeRequestSchema.extend({
  text: commentTextSchema,
  operationId: z.uuid(),
});

export const taskCommentIdRequestSchema = commentChangeRequestSchema.extend({ id: z.uuid() });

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
