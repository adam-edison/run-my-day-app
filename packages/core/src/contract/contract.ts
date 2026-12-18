import { activityLogContract } from './activity-log.contract';
import { calendarContract } from './calendar.contract';
import { dayAndTimeContract } from './day-and-time.contract';
import { healthContract } from './health.contract';
import { routineContract } from './routine.contract';
import { taskContract } from './task.contract';
import { taskCommentContract } from './task-comment.contract';
import { taskImageContract } from './task-image.contract';
import { taskViewContract } from './task-view.contract';

export type { HealthReport } from './health.domain';

export const RPC_PATH = '/rpc';

export const contract = {
  health: healthContract,
  tasks: taskContract,
  taskComments: taskCommentContract,
  taskImages: taskImageContract,
  routines: routineContract,
  taskViews: taskViewContract,
  activityLog: activityLogContract,
  dayAndTime: dayAndTimeContract,
  calendar: calendarContract,
};
