import { z } from 'zod';

const canonicalTitleSchema = z
  .string()
  .min(1, 'Enter a title.')
  .refine(title => !title.includes('\0'), 'Remove the unsupported character from the title.');

const storedTitleSchema = canonicalTitleSchema.refine(
  title => title === title.trim(),
  'Remove surrounding whitespace.'
);

const estimateSecondsSchema = z.int().positive();

export const defaultStepEstimateSeconds = 300;

export const taskTitleSchema = z.string().trim().pipe(canonicalTitleSchema);

export const createTaskRequestSchema = z.strictObject({ title: taskTitleSchema });

export const taskIdRequestSchema = z.strictObject({ id: z.uuid() });

export const stepRequestSchema = z.strictObject({
  id: z.uuid().optional(),
  title: taskTitleSchema,
  estimateSeconds: estimateSecondsSchema,
});

export const taskChangesSchema = z.strictObject({
  title: taskTitleSchema,
  steps: z.array(stepRequestSchema).min(1),
});

export const updateTaskRequestSchema = taskIdRequestSchema.extend(taskChangesSchema.shape);

export const stepSchema = z.strictObject({
  id: z.uuid(),
  title: storedTitleSchema,
  estimateSeconds: estimateSecondsSchema,
});

export const taskSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  title: storedTitleSchema,
  steps: z.array(stepSchema).min(1),
});

export const taskListSchema = z.array(taskSchema);

export type TaskRejection = 'invalidTitle' | 'unauthorized' | 'forbidden';

export type CreateTaskRequest = z.infer<typeof createTaskRequestSchema>;

export type TaskIdRequest = z.infer<typeof taskIdRequestSchema>;

export type StepRequest = z.infer<typeof stepRequestSchema>;

export type UpdateTaskRequest = z.infer<typeof updateTaskRequestSchema>;

export type Step = z.infer<typeof stepSchema>;

export type Task = z.infer<typeof taskSchema>;
