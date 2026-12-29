import { z } from 'zod';

import { createRequiredTextSchemas } from './required-text.domain';
import {
  elapsedSecondsSchema,
  finishedLoopsSchema,
  stepEstimateSecondsSchema,
  stepLoopCountSchema,
  timeSpentSecondsSchema,
} from './step-limits.domain';
import { groupPositionSchema, stepStatusSchema, taskTitleSchema } from './task.domain';

const stepGroupNameSchema = createRequiredTextSchemas('group name').request;

export const stepGroupRequestSchema = z.strictObject({
  id: z.uuid(),
  name: stepGroupNameSchema,
  loopCount: stepLoopCountSchema,
  position: groupPositionSchema,
});

export const progressShape = {
  status: stepStatusSchema,
  timeSpentSeconds: timeSpentSecondsSchema,
  elapsedSeconds: elapsedSecondsSchema.optional(),
  finishedRounds: finishedLoopsSchema,
  finishedLoops: finishedLoopsSchema,
};

export const stepRequestSchema = z.strictObject({
  id: z.uuid().optional(),
  title: taskTitleSchema,
  estimateSeconds: stepEstimateSecondsSchema,
  loopCount: stepLoopCountSchema.optional(),
  waitForDone: z.boolean().optional(),
  runsInBackground: z.boolean().optional(),
  groupId: z.uuid().nullable().optional(),
  progress: z.strictObject(progressShape).optional(),
});

export type StepRequest = z.infer<typeof stepRequestSchema>;
export type StepGroupRequest = z.infer<typeof stepGroupRequestSchema>;
