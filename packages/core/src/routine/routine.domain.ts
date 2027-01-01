import { z } from 'zod';

import type { DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type { EstimatedStep, EstimatedStepGroup } from '../task/task-edit.domain';
import { announcementMusicFields } from '../run-music/announcement-music.domain';
import { routineMusicSchema } from '../run-music/music-setting.domain';
import { createRequiredTextSchemas } from '../task/required-text.domain';
import { type Task, taskSchema } from '../task/task.domain';
import { changeIdShape } from '../change/change-id.domain';
import { itemIdsSchema, itemOrderSchema } from '../change/item-changes.domain';
import { type TaskView, taskViewSchema } from '../task-view/task-view.domain';

const nameSchemas = createRequiredTextSchemas('name');

export const maxRoutineDepth = 2;

export const routineDepthLimitMessage = 'An included routine cannot include another routine';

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
  z.strictObject({ taskViewId: z.uuid() }),
]);

const addedEntrySchema = z.union([
  z.strictObject({ id: z.uuid(), taskId: z.uuid() }),
  z.strictObject({ id: z.uuid(), routineId: z.uuid() }),
  z.strictObject({ id: z.uuid(), taskViewId: z.uuid() }),
]);

export const entryChangesSchema = z.strictObject({
  added: z.array(addedEntrySchema),
  deletedIds: itemIdsSchema,
  order: itemOrderSchema.optional(),
});

export const updateRoutineRequestSchema = routineIdRequestSchema.extend({
  name: routineNameSchema.optional(),
  announcesStart: z.boolean().optional(),
  announcesEnd: z.boolean().optional(),
  music: routineMusicSchema.optional(),
  ...announcementMusicFields,
  entries: z.array(routineEntryRequestSchema).optional(),
  entryChanges: entryChangesSchema.optional(),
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

const viewEntrySchema = z.strictObject({ id: z.uuid(), view: taskViewSchema });

export const routineEntrySchema = z.union([
  taskEntrySchema,
  innerRoutineEntrySchema,
  viewEntrySchema,
]);

export const routineSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  name: nameSchemas.stored,
  announcesStart: z.boolean().optional(),
  announcesEnd: z.boolean().optional(),
  music: routineMusicSchema.optional(),
  ...announcementMusicFields,
  isArchived: z.boolean(),
  lastRunAt: z.iso.datetime().nullable(),
  get entries(): z.ZodArray<typeof routineEntrySchema> {
    return z.array(routineEntrySchema);
  },
});

export const routineListSchema = z.array(routineSchema);

export type CreateRoutineRequest = z.infer<typeof createRoutineRequestSchema>;

export type RoutineIdRequest = z.infer<typeof routineIdRequestSchema>;

export type RoutineChangeRequest = z.infer<typeof routineChangeRequestSchema>;

export type RoutineEntryRequest = z.infer<typeof routineEntryRequestSchema>;

export type EntryChanges = z.infer<typeof entryChangesSchema>;

export type UpdateRoutineRequest = z.infer<typeof updateRoutineRequestSchema>;

export type SentRoutine = Routine<TaskView>;

export interface RoutineView extends TaskView {
  tasks: Task[];
  playedTasks?: Task[];
}

export type RoutineEntry<View extends TaskView = RoutineView> =
  { id: string; task: Task } | { id: string; routine: Routine<View> } | { id: string; view: View };

export type RoutineSettings = Pick<
  z.infer<typeof routineSchema>,
  | 'announcesStart'
  | 'announcesEnd'
  | 'music'
  | 'announcementMusic'
  | 'loweredMusicPercent'
  | 'rewindsMusic'
>;

export interface Routine<View extends TaskView = RoutineView> extends RoutineSettings {
  id: string;
  createdAt: string;
  name: string;
  isArchived: boolean;
  lastRunAt: string | null;
  entries: RoutineEntry<View>[];
}

export type EstimatedEntry =
  | { task: { steps: EstimatedStep[]; groups: EstimatedStepGroup[] } }
  | { routine: EstimatedRoutine }
  | { view: EstimatedView };

export interface NestedRoutine {
  id: string;
  entries: ({ routine: NestedRoutine } | { task: unknown } | { view: unknown })[];
}

export type EstimatedView = Pick<RoutineView, 'tasks' | 'playedTasks' | 'limit'>;

export interface RoutineCounts {
  taskCount: number;
  stepCount: number;
}

export interface RoutineSaveProblem {
  rejection: 'containsItself' | 'tooDeep';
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

export type SavedRoutineEntry = RoutineEntryRequest & { id: string };

export type RoutineEntryUpdate = RoutineEntryRequest & { id?: string };

export interface RoutineUpdate extends RoutineSettings {
  id: string;
  name: string;
  entries: RoutineEntryUpdate[];
}

export interface SavedRoutine extends Omit<Routine, 'entries'> {
  entries: SavedRoutineEntry[];
}

export interface RoutineRunStart {
  routineId: string;
  startedAt: string;
}

export interface LastRunMoment {
  dayAndTimeHistory: DayAndTimeVersion[];
  deviceTimeZone: string;
  now: string;
}

export interface SavedEntries<View extends TaskView = RoutineView> {
  tasksById: Map<string, Task>;
  routinesById: Map<string, SavedRoutine>;
  viewsById: Map<string, View>;
}

export interface SavedEntryLists<View extends TaskView> {
  tasks: Task[];
  routines: SavedRoutine[];
  views: View[];
}

export type RoutineUpdateRefusal =
  { rejection: 'notFound' | 'routineLocked' | 'entryMissing'; message: null } | RoutineSaveProblem;

export type RoutineUpdateResult =
  { type: 'update'; update: RoutineUpdate } | { type: 'refused'; refusal: RoutineUpdateRefusal };
