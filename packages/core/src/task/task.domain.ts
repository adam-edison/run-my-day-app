import { z } from 'zod';

const canonicalTitleSchema = z
  .string()
  .min(1, 'Enter a title.')
  .refine(title => !title.includes('\0'), 'Remove the unsupported character from the title.');

export const taskTitleSchema = z.string().trim().pipe(canonicalTitleSchema);

export const createTaskRequestSchema = z.strictObject({ title: taskTitleSchema });

export const taskIdRequestSchema = z.strictObject({ id: z.uuid() });

export const updateTaskRequestSchema = taskIdRequestSchema.extend({ title: taskTitleSchema });

export const taskSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  title: canonicalTitleSchema.refine(
    title => title === title.trim(),
    'Remove surrounding whitespace.'
  ),
});

export const taskListSchema = z.array(taskSchema);

export type TaskRejection = 'invalidTitle' | 'unauthorized' | 'forbidden';

export type CreateTaskRequest = z.infer<typeof createTaskRequestSchema>;

export type TaskIdRequest = z.infer<typeof taskIdRequestSchema>;

export type UpdateTaskRequest = z.infer<typeof updateTaskRequestSchema>;

export type Task = z.infer<typeof taskSchema>;
