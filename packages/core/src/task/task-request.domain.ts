import { z } from 'zod';

import { changeIdShape } from '../change/change-id.domain';

import { isEndOnOrAfterDue, isRepeatComingDue } from './repeat-coming-due.helpers';
import { createRequiredTextSchemas } from './required-text.domain';
import { optionalRepeatSchema, type RepeatDueInput } from './repeat.domain';
import {
  hasContiguousStepGroups,
  hasKnownStepGroups,
  hasUniqueStepGroupIds,
  repeatedStepGroupMessage,
  separatedStepGroupMessage,
  unknownStepGroupMessage,
} from './step-group-rules.helpers';
import {
  finishedLoopsSchema,
  groupTooLongMessage,
  maxTaskEstimateSeconds,
  repeatedStepMessage,
  stepEstimateSecondsSchema,
  stepLoopCountSchema,
  timeSpentSecondsSchema,
} from './step-limits.domain';
import { hasUniqueStepIds } from './step-request.helpers';
import { toGroupEstimateSeconds } from './task-estimate.helpers';
import { taskPrioritySchema } from './task-priority.domain';
import {
  completionCountSchema,
  dueDraftSchema,
  groupPositionSchema,
  optionalDueSchema,
  stepStatusSchema,
  taskNotesSchema,
  taskStatusSchema,
  taskTitleSchema,
} from './task.domain';

export const taskIdRequestSchema = z.strictObject({ id: z.uuid() });

const stepGroupNameSchema = createRequiredTextSchemas('group name').request;

export const stepGroupRequestSchema = z.strictObject({
  id: z.uuid(),
  name: stepGroupNameSchema,
  loopCount: stepLoopCountSchema,
  position: groupPositionSchema,
});

const progressShape = {
  status: stepStatusSchema,
  timeSpentSeconds: timeSpentSecondsSchema,
  finishedRounds: finishedLoopsSchema,
  finishedLoops: finishedLoopsSchema,
};

export const stepRequestSchema = z.strictObject({
  id: z.uuid().optional(),
  title: taskTitleSchema,
  estimateSeconds: stepEstimateSecondsSchema,
  loopCount: stepLoopCountSchema.optional(),
  waitForDone: z.boolean().optional(),
  groupId: z.uuid().nullable().optional(),
  progress: z.strictObject(progressShape).optional(),
});

const repeatNeedsDue = { error: 'Enter a due date for this repeat.', path: ['due', 'date'] };
export const neverDueAgainMessage = 'This task would never come due again.';
const repeatNeverDue = { error: neverDueAgainMessage, path: ['due', 'date'] };
export const endBeforeDueMessage = 'Choose an end date after the due date.';
const repeatEndsBeforeDue = { error: endBeforeDueMessage, path: ['due', 'date'] };
const groupTooLong = { error: groupTooLongMessage, path: ['groups'] };

const taskChangesShape = {
  title: taskTitleSchema,
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  notes: taskNotesSchema.optional(),
  groups: z
    .array(stepGroupRequestSchema)
    .default([])
    .refine(hasUniqueStepGroupIds, repeatedStepGroupMessage),
  steps: z.array(stepRequestSchema).min(1).refine(hasUniqueStepIds, repeatedStepMessage),
  due: optionalDueSchema,
  repeat: optionalRepeatSchema,
};

const taskDraftShape = z.strictObject({ ...taskChangesShape, due: dueDraftSchema });
const taskDraftWithGroups = withTaskGroupRules(taskDraftShape);
export const taskDraftSchema = withRepeatRules(taskDraftWithGroups);

const chosenTaskStatusSchema = taskStatusSchema.exclude(['done']);

const updateTaskShape = taskIdRequestSchema.extend(taskChangesShape).extend({
  status: chosenTaskStatusSchema.optional(),
  editEventId: z.uuid().nullable().default(null),
  undoRepeatRemoval: z.literal(true).optional(),
  ...changeIdShape,
});
const updateWithGroups = withTaskGroupRules(updateTaskShape);
export const updateTaskRequestSchema = withRepeatRules(updateWithGroups);

const stepProgressSchema = z.strictObject({ id: z.uuid(), ...progressShape });

const lastCompletedAtSchema = z.iso.datetime().nullable();

const taskProgressShape = {
  status: taskStatusSchema,
  steps: z.array(stepProgressSchema),
  due: optionalDueSchema,
  repeat: optionalRepeatSchema,
  lastCompletedAt: lastCompletedAtSchema,
  completionCount: completionCountSchema.optional(),
};

export const taskProgressSchema = z.strictObject(taskProgressShape);

export const restoreProgressRequestSchema = taskIdRequestSchema
  .extend(taskProgressShape)
  .extend(changeIdShape)
  .refine(hasDueForRepeat, repeatNeedsDue);

const runLoopSchema = z.strictObject({
  completionCount: completionCountSchema,
  roundCount: stepLoopCountSchema,
  loopCount: stepLoopCountSchema,
  isLastOfStep: z.boolean(),
  isLastOfTask: z.boolean(),
});

export const markStepDoneRequestSchema = taskIdRequestSchema.extend({
  stepId: z.uuid(),
  timeSpentSeconds: timeSpentSecondsSchema,
  run: runLoopSchema.optional(),
  ...changeIdShape,
});

export type TaskIdRequest = z.infer<typeof taskIdRequestSchema>;
export type StepRequest = z.infer<typeof stepRequestSchema>;
export type StepGroupRequest = z.infer<typeof stepGroupRequestSchema>;
export type ChosenTaskStatus = z.infer<typeof chosenTaskStatusSchema>;
export type RunLoop = z.infer<typeof runLoopSchema>;
export type MarkStepDoneRequest = z.infer<typeof markStepDoneRequestSchema>;
export type TaskProgress = z.infer<typeof taskProgressSchema>;
export type RestoreProgressRequest = z.infer<typeof restoreProgressRequestSchema>;
export type UpdateTaskRequest = z.infer<typeof updateTaskRequestSchema>;

export function withRepeatRules<T extends z.ZodType<RepeatDueInput>>(schema: T): T {
  const withDue = schema.refine(hasDueForRepeat, repeatNeedsDue);
  const withComingDue = withDue.refine(isRepeatComingDue, repeatNeverDue);
  return withComingDue.refine(isEndOnOrAfterDue, repeatEndsBeforeDue);
}

function withTaskGroupRules<
  T extends z.ZodType<{ groups: StepGroupInput[]; steps: StepGroupStepInput[] }>,
>(schema: T): T {
  const withKnown = schema.refine(hasKnownStepGroupsInTask, unknownStepGroupMessage);
  const withContiguous = withKnown.refine(hasContiguousStepGroupsInTask, separatedStepGroupMessage);
  return withContiguous.refine(isNoGroupTooLong, groupTooLong);
}

interface StepGroupInput {
  id: string;
  name: string;
  loopCount: number;
}

interface StepGroupStepInput {
  groupId?: string | null | undefined;
  estimateSeconds: number;
  loopCount?: number | undefined;
}

function hasDueForRepeat({ due, repeat }: { due: unknown; repeat: unknown }): boolean {
  return repeat === null || due !== null;
}

function hasKnownStepGroupsInTask(input: {
  groups: StepGroupInput[];
  steps: StepGroupStepInput[];
}): boolean {
  return hasKnownStepGroups(input.steps, input.groups);
}

function hasContiguousStepGroupsInTask(input: { steps: StepGroupStepInput[] }): boolean {
  return hasContiguousStepGroups(input.steps);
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
    group => toGroupEstimateSeconds(steps, group) <= maxTaskEstimateSeconds
  );
}
