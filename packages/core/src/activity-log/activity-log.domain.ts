import { z } from 'zod';

import { dueSchema } from '../task/task.domain';

const taskTitleValueSchema = z.string().min(1);

const taskStepValueSchema = z.strictObject({
  id: z.uuid(),
  title: z.string().min(1),
  estimateSeconds: z.int().positive(),
});

const taskStepsValueSchema = z.array(taskStepValueSchema).min(1);

const taskDueValueSchema = dueSchema.nullable();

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
  }),
});

const taskDeletedEventSchema = eventFieldsSchema.extend({
  eventType: z.literal('deleted'),
  changes: z.strictObject({
    title: z.strictObject({ old: taskTitleValueSchema, new: z.null() }),
    steps: z.strictObject({ old: taskStepsValueSchema, new: z.null() }),
  }),
});

const taskEditedEventSchema = eventFieldsSchema.extend({
  eventType: z.literal('edited'),
  changes: z
    .strictObject({
      title: z.strictObject({ old: taskTitleValueSchema, new: taskTitleValueSchema }).optional(),
      steps: z.strictObject({ old: taskStepsValueSchema, new: taskStepsValueSchema }).optional(),
      due: z.strictObject({ old: taskDueValueSchema, new: taskDueValueSchema }).optional(),
    })
    .refine(changes => Object.keys(changes).length > 0, 'An edit changes at least one field.'),
});

export const newActivityEventSchema = z.discriminatedUnion('eventType', [
  taskAddedEventSchema,
  taskDeletedEventSchema,
  taskEditedEventSchema,
]);

export const taskEditedActivityEventSchema = taskEditedEventSchema.extend({ id: z.uuid() });

export const activityEventSchema = z.discriminatedUnion('eventType', [
  taskAddedEventSchema.extend({ id: z.uuid() }),
  taskDeletedEventSchema.extend({ id: z.uuid() }),
  taskEditedActivityEventSchema,
]);

export const editEventWindowMilliseconds = 5 * 60 * 1000;

export const activityLogSchema = z.array(activityEventSchema);

export type NewActivityEvent = z.infer<typeof newActivityEventSchema>;

export type ActivityEvent = z.infer<typeof activityEventSchema>;

export type TaskEditedChanges = Extract<NewActivityEvent, { eventType: 'edited' }>['changes'];

export interface FieldChange<Value> {
  old: Value;
  new: Value;
}

export type TaskEditedEvent = z.infer<typeof taskEditedActivityEventSchema>;

export type EditEventAction =
  | { type: 'none' }
  | { type: 'add'; event: NewActivityEvent }
  | { type: 'keep'; id: string }
  | { type: 'replace'; event: TaskEditedEvent }
  | { type: 'delete'; id: string };

export interface OpenEditEventInput {
  latestEvents: ActivityEvent[];
  editEventId: string | null;
  now: string;
}
