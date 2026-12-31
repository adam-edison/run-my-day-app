import { z } from 'zod';

import { repeatSchema } from '../task/repeat.domain';
import { stepLoopCountSchema } from '../task/step-limits.domain';
import { dueSchema, taskNotesSchema, taskStatusSchema } from '../task/task.domain';
import { taskPrioritySchema } from '../task/task-priority.domain';
import { eventFieldsSchema } from './event-fields.domain';

const taskTitleValueSchema = z.string().min(1);

const taskStepValueSchema = z.strictObject({
  id: z.uuid(),
  title: z.string().min(1),
  estimateSeconds: z.int().positive(),
  loopCount: stepLoopCountSchema,
  waitForDone: z.boolean(),
  runsInBackground: z.boolean().optional(),
});

const taskStepsValueSchema = z.array(taskStepValueSchema).min(1);

const taskDueValueSchema = dueSchema.nullable();

const taskRepeatValueSchema = repeatSchema.nullable();

const categoryValueSchema = z.string().min(1);

const optionalCategoryValueSchema = categoryValueSchema.nullable();

const tagsValueSchema = z.array(categoryValueSchema);

const stepIdValueSchema = z.uuid();

const stepOrderValueSchema = z.array(stepIdValueSchema);

const stepGroupValueSchema = z.uuid().nullable();

const stepGroupAssignmentSchema = z.strictObject({
  stepId: stepIdValueSchema,
  groupId: stepGroupValueSchema,
  outerGroupId: z.uuid().optional(),
});

export type StepGroupAssignment = z.infer<typeof stepGroupAssignmentSchema>;

const stepGroupsValueSchema = z.array(stepGroupAssignmentSchema);

export const taskAddedEventSchema = eventFieldsSchema.extend({
  eventType: z.literal('added'),
  changes: z.strictObject({
    title: z.strictObject({ old: z.null(), new: taskTitleValueSchema }),
    steps: z.strictObject({ old: z.null(), new: taskStepsValueSchema }),
    status: z.strictObject({ old: z.null(), new: taskStatusSchema }).optional(),
    priority: z.strictObject({ old: z.null(), new: taskPrioritySchema }).optional(),
    category: z.strictObject({ old: z.null(), new: categoryValueSchema }).optional(),
    tags: z.strictObject({ old: z.null(), new: tagsValueSchema }).optional(),
    due: z.strictObject({ old: z.null(), new: dueSchema }).optional(),
    repeat: z.strictObject({ old: z.null(), new: repeatSchema }).optional(),
  }),
});

export const taskDeletedEventSchema = eventFieldsSchema.extend({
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

export const taskEditedEventSchema = eventFieldsSchema.extend({
  eventType: z.literal('edited'),
  runId: z.uuid().optional(),
  changes: z
    .strictObject({
      title: z.strictObject({ old: taskTitleValueSchema, new: taskTitleValueSchema }).optional(),
      priority: z.strictObject({ old: taskPrioritySchema, new: taskPrioritySchema }).optional(),
      category: z
        .strictObject({ old: optionalCategoryValueSchema, new: optionalCategoryValueSchema })
        .optional(),
      tags: z.strictObject({ old: tagsValueSchema, new: tagsValueSchema }).optional(),
      notes: z.strictObject({ old: taskNotesSchema, new: taskNotesSchema }).optional(),
      announcesResuming: z.strictObject({ old: z.boolean(), new: z.boolean() }).optional(),
      extraCompletions: z.strictObject({ old: z.boolean(), new: z.boolean() }).optional(),
      steps: z.strictObject({ old: taskStepsValueSchema, new: taskStepsValueSchema }).optional(),
      stepOrder: z
        .strictObject({ old: stepOrderValueSchema, new: stepOrderValueSchema })
        .optional(),
      stepGroups: z
        .strictObject({ old: stepGroupsValueSchema, new: stepGroupsValueSchema })
        .optional(),
      due: z.strictObject({ old: taskDueValueSchema, new: taskDueValueSchema }).optional(),
      repeat: z.strictObject({ old: taskRepeatValueSchema, new: taskRepeatValueSchema }).optional(),
    })
    .refine(changes => Object.keys(changes).length > 0, 'An edit changes at least one field.'),
});

export const taskStatusChangedEventSchema = eventFieldsSchema.extend({
  eventType: z.literal('statusChanged'),
  runId: z.uuid().optional(),
  changes: z.strictObject({
    status: z.strictObject({ old: taskStatusSchema, new: taskStatusSchema }),
  }),
});

export const taskExtraCompletionEventSchema = eventFieldsSchema.extend({
  eventType: z.literal('extraCompletion'),
  runId: z.uuid().optional(),
  changes: z.strictObject({ due: taskDueValueSchema }),
});
