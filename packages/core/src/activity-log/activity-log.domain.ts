import { z } from 'zod';

import { repeatSchema } from '../task/repeat.domain';
import { stepLoopCountSchema, timeSpentSecondsSchema } from '../task/step-limits.domain';
import {
  dueSchema,
  stepStatusSchema,
  taskNotesSchema,
  taskStatusSchema,
} from '../task/task.domain';
import { taskPrioritySchema } from '../task/task-priority.domain';

const taskTitleValueSchema = z.string().min(1);

const taskStepValueSchema = z.strictObject({
  id: z.uuid(),
  title: z.string().min(1),
  estimateSeconds: z.int().positive(),
  loopCount: stepLoopCountSchema,
});

const taskStepsValueSchema = z.array(taskStepValueSchema).min(1);

const taskDueValueSchema = dueSchema.nullable();

const taskRepeatValueSchema = repeatSchema.nullable();

const stepEstimateValueSchema = z.int().positive();

const stepIdValueSchema = z.uuid();

const stepOrderValueSchema = z.array(stepIdValueSchema);

const eventFieldsSchema = z.strictObject({
  occurredAt: z.iso.datetime(),
  itemType: z.literal('task'),
  itemId: z.uuid(),
});

const taskAddedEventSchema = eventFieldsSchema.extend({
  eventType: z.literal('added'),
  changes: z.strictObject({
    title: z.strictObject({ old: z.null(), new: taskTitleValueSchema }),
    steps: z.strictObject({ old: z.null(), new: taskStepsValueSchema }),
    status: z.strictObject({ old: z.null(), new: taskStatusSchema }).optional(),
    priority: z.strictObject({ old: z.null(), new: taskPrioritySchema }).optional(),
    due: z.strictObject({ old: z.null(), new: dueSchema }).optional(),
    repeat: z.strictObject({ old: z.null(), new: repeatSchema }).optional(),
  }),
});

const taskDeletedEventSchema = eventFieldsSchema.extend({
  eventType: z.literal('deleted'),
  changes: z.strictObject({
    title: z.strictObject({ old: taskTitleValueSchema, new: z.null() }),
    steps: z.strictObject({ old: taskStepsValueSchema, new: z.null() }),
    status: z.strictObject({ old: taskStatusSchema, new: z.null() }),
    priority: z.strictObject({ old: taskPrioritySchema, new: z.null() }),
    notes: z.strictObject({ old: taskNotesSchema, new: z.null() }),
    due: z.strictObject({ old: taskDueValueSchema, new: z.null() }),
    repeat: z.strictObject({ old: taskRepeatValueSchema, new: z.null() }),
  }),
});

const taskEditedEventSchema = eventFieldsSchema.extend({
  eventType: z.literal('edited'),
  changes: z
    .strictObject({
      title: z.strictObject({ old: taskTitleValueSchema, new: taskTitleValueSchema }).optional(),
      priority: z.strictObject({ old: taskPrioritySchema, new: taskPrioritySchema }).optional(),
      notes: z.strictObject({ old: taskNotesSchema, new: taskNotesSchema }).optional(),
      steps: z.strictObject({ old: taskStepsValueSchema, new: taskStepsValueSchema }).optional(),
      stepOrder: z
        .strictObject({ old: stepOrderValueSchema, new: stepOrderValueSchema })
        .optional(),
      due: z.strictObject({ old: taskDueValueSchema, new: taskDueValueSchema }).optional(),
      repeat: z.strictObject({ old: taskRepeatValueSchema, new: taskRepeatValueSchema }).optional(),
    })
    .refine(changes => Object.keys(changes).length > 0, 'An edit changes at least one field.'),
});

const taskStatusChangedEventSchema = eventFieldsSchema.extend({
  eventType: z.literal('statusChanged'),
  changes: z.strictObject({
    status: z.strictObject({ old: taskStatusSchema, new: taskStatusSchema }),
  }),
});

const stepStatusChangedEventSchema = eventFieldsSchema.extend({
  itemType: z.literal('step'),
  eventType: z.literal('statusChanged'),
  changes: z.strictObject({
    status: z.strictObject({ old: stepStatusSchema, new: stepStatusSchema }),
    timeSpentSeconds: z
      .strictObject({ old: timeSpentSecondsSchema, new: timeSpentSecondsSchema })
      .optional(),
  }),
});

const stepItemTypeSchema = z.literal('step');

const stepEventFieldsSchema = eventFieldsSchema.extend({ itemType: stepItemTypeSchema });

