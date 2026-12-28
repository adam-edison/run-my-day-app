import { oc } from '@orpc/contract';
import { z } from 'zod';

import { activityLogSchema } from '../activity-log/activity-log.domain';
import { runEndRecordSchema, runStartRecordSchema } from '../routine-run/run-record.domain';

export const activityLogContract = {
  list: oc
    .route({
      method: 'GET',
      path: '/activity-log',
      summary: 'List the signed-in user’s activity log, oldest first',
    })
    .input(z.strictObject({}))
    .output(activityLogSchema),
  recordRunStart: oc
    .route({
      method: 'POST',
      path: '/activity-log/routine-runs/start',
      summary: 'Record the start of the run of a routine, task, or step',
    })
    .input(runStartRecordSchema)
    .output(z.strictObject({})),
  recordRunEnd: oc
    .route({
      method: 'POST',
      path: '/activity-log/routine-runs/end',
      summary: 'Record the end of the run of a routine, task, or step',
    })
    .input(runEndRecordSchema)
    .output(z.strictObject({})),
};
