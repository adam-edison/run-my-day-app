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

const loopCountSchema = z.int32().min(1);

const timeSpentSecondsSchema = z.int().positive().nullable();

export const taskStatusSchema = z.enum([
  'inbox',
  'backlog',
  'ready',
  'started',
  'done',
  'canceled',
]);

export const taskPrioritySchema = z.enum(['none', 'low', 'medium', 'high', 'urgent']);

export const stepStatusSchema = z.enum([
  'ready',
  'current',
  'background',
  'interrupted',
  'done',
  'skipped',
]);

export const defaultStepEstimateSeconds = 300;

export const defaultStepLoopCount = 1;

export const taskTitleSchema = z.string().trim().pipe(canonicalTitleSchema);

export const createTaskRequestSchema = z.strictObject({ title: taskTitleSchema });

export const taskIdRequestSchema = z.strictObject({ id: z.uuid() });

export const stepRequestSchema = z.strictObject({
  id: z.uuid().optional(),
  title: taskTitleSchema,
  estimateSeconds: estimateSecondsSchema,
  loopCount: loopCountSchema.optional(),
});

export const taskChangesSchema = z.strictObject({
  title: taskTitleSchema,
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  steps: z.array(stepRequestSchema).min(1),
});

export const updateTaskRequestSchema = taskIdRequestSchema.extend(taskChangesSchema.shape);

export const markStepDoneRequestSchema = taskIdRequestSchema.extend({
  stepId: z.uuid(),
  timeSpentSeconds: timeSpentSecondsSchema,
});

export const stepSchema = z.strictObject({
  id: z.uuid(),
  title: storedTitleSchema,
  estimateSeconds: estimateSecondsSchema,
  loopCount: loopCountSchema,
  status: stepStatusSchema,
  timeSpentSeconds: timeSpentSecondsSchema,
});

export const taskSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  title: storedTitleSchema,
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  steps: z.array(stepSchema).min(1),
});

export const taskListSchema = z.array(taskSchema);

export type TaskRejection = 'invalidTitle' | 'unauthorized' | 'forbidden';

export type CreateTaskRequest = z.infer<typeof createTaskRequestSchema>;

export type TaskIdRequest = z.infer<typeof taskIdRequestSchema>;

export type TaskStatus = z.infer<typeof taskStatusSchema>;

export type TaskPriority = z.infer<typeof taskPrioritySchema>;

export type ChosenTaskStatus = Exclude<TaskStatus, 'done'>;

export type StepStatus = z.infer<typeof stepStatusSchema>;

export type TaskOutcome = 'complete' | 'skipped' | 'open';

export type StepRequest = z.infer<typeof stepRequestSchema>;

export type MarkStepDoneRequest = z.infer<typeof markStepDoneRequestSchema>;

export type UpdateTaskRequest = z.infer<typeof updateTaskRequestSchema>;

export type Step = z.infer<typeof stepSchema>;

export type StepUpdate = Omit<StepRequest, 'loopCount'> &
  Pick<Step, 'loopCount' | 'status' | 'timeSpentSeconds'>;

export type Task = z.infer<typeof taskSchema>;
