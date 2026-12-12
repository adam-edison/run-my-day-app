import { z } from 'zod';

import { checkGrouping } from './grouping.helpers';

const canonicalTitleSchema = z
  .string()
  .min(1, 'Enter a title.')
  .refine(title => !title.includes('\0'), 'Remove the unsupported character from the title.');

const storedTitleSchema = canonicalTitleSchema.refine(
  title => title === title.trim(),
  'Remove surrounding whitespace.'
);

const estimateSecondsSchema = z.int().positive();

const loopCountSchema = z.int32().min(1);

const timeSpentSecondsSchema = z.int().positive().nullable();

export const taskStatusSchema = z.enum([
  'inbox',
  'backlog',
  'ready',
  'started',
  'done',
  'canceled',
]);

export const taskPrioritySchema = z.enum(['none', 'low', 'medium', 'high', 'urgent']);

export const stepStatusSchema = z.enum([
  'ready',
  'current',
  'background',
  'interrupted',
  'done',
  'skipped',
]);

export const defaultStepEstimateSeconds = 300;

export const defaultStepLoopCount = 1;

export const taskTitleSchema = z.string().trim().pipe(canonicalTitleSchema);

export const createTaskRequestSchema = z.strictObject({ title: taskTitleSchema });

export const taskIdRequestSchema = z.strictObject({ id: z.uuid() });

const groupKeySchema = z.string().min(1);

export const stepRequestSchema = z.strictObject({
  id: z.uuid().optional(),
  title: taskTitleSchema,
  estimateSeconds: estimateSecondsSchema,
  loopCount: loopCountSchema.optional(),
  groupKey: groupKeySchema.optional(),
});

export const stepGroupRequestSchema = z.strictObject({
  id: z.uuid().optional(),
  key: groupKeySchema,
  title: taskTitleSchema,
  loopCount: loopCountSchema,
  parentKey: groupKeySchema.nullable(),
});

const taskChangesShape = {
  title: taskTitleSchema,
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  steps: z.array(stepRequestSchema).min(1),
  groups: z.array(stepGroupRequestSchema).optional(),
};

export const taskChangesSchema = z.strictObject(taskChangesShape).superRefine(checkGrouping);

export const updateTaskRequestSchema = taskIdRequestSchema
  .extend(taskChangesShape)
  .superRefine(checkGrouping);

export const markStepDoneRequestSchema = taskIdRequestSchema.extend({
  stepId: z.uuid(),
  timeSpentSeconds: timeSpentSecondsSchema,
});

export const stepSchema = z.strictObject({
  id: z.uuid(),
  title: storedTitleSchema,
  estimateSeconds: estimateSecondsSchema,
  loopCount: loopCountSchema,
  status: stepStatusSchema,
  timeSpentSeconds: timeSpentSecondsSchema,
  groupId: z.uuid().nullable(),
});

export const stepGroupSchema = z.strictObject({
  id: z.uuid(),
  title: storedTitleSchema,
  loopCount: loopCountSchema,
  parentGroupId: z.uuid().nullable(),
});

export const taskSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  title: storedTitleSchema,
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  steps: z.array(stepSchema).min(1),
  groups: z.array(stepGroupSchema),
});

export const taskListSchema = z.array(taskSchema);

export type TaskRejection = 'invalidTitle' | 'unauthorized' | 'forbidden';

export type CreateTaskRequest = z.infer<typeof createTaskRequestSchema>;

export type TaskIdRequest = z.infer<typeof taskIdRequestSchema>;

export type TaskStatus = z.infer<typeof taskStatusSchema>;

export type TaskPriority = z.infer<typeof taskPrioritySchema>;

export type ChosenTaskStatus = Exclude<TaskStatus, 'done'>;

export type StepStatus = z.infer<typeof stepStatusSchema>;

export type TaskOutcome = 'complete' | 'skipped' | 'open';

export type StepRequest = z.infer<typeof stepRequestSchema>;

export type MarkStepDoneRequest = z.infer<typeof markStepDoneRequestSchema>;

export type UpdateTaskRequest = z.infer<typeof updateTaskRequestSchema>;

export type Step = z.infer<typeof stepSchema>;

export type StepGroup = z.infer<typeof stepGroupSchema>;

export type StepGroupRequest = z.infer<typeof stepGroupRequestSchema>;

export type StepUpdate = Pick<StepRequest, 'id' | 'title' | 'estimateSeconds'> &
  Pick<Step, 'loopCount' | 'status' | 'timeSpentSeconds' | 'groupId'>;

export type GroupingIssue =
  'duplicateGroup' | 'unknownGroup' | 'groupCycle' | 'emptyGroup' | 'splitGroup';

export interface GroupMember {
  groupKey: string | null;
}

export interface GroupLink {
  key: string;
  parentKey: string | null;
}

export interface GroupingRequest {
  steps: { groupKey?: string | undefined }[];
  groups?: GroupLink[] | undefined;
}

export interface GroupNode extends GroupLink {
  loopCount: number;
}

export interface GroupedStep extends GroupMember {
  estimateSeconds: number;
  loopCount: number;
}

export type TaskItem<S extends GroupedStep, G extends GroupNode> =
  { type: 'step'; step: S } | { type: 'group'; group: G; items: TaskItem<S, G>[] };

export type Task = z.infer<typeof taskSchema>;

export type EstimatedStep = Pick<Step, 'estimateSeconds' | 'loopCount' | 'groupId'>;

export type EstimatedGroup = Pick<StepGroup, 'id' | 'loopCount' | 'parentGroupId'>;

export interface EstimatedTask<
  S extends EstimatedStep = EstimatedStep,
  G extends EstimatedGroup = EstimatedGroup,
> {
  steps: S[];
  groups: G[];
}

export interface StepChanges {
  steps: StepRequest[];
  groups?: StepGroupRequest[] | undefined;
}

export type StepsUpdate =
  | { type: 'resolved'; steps: StepUpdate[]; groups: StepGroup[] }
  | { type: 'refused'; issue: GroupingIssue };
