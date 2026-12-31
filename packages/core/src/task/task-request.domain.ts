import { z } from 'zod';

import { changeIdShape } from '../change/change-id.domain';
import { categoryIdSchema, tagChangesSchema, tagIdsSchema } from '../label/label.domain';

import { isEndOnOrAfterDue, isRepeatComingDue } from './repeat-coming-due.helpers';
import { optionalRepeatSchema, type RepeatDueInput } from './repeat.domain';
import {
  groupNestedTooDeepMessage,
  hasContiguousStepGroups,
  hasKnownOuterGroups,
  hasKnownStepGroups,
  hasTwoGroupLevels,
  hasUniqueStepGroupIds,
  repeatedStepGroupMessage,
  separatedStepGroupMessage,
  unknownOuterGroupMessage,
  unknownStepGroupMessage,
} from './step-group-rules.helpers';
import {
  groupTooLongMessage,
  maxTaskEstimateSeconds,
  repeatedStepMessage,
  stepNeededMessage,
  stepLoopCountSchema,
  timeSpentSecondsSchema,
} from './step-limits.domain';
import { stepChangesSchema } from './step-changes.domain';
import { progressShape, stepGroupRequestSchema, stepRequestSchema } from './step-request.domain';
import { hasUniqueStepIds } from './step-request.helpers';
import { toGroupEstimateSeconds } from './task-estimate.helpers';
import { taskPrioritySchema } from './task-priority.domain';
import {
  completionCountSchema,
  dueDateSchema,
  dueDraftSchema,
  optionalDueSchema,
  postponeCountSchema,
  taskNotesSchema,
  taskStatusSchema,
  taskTitleSchema,
} from './task.domain';

export const taskIdRequestSchema = z.strictObject({ id: z.uuid() });

const repeatNeedsDue = { error: 'Enter a due date for this repeat.', path: ['due', 'date'] };
export const neverDueAgainMessage = 'This task would never come due again.';
const repeatNeverDue = { error: neverDueAgainMessage, path: ['due', 'date'] };
export const endBeforeDueMessage = 'Choose an end date after the due date.';
const repeatEndsBeforeDue = { error: endBeforeDueMessage, path: ['due', 'date'] };
const groupNestedTooDeep = { error: groupNestedTooDeepMessage, path: ['groups'] };
const groupTooLong = { error: groupTooLongMessage, path: ['groups'] };

const groupsSchema = z
  .array(stepGroupRequestSchema)
  .refine(hasUniqueStepGroupIds, repeatedStepGroupMessage);

const stepsSchema = z
  .array(stepRequestSchema)
  .min(1, stepNeededMessage)
  .refine(hasUniqueStepIds, repeatedStepMessage);

const wholeTaskShape = {
  title: taskTitleSchema,
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  categoryId: categoryIdSchema.default(null),
  tagIds: tagIdsSchema.default([]),
  notes: taskNotesSchema.optional(),
  announcesResuming: z.boolean().optional(),
  extraCompletions: z.boolean().optional(),
  groups: groupsSchema.default([]),
  steps: stepsSchema,
  due: optionalDueSchema,
  repeat: optionalRepeatSchema,
};

const taskDraftShape = z.strictObject({ ...wholeTaskShape, due: dueDraftSchema });
const taskDraftWithGroups = withTaskGroupRules(taskDraftShape);
export const taskDraftSchema = withRepeatRules(taskDraftWithGroups);

const chosenTaskStatusSchema = taskStatusSchema.exclude(['done']);

const postponeShape = { postponeChange: z.literal([1, 0, -1]).optional() };

const extraShape = { isExtra: z.literal(true).optional() };

const saveShape = {
  status: chosenTaskStatusSchema.optional(),
  editEventId: z.uuid().nullable().default(null),
  undoRepeatRemoval: z.literal(true).optional(),
  ...extraShape,
  ...postponeShape,
  ...changeIdShape,
};

const wholeTaskRequestShape = taskIdRequestSchema.extend(wholeTaskShape).extend(saveShape);
const wholeTaskWithGroups = withTaskGroupRules(wholeTaskRequestShape);
export const wholeTaskRequestSchema = withRepeatRules(wholeTaskWithGroups);

export const updateTaskRequestSchema = taskIdRequestSchema.extend({
  title: taskTitleSchema.optional(),
  priority: taskPrioritySchema.optional(),
  categoryId: categoryIdSchema.optional(),
  tagChanges: tagChangesSchema.optional(),
  notes: taskNotesSchema.optional(),
  announcesResuming: z.boolean().optional(),
  extraCompletions: z.boolean().optional(),
  groups: groupsSchema.optional(),
  steps: stepsSchema.optional(),
  stepChanges: stepChangesSchema.optional(),
  due: optionalDueSchema.optional(),
  repeat: optionalRepeatSchema.optional(),
  ...saveShape,
});

