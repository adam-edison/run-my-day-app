import { z } from 'zod';

import { changeIdShape } from '../change/change-id.domain';
import { taskIdRequestSchema } from './task-request.domain';

const taskChangeRequestSchema = taskIdRequestSchema.extend(changeIdShape);

export const completeTaskRequestSchema = taskChangeRequestSchema.extend({
  keepsOpenSteps: z.literal(true).optional(),
});

export const setStepReadyRequestSchema = taskChangeRequestSchema.extend({ stepId: z.uuid() });

export type TaskChangeRequest = z.infer<typeof taskChangeRequestSchema>;
export type CompleteTaskRequest = z.infer<typeof completeTaskRequestSchema>;
export type SetStepReadyRequest = z.infer<typeof setStepReadyRequestSchema>;
