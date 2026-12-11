import { activityLogContract } from './activity-log.contract';
import { healthContract } from './health.contract';
import { routineContract } from './routine.contract';
import { taskContract } from './task.contract';
import { taskCommentContract } from './task-comment.contract';

export type { HealthReport } from './health.domain';

export const RPC_PATH = '/rpc';

export const contract = {
  health: healthContract,
  tasks: taskContract,
  taskComments: taskCommentContract,
  routines: routineContract,
  activityLog: activityLogContract,
};
