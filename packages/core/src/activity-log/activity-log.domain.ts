import { z } from 'zod';

const taskTitleValueSchema = z.string().min(1);

const taskStepValueSchema = z.strictObject({
  id: z.uuid(),
  title: z.string().min(1),
  estimateSeconds: z.int().positive(),
  loopCount: z.int32().min(1),
  groupId: z.uuid().nullable(),
});

const taskStepsValueSchema = z.array(taskStepValueSchema).min(1);

const taskGroupValueSchema = z.strictObject({
  id: z.uuid(),
  title: z.string().min(1),
  loopCount: z.int32().min(1),
  parentGroupId: z.uuid().nullable(),
});

const taskGroupsValueSchema = z.array(taskGroupValueSchema);

const taskStatusValueSchema = z.enum(['inbox', 'backlog', 'ready', 'started', 'done', 'canceled']);

const taskPriorityValueSchema = z.enum(['none', 'low', 'medium', 'high', 'urgent']);

const stepStatusValueSchema = z.enum([
  'ready',
  'current',
  'background',
  'interrupted',
  'done',
  'skipped',
]);

const timeSpentValueSchema = z.int().positive().nullable();

const commentTextValueSchema = z.string().min(1);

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
    groups: z.strictObject({ old: taskGroupsValueSchema, new: z.null() }),
  }),
});

const taskEditedEventSchema = eventFieldsSchema.extend({
  eventType: z.literal('edited'),
  changes: z
    .strictObject({
      title: z.strictObject({ old: taskTitleValueSchema, new: taskTitleValueSchema }).optional(),
      priority: z
        .strictObject({ old: taskPriorityValueSchema, new: taskPriorityValueSchema })
        .optional(),
      steps: z.strictObject({ old: taskStepsValueSchema, new: taskStepsValueSchema }).optional(),
      groups: z.strictObject({ old: taskGroupsValueSchema, new: taskGroupsValueSchema }).optional(),
    })
    .refine(changes => Object.keys(changes).length > 0, 'An edit changes at least one field.'),
});

const taskStatusChangedEventSchema = eventFieldsSchema.extend({
  eventType: z.literal('statusChanged'),
  changes: z.strictObject({
    status: z.strictObject({ old: taskStatusValueSchema, new: taskStatusValueSchema }),
  }),
});

const stepStatusChangedEventSchema = eventFieldsSchema.extend({
  itemType: z.literal('step'),
  eventType: z.literal('statusChanged'),
  changes: z.strictObject({
    status: z.strictObject({ old: stepStatusValueSchema, new: stepStatusValueSchema }),
    timeSpentSeconds: z
      .strictObject({ old: timeSpentValueSchema, new: timeSpentValueSchema })
      .optional(),
  }),
});

const commentEditedEventSchema = eventFieldsSchema.extend({
  itemType: z.literal('comment'),
  eventType: z.literal('edited'),
  changes: z.strictObject({
    text: z.strictObject({ old: commentTextValueSchema, new: commentTextValueSchema }),
  }),
});

const commentDeletedEventSchema = eventFieldsSchema.extend({
  itemType: z.literal('comment'),
  eventType: z.literal('deleted'),
  changes: z.strictObject({
    text: z.strictObject({ old: commentTextValueSchema, new: z.null() }),
  }),
});

export const newActivityEventSchema = z.union([
  taskAddedEventSchema,
  taskDeletedEventSchema,
  taskEditedEventSchema,
  taskStatusChangedEventSchema,
  stepStatusChangedEventSchema,
  commentEditedEventSchema,
  commentDeletedEventSchema,
]);

export const activityEventSchema = z.union([
  taskAddedEventSchema.extend({ id: z.uuid() }),
  taskDeletedEventSchema.extend({ id: z.uuid() }),
  taskEditedEventSchema.extend({ id: z.uuid() }),
  taskStatusChangedEventSchema.extend({ id: z.uuid() }),
  stepStatusChangedEventSchema.extend({ id: z.uuid() }),
  commentEditedEventSchema.extend({ id: z.uuid() }),
  commentDeletedEventSchema.extend({ id: z.uuid() }),
]);

export const activityLogSchema = z.array(activityEventSchema);

export type NewActivityEvent = z.infer<typeof newActivityEventSchema>;

export type ActivityEvent = z.infer<typeof activityEventSchema>;
