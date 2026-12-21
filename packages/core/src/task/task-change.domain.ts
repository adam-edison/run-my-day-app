import type { z } from 'zod';

import { changeIdShape } from '../change/change-id.domain';
import { taskIdRequestSchema } from './task-request.domain';

export const taskChangeRequestSchema = taskIdRequestSchema.extend(changeIdShape);

export type TaskChangeRequest = z.infer<typeof taskChangeRequestSchema>;
