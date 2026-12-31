import { z } from 'zod';

import { changeIdShape } from '../change/change-id.domain';
import { elapsedSecondsSchema } from './step-limits.domain';
import { taskIdRequestSchema } from './task-request.domain';
import { completionCountSchema } from './task.domain';

const taskChangeRequestSchema = taskIdRequestSchema.extend(changeIdShape);

export const completeTaskRequestSchema = taskChangeRequestSchema.extend({
  keepsOpenSteps: z.literal(true).optional(),
  isExtra: z.literal(true).optional(),
});

export const setStepReadyRequestSchema = taskChangeRequestSchema.extend({ stepId: z.uuid() });

export const interruptStepRequestSchema = taskChangeRequestSchema.extend({
  stepId: z.uuid(),
  elapsedSeconds: elapsedSecondsSchema,
  completionCount: completionCountSchema,
});

export type TaskChangeRequest = z.infer<typeof taskChangeRequestSchema>;
export type CompleteTaskRequest = z.infer<typeof completeTaskRequestSchema>;
export type SetStepReadyRequest = z.infer<typeof setStepReadyRequestSchema>;
export type InterruptStepRequest = z.infer<typeof interruptStepRequestSchema>;
