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

const loopCountSchema = z.int32().min(1);

export const defaultEntryLoopCount = 1;

export const routineNameSchema = z.string().trim().pipe(canonicalNameSchema);

export const createRoutineRequestSchema = z.strictObject({ name: routineNameSchema });

export const routineIdRequestSchema = z.strictObject({ id: z.uuid() });

const entryRequestIdSchema = z.uuid().optional();

export const routineEntryRequestSchema = z.union([
  z.strictObject({ id: entryRequestIdSchema, loopCount: loopCountSchema, taskId: z.uuid() }),
  z.strictObject({ id: entryRequestIdSchema, loopCount: loopCountSchema, routineId: z.uuid() }),
]);

export const routineChangesSchema = z.strictObject({
  name: routineNameSchema,
  entries: z.array(routineEntryRequestSchema),
});

export const updateRoutineRequestSchema = routineIdRequestSchema.extend(routineChangesSchema.shape);

const taskEntrySchema = z.strictObject({
  id: z.uuid(),
  loopCount: loopCountSchema,
  task: taskSchema,
});

const innerRoutineEntrySchema = z.strictObject({
  id: z.uuid(),
  loopCount: loopCountSchema,
  get routine() {
    return routineSchema;
  },
});

export const routineEntrySchema = z.union([taskEntrySchema, innerRoutineEntrySchema]);

export const routineSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  name: storedNameSchema,
  get entries(): z.ZodArray<typeof routineEntrySchema> {
    return z.array(routineEntrySchema);
  },
});

export const routineListSchema = z.array(routineSchema);

export type RoutineRejection = 'invalidName' | 'unauthorized' | 'forbidden';

export type CreateRoutineRequest = z.infer<typeof createRoutineRequestSchema>;

export type RoutineIdRequest = z.infer<typeof routineIdRequestSchema>;

export type RoutineEntryRequest = z.infer<typeof routineEntryRequestSchema>;

export type UpdateRoutineRequest = z.infer<typeof updateRoutineRequestSchema>;

export type RoutineEntry = z.infer<typeof routineEntrySchema>;

export type Routine = z.infer<typeof routineSchema>;

export type EstimatedEntry = { loopCount: number } & (
  { task: { steps: Pick<Step, 'estimateSeconds'>[] } } | { routine: { entries: EstimatedEntry[] } }
);

export type NestedEntry = { task: object } | { routine: NestedRoutine };

export interface NestedRoutine {
  id: string;
  name: string;
  entries: NestedEntry[];
}
