import { z } from 'zod';

export const taskTitleSchema = z
  .string()
  .trim()
  .min(1, 'Enter a title.')
  .refine(title => !title.includes('\0'), 'Remove the unsupported character from the title.');

export const createTaskRequestSchema = z.strictObject({ title: taskTitleSchema });

export const taskSchema = createTaskRequestSchema.extend({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
});

export const taskListSchema = z.array(taskSchema);

export type CreateTaskRequest = z.infer<typeof createTaskRequestSchema>;

export type Task = z.infer<typeof taskSchema>;
