import { oc } from '@orpc/contract';
import { z } from 'zod';

import { activityLogSchema } from '../activity-log/activity-log.domain';

export const activityLogContract = {
  list: oc
    .route({
      method: 'GET',
      path: '/activity-log',
      summary: 'List the signed-in user’s activity log, oldest first',
    })
    .input(z.strictObject({}))
    .output(activityLogSchema),
};
