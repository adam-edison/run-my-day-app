import { z } from 'zod';

import { timeSpentSecondsSchema } from '../task/step-limits.domain';
import type { Label } from '../label/label.domain';
import { stepStatusSchema, type Task } from '../task/task.domain';
import { eventFieldsSchema } from './event-fields.domain';
import { routineArchivedEventSchema, routineRestoredEventSchema } from './routine-events.domain';
import {
  groupAddedEventSchema,
  groupDeletedEventSchema,
  groupEditedEventSchema,
} from './group-event-schemas.domain';
import {
  commentAddedEventSchema,
  commentDeletedEventSchema,
  commentEditedEventSchema,
} from './comment-event-schemas.domain';
import {
  labelAddedEventSchema,
  labelDeletedEventSchema,
  labelEditedEventSchema,
} from './label-events.domain';
import {
  routineRunEndedEventSchema,
  routineRunStartedEventSchema,
  stepExtendedEventSchema,
  stepPausedEventSchema,
  stepResumedEventSchema,
  stepRunEventSchema,
  stepRunStartedEventSchema,
  taskRunEndedEventSchema,
  taskRunStartedEventSchema,
} from './run-event.domain';
import {
  stepAddedEventSchema,
  stepDeletedEventSchema,
  stepEditedEventSchema,
  stepLoopEndedEventSchema,
} from './step-event-schemas.domain';
import {
  taskAddedEventSchema,
  taskDeletedEventSchema,
  taskEditedEventSchema,
  taskStatusChangedEventSchema,
} from './task-event-schemas.domain';

const stepStatusChangedEventSchema = eventFieldsSchema.extend({
  itemType: z.literal('step'),
  eventType: z.literal('statusChanged'),
  runId: z.uuid().optional(),
  changes: z.strictObject({
    status: z.strictObject({ old: stepStatusSchema, new: stepStatusSchema }),
    timeSpentSeconds: z
      .strictObject({ old: timeSpentSecondsSchema, new: timeSpentSecondsSchema })
      .optional(),
  }),
});

export const newActivityEventSchema = z.union([
  taskAddedEventSchema,
  taskDeletedEventSchema,
  taskEditedEventSchema,
  taskStatusChangedEventSchema,
  stepStatusChangedEventSchema,
  stepLoopEndedEventSchema,
  stepAddedEventSchema,
  stepDeletedEventSchema,
  stepEditedEventSchema,
  groupAddedEventSchema,
  groupDeletedEventSchema,
  groupEditedEventSchema,
  routineRunStartedEventSchema,
  routineRunEndedEventSchema,
  taskRunStartedEventSchema,
  taskRunEndedEventSchema,
  stepRunStartedEventSchema,
  stepPausedEventSchema,
  stepResumedEventSchema,
  stepExtendedEventSchema,
  stepRunEventSchema,
  routineArchivedEventSchema,
  routineRestoredEventSchema,
  commentAddedEventSchema,
  commentEditedEventSchema,
  commentDeletedEventSchema,
  labelAddedEventSchema,
  labelEditedEventSchema,
  labelDeletedEventSchema,
]);

export const taskEditedActivityEventSchema = taskEditedEventSchema.extend({ id: z.uuid() });

export const activityEventSchema = z.union([
  taskAddedEventSchema.extend({ id: z.uuid() }),
  taskDeletedEventSchema.extend({ id: z.uuid() }),
  taskEditedActivityEventSchema,
  taskStatusChangedEventSchema.extend({ id: z.uuid() }),
  stepStatusChangedEventSchema.extend({ id: z.uuid() }),
  stepLoopEndedEventSchema.extend({ id: z.uuid() }),
  stepAddedEventSchema.extend({ id: z.uuid() }),
  stepDeletedEventSchema.extend({ id: z.uuid() }),
  stepEditedEventSchema.extend({ id: z.uuid() }),
  groupAddedEventSchema.extend({ id: z.uuid() }),
  groupDeletedEventSchema.extend({ id: z.uuid() }),
  groupEditedEventSchema.extend({ id: z.uuid() }),
  routineRunStartedEventSchema.extend({ id: z.uuid() }),
  routineRunEndedEventSchema.extend({ id: z.uuid() }),
  taskRunStartedEventSchema.extend({ id: z.uuid() }),
  taskRunEndedEventSchema.extend({ id: z.uuid() }),
  stepRunStartedEventSchema.extend({ id: z.uuid() }),
  stepPausedEventSchema.extend({ id: z.uuid() }),
  stepResumedEventSchema.extend({ id: z.uuid() }),
  stepExtendedEventSchema.extend({ id: z.uuid() }),
  stepRunEventSchema.extend({ id: z.uuid() }),
  routineArchivedEventSchema.extend({ id: z.uuid() }),
  routineRestoredEventSchema.extend({ id: z.uuid() }),
  commentAddedEventSchema.extend({ id: z.uuid() }),
  commentEditedEventSchema.extend({ id: z.uuid() }),
  commentDeletedEventSchema.extend({ id: z.uuid() }),
  labelAddedEventSchema.extend({ id: z.uuid() }),
  labelEditedEventSchema.extend({ id: z.uuid() }),
  labelDeletedEventSchema.extend({ id: z.uuid() }),
]);

export const editEventWindowMilliseconds = 5 * 60 * 1000;

export const activityLogSchema = z.array(activityEventSchema);

export type NewActivityEvent = z.infer<typeof newActivityEventSchema>;

export type ActivityEvent = z.infer<typeof activityEventSchema>;

export type TaskEditedChanges = Extract<
  NewActivityEvent,
  { itemType: 'task'; eventType: 'edited' }
>['changes'];

export interface FieldChange<Value> {
  old: Value;
  new: Value;
}

export type TaskEditedEvent = z.infer<typeof taskEditedActivityEventSchema>;

export type EditEventAction =
  | { type: 'none' }
  | { type: 'add'; event: NewActivityEvent }
  | { type: 'keep'; id: string }
  | { type: 'replace'; event: ActivityEvent }
  | { type: 'delete'; id: string };

export interface UndoneCompletion {
  occurredAt: string;
  changedStepIds: string[];
  isTaskChange: boolean;
  isReopened: boolean;
}

export interface TaskSave {
  before: Task;
  after: Task;
  labels: Label[];
  occurredAt: string;
}

export interface OpenEditEventInput {
  latestEvents: ActivityEvent[];
  editEventId: string | null;
  now: string;
}
