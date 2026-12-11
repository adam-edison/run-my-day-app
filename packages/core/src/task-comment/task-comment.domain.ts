import { z } from 'zod';

const canonicalCommentTextSchema = z
  .string()
  .min(1, 'Enter a comment.')
  .refine(text => !text.includes('\0'), 'Remove the unsupported character from the comment.');

const storedCommentTextSchema = canonicalCommentTextSchema.refine(
  text => text === text.trim(),
  'Remove surrounding whitespace.'
);

export const commentTextSchema = z.string().trim().pipe(canonicalCommentTextSchema);

export const taskCommentsRequestSchema = z.strictObject({ taskId: z.uuid() });

export const addTaskCommentRequestSchema = taskCommentsRequestSchema.extend({
  text: commentTextSchema,
});

export const taskCommentIdRequestSchema = taskCommentsRequestSchema.extend({ id: z.uuid() });

export const updateTaskCommentRequestSchema = taskCommentIdRequestSchema.extend({
  text: commentTextSchema,
});

export const taskCommentSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  text: storedCommentTextSchema,
});

export const taskCommentListSchema = z.array(taskCommentSchema);

export type TaskCommentsRequest = z.infer<typeof taskCommentsRequestSchema>;

export type AddTaskCommentRequest = z.infer<typeof addTaskCommentRequestSchema>;

export type TaskCommentIdRequest = z.infer<typeof taskCommentIdRequestSchema>;

export type UpdateTaskCommentRequest = z.infer<typeof updateTaskCommentRequestSchema>;

export type TaskComment = z.infer<typeof taskCommentSchema>;

export type TaskCommentRejection = 'invalidText' | 'notFound' | 'unauthorized' | 'forbidden';
