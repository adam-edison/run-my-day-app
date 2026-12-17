import { z } from 'zod';

import type { EstimatedStep } from '../task/task-edit.domain';
import { createRequiredTextSchemas, type Task, taskSchema } from '../task/task.domain';
import { changeIdShape } from '../change/change-id.domain';

const nameSchemas = createRequiredTextSchemas('name');

export const maxRoutineEstimateSeconds = 24 * 60 * 60;

export const maxRoutineDepth = 3;

export const routineTooLongMessage = 'A routine can be at most 24 hours.';

export const routineDepthLimitMessage = `Routines can nest at most ${maxRoutineDepth} deep`;

export const routineContainsItselfMessage = 'A routine cannot contain itself';

export const routineNameSchema = nameSchemas.request;

export const createRoutineRequestSchema = z.strictObject({
  name: routineNameSchema,
  operationId: z.uuid().optional(),
});

export const routineIdRequestSchema = z.strictObject({ id: z.uuid() });

export const routineEntryRequestSchema = z.union([
  z.strictObject({ taskId: z.uuid() }),
  z.strictObject({ routineId: z.uuid() }),
]);

export const updateRoutineRequestSchema = routineIdRequestSchema.extend({
  name: routineNameSchema,
  entries: z.array(routineEntryRequestSchema),
  ...changeIdShape,
});

export const routineChangeRequestSchema = routineIdRequestSchema.extend(changeIdShape);

const taskEntrySchema = z.strictObject({ id: z.uuid(), task: taskSchema });

const innerRoutineEntrySchema = z.strictObject({
  id: z.uuid(),
  get routine() {
    return routineSchema;
  },
});

export const routineEntrySchema = z.union([taskEntrySchema, innerRoutineEntrySchema]);

export const routineSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  name: nameSchemas.stored,
  get entries(): z.ZodArray<typeof routineEntrySchema> {
    return z.array(routineEntrySchema);
  },
});

export const routineListSchema = z.array(routineSchema);

export type CreateRoutineRequest = z.infer<typeof createRoutineRequestSchema>;

export type RoutineIdRequest = z.infer<typeof routineIdRequestSchema>;

export type RoutineChangeRequest = z.infer<typeof routineChangeRequestSchema>;

export type RoutineEntryRequest = z.infer<typeof routineEntryRequestSchema>;

export type UpdateRoutineRequest = z.infer<typeof updateRoutineRequestSchema>;

export type Routine = z.infer<typeof routineSchema>;

export type EstimatedEntry = { task: { steps: EstimatedStep[] } } | { routine: EstimatedRoutine };

export interface RoutineCounts {
  taskCount: number;
  stepCount: number;
}

export interface RoutineSaveProblem {
  rejection: 'containsItself' | 'tooDeep' | 'tooLong';
  message: string;
}

export interface EstimatedRoutine {
  id: string;
  name: string;
  entries: EstimatedEntry[];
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

export type SavedRoutineEntry = RoutineEntryRequest & { id: string };

export interface SavedRoutine extends Omit<Routine, 'entries'> {
  entries: SavedRoutineEntry[];
}

export interface SavedEntries {
  tasksById: Map<string, Task>;
  routinesById: Map<string, SavedRoutine>;
}

export type RoutineUpdateRefusal =
  { rejection: 'notFound' | 'entryMissing'; message: null } | RoutineSaveProblem;