const stepProgressSchema = z.strictObject({ id: z.uuid(), ...progressShape });

const lastCompletedAtSchema = z.iso.datetime().nullable();

const taskProgressShape = {
  status: taskStatusSchema,
  steps: z.array(stepProgressSchema),
  due: optionalDueSchema,
  repeat: optionalRepeatSchema,
  lastCompletedAt: lastCompletedAtSchema,
  completionCount: completionCountSchema.optional(),
  postponeCount: postponeCountSchema.optional(),
  statusBeforeDone: taskStatusSchema.optional(),
};

export const taskProgressSchema = z.strictObject(taskProgressShape);

export const restoreProgressRequestSchema = taskIdRequestSchema
  .extend(taskProgressShape)
  .extend(changeIdShape)
  .refine(hasDueForRepeat, repeatNeedsDue);

export const undoCompletionRequestSchema = taskIdRequestSchema.extend({
  completionId: z.uuid(),
  ...changeIdShape,
});

export const nextDateRequestSchema = taskIdRequestSchema.extend({
  dueDate: dueDateSchema,
  ...postponeShape,
  ...changeIdShape,
});

const runLoopSchema = z.strictObject({
  completionCount: completionCountSchema,
  outerRoundCount: stepLoopCountSchema.optional(),
  roundCount: stepLoopCountSchema,
  loopCount: stepLoopCountSchema,
  isLastOfStep: z.boolean(),
  isLastOfTask: z.boolean(),
  runId: z.uuid().optional(),
});

export const markStepDoneRequestSchema = taskIdRequestSchema.extend({
  stepId: z.uuid(),
  timeSpentSeconds: timeSpentSecondsSchema,
  doneAt: z.iso.datetime().optional(),
  run: runLoopSchema.optional(),
  ...extraShape,
  ...changeIdShape,
});

export type TaskIdRequest = z.infer<typeof taskIdRequestSchema>;
export type ChosenTaskStatus = z.infer<typeof chosenTaskStatusSchema>;
export type RunLoop = z.infer<typeof runLoopSchema>;
export type MarkStepDoneRequest = z.infer<typeof markStepDoneRequestSchema>;
export type TaskProgress = z.infer<typeof taskProgressSchema>;
export type RestoreProgressRequest = z.infer<typeof restoreProgressRequestSchema>;
export type UpdateTaskRequest = z.infer<typeof updateTaskRequestSchema>;
export type WholeTaskRequest = z.infer<typeof wholeTaskRequestSchema>;
export type NextDateRequest = z.infer<typeof nextDateRequestSchema>;
export type PostponeChange = NextDateRequest['postponeChange'];
export type UndoCompletionRequest = z.infer<typeof undoCompletionRequestSchema>;

export function withRepeatRules<T extends z.ZodType<RepeatDueInput>>(schema: T): T {
  const withDue = schema.refine(hasDueForRepeat, repeatNeedsDue);
  const withComingDue = withDue.refine(isRepeatComingDue, repeatNeverDue);
  return withComingDue.refine(isEndOnOrAfterDue, repeatEndsBeforeDue);
}

function withTaskGroupRules<
  T extends z.ZodType<{ groups: StepGroupInput[]; steps: StepGroupStepInput[] }>,
>(schema: T): T {
  const withKnown = schema.refine(hasKnownStepGroups, unknownStepGroupMessage);
  const withOuter = withKnown.refine(hasKnownOuterGroups, unknownOuterGroupMessage);
  const withLevels = withOuter.refine(hasTwoGroupLevels, groupNestedTooDeep);
  const withContiguous = withLevels.refine(hasContiguousStepGroups, separatedStepGroupMessage);
  return withContiguous.refine(isNoGroupTooLong, groupTooLong);
}

interface StepGroupInput {
  id: string;
  name: string;
  loopCount: number;
  parentGroupId?: string | null | undefined;
}

interface StepGroupStepInput {
  groupId?: string | null | undefined;
  estimateSeconds: number;
  loopCount?: number | undefined;
}

function hasDueForRepeat({ due, repeat }: { due: unknown; repeat: unknown }): boolean {
  return repeat === null || due !== null;
}

function isNoGroupTooLong(input: {
  groups: StepGroupInput[];
  steps: StepGroupStepInput[];
}): boolean {
  const steps = input.steps.map(step => ({
    estimateSeconds: step.estimateSeconds,
    loopCount: step.loopCount ?? 1,
    groupId: step.groupId ?? null,
  }));
  return input.groups.every(
    group => toGroupEstimateSeconds(steps, input.groups, group) <= maxTaskEstimateSeconds
  );
}
