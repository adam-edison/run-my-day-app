import { activityLogContract } from './activity-log.contract';
import { dayAndTimeContract } from './day-and-time.contract';
import { healthContract } from './health.contract';
import { projectContract } from './project.contract';
import { routineContract } from './routine.contract';
import { taskContract } from './task.contract';
import { taskViewContract } from './task-view.contract';

export type { HealthReport } from './health.domain';

export const RPC_PATH = '/rpc';

export const contract = {
  health: healthContract,
  tasks: taskContract,
  routines: routineContract,
  projects: projectContract,
  taskViews: taskViewContract,
  activityLog: activityLogContract,
  dayAndTime: dayAndTimeContract,
};