const stepAddedEventSchema = stepEventFieldsSchema.extend({
  eventType: z.literal('added'),
  changes: z.strictObject({
    title: z.strictObject({ old: z.null(), new: taskTitleValueSchema }),
    estimateSeconds: z.strictObject({ old: z.null(), new: stepEstimateValueSchema }),
    loopCount: z.strictObject({ old: z.null(), new: stepLoopCountSchema }),
  }),
});

const stepDeletedEventSchema = stepEventFieldsSchema.extend({
  eventType: z.literal('deleted'),
  changes: z.strictObject({
    title: z.strictObject({ old: taskTitleValueSchema, new: z.null() }),
    estimateSeconds: z.strictObject({ old: stepEstimateValueSchema, new: z.null() }),
    loopCount: z.strictObject({ old: stepLoopCountSchema, new: z.null() }),
  }),
});

const stepEditedEventSchema = stepEventFieldsSchema.extend({
  eventType: z.literal('edited'),
  changes: z
    .strictObject({
      title: z.strictObject({ old: taskTitleValueSchema, new: taskTitleValueSchema }).optional(),
      estimateSeconds: z
        .strictObject({ old: stepEstimateValueSchema, new: stepEstimateValueSchema })
        .optional(),
      loopCount: z.strictObject({ old: stepLoopCountSchema, new: stepLoopCountSchema }).optional(),
    })
    .refine(changes => Object.keys(changes).length > 0, 'An edit changes at least one field.'),
});

const routineEventFieldsSchema = eventFieldsSchema.extend({ itemType: z.literal('routine') });

const routineArchivedEventSchema = routineEventFieldsSchema.extend({
  eventType: z.literal('archived'),
  changes: z.strictObject({
    isArchived: z.strictObject({ old: z.literal(false), new: z.literal(true) }),
  }),
});

const routineRestoredEventSchema = routineEventFieldsSchema.extend({
  eventType: z.literal('restored'),
  changes: z.strictObject({
    isArchived: z.strictObject({ old: z.literal(true), new: z.literal(false) }),
  }),
});

const commentText = z.string().min(1);
const noCommentText = z.null();
const commentAddedEventSchema = toCommentEventSchema('added', noCommentText, commentText);
const commentEditedEventSchema = toCommentEventSchema('edited', commentText, commentText);
const commentDeletedEventSchema = toCommentEventSchema('deleted', commentText, noCommentText);

export const newActivityEventSchema = z.union([
  taskAddedEventSchema,
  taskDeletedEventSchema,
  taskEditedEventSchema,
  taskStatusChangedEventSchema,
  stepStatusChangedEventSchema,
  stepAddedEventSchema,
  stepDeletedEventSchema,
  stepEditedEventSchema,
  routineArchivedEventSchema,
  routineRestoredEventSchema,
  commentAddedEventSchema,
  commentEditedEventSchema,
  commentDeletedEventSchema,
]);

export const taskEditedActivityEventSchema = taskEditedEventSchema.extend({ id: z.uuid() });

export const activityEventSchema = z.union([
  taskAddedEventSchema.extend({ id: z.uuid() }),
  taskDeletedEventSchema.extend({ id: z.uuid() }),
  taskEditedActivityEventSchema,
  taskStatusChangedEventSchema.extend({ id: z.uuid() }),
  stepStatusChangedEventSchema.extend({ id: z.uuid() }),
  stepAddedEventSchema.extend({ id: z.uuid() }),
  stepDeletedEventSchema.extend({ id: z.uuid() }),
  stepEditedEventSchema.extend({ id: z.uuid() }),
  routineArchivedEventSchema.extend({ id: z.uuid() }),
  routineRestoredEventSchema.extend({ id: z.uuid() }),
  commentAddedEventSchema.extend({ id: z.uuid() }),
  commentEditedEventSchema.extend({ id: z.uuid() }),
  commentDeletedEventSchema.extend({ id: z.uuid() }),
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

export interface OpenEditEventInput {
  latestEvents: ActivityEvent[];
  editEventId: string | null;
  now: string;
}

function toCommentEventSchema<
  EventType extends string,
  Old extends z.ZodType,
  New extends z.ZodType,
>(eventType: EventType, old: Old, next: New) {
  const textChange = z.strictObject({ old, new: next });
  return eventFieldsSchema.extend({
    itemType: z.literal('comment'),
    taskId: z.uuid(),
    eventType: z.literal(eventType),
    changes: z.strictObject({ text: textChange }),
  });
}
