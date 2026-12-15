import { z } from 'zod';

import { type Step, taskSchema } from '../task/task.domain';

const canonicalNameSchema = z
  .string()
  .min(1, 'Enter a name.')
  .refine(name => !name.includes('\0'), 'Remove the unsupported character from the name.');

const storedNameSchema = canonicalNameSchema.refine(
  name => name === name.trim(),
  'Remove surrounding whitespace.'
);

export const maxRoutineEstimateSeconds = 24 * 60 * 60;

export const routineNameSchema = z.string().trim().pipe(canonicalNameSchema);

export const createRoutineRequestSchema = z.strictObject({ name: routineNameSchema });

export const routineIdRequestSchema = z.strictObject({ id: z.uuid() });

export const routineEntryRequestSchema = z.strictObject({ taskId: z.uuid() });

export const updateRoutineRequestSchema = routineIdRequestSchema.extend({
  name: routineNameSchema,
  entries: z.array(routineEntryRequestSchema),
});

export const routineEntrySchema = z.strictObject({ id: z.uuid(), task: taskSchema });

export const routineSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  name: storedNameSchema,
  entries: z.array(routineEntrySchema),
});

export const routineListSchema = z.array(routineSchema);

export type CreateRoutineRequest = z.infer<typeof createRoutineRequestSchema>;

export type RoutineIdRequest = z.infer<typeof routineIdRequestSchema>;

export type RoutineEntryRequest = z.infer<typeof routineEntryRequestSchema>;

export type UpdateRoutineRequest = z.infer<typeof updateRoutineRequestSchema>;

export type RoutineEntry = z.infer<typeof routineEntrySchema>;

export type Routine = z.infer<typeof routineSchema>;

export interface EstimatedEntry {
  task: { steps: Pick<Step, 'estimateSeconds'>[] };
}
