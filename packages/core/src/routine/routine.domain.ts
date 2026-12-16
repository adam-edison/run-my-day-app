import { z } from 'zod';

import type { EstimatedStep } from '../task/task-edit.domain';
import { createRequiredTextSchemas, taskSchema } from '../task/task.domain';

const nameSchemas = createRequiredTextSchemas('name');

export const maxRoutineEstimateSeconds = 24 * 60 * 60;

export const routineNameSchema = nameSchemas.request;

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
  name: nameSchemas.stored,
  entries: z.array(routineEntrySchema),
});

export const routineListSchema = z.array(routineSchema);

export type CreateRoutineRequest = z.infer<typeof createRoutineRequestSchema>;

export type RoutineIdRequest = z.infer<typeof routineIdRequestSchema>;

export type RoutineEntryRequest = z.infer<typeof routineEntryRequestSchema>;

export type UpdateRoutineRequest = z.infer<typeof updateRoutineRequestSchema>;

export type Routine = z.infer<typeof routineSchema>;

export interface EstimatedEntry {
  task: { steps: EstimatedStep[] };
}

export type RoutineRejection = 'invalidName' | 'unauthorized' | 'forbidden';

export type CreateRoutineResult =
  { type: 'created'; routine: Routine } | { type: 'rejected'; rejection: RoutineRejection };

export interface RoutineCreateApiInterface {
  createRoutine(request: CreateRoutineRequest, signal: AbortSignal): Promise<CreateRoutineResult>;
}

export type RoutineSaveEvent =
  | { type: 'saved'; routine: Routine }
  | { type: 'saveRefused'; rejection: RoutineRejection }
  | { type: 'saveUnconfirmed' };
