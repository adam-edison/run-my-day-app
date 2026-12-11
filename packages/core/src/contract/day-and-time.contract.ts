import { oc } from '@orpc/contract';
import { z } from 'zod';

import {
  dayAndTimeHistorySchema,
  dayAndTimeVersionSchema,
  saveDayAndTimeRequestSchema,
} from '../day-and-time/day-and-time.domain';

export const dayAndTimeContract = {
  history: oc
    .route({
      method: 'GET',
      path: '/settings/day-and-time',
      summary: 'List every version of the day and time settings, oldest first',
    })
    .input(z.strictObject({}))
    .output(dayAndTimeHistorySchema),
  save: oc
    .route({
      method: 'PUT',
      path: '/settings/day-and-time',
      summary: 'Save the day and time settings from now on',
    })
    .input(saveDayAndTimeRequestSchema)
    .output(dayAndTimeVersionSchema),
};
