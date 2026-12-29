import type { ViewTaskSource } from '@run-my-day/core/routine';

import type { DeviceDatabase, DeviceMomentSource } from './device-data.domain';
import { readLabels } from './device-label-rows.helpers';
import {
  readHistory,
  readRoutineRows,
  readTaskRows,
  readTaskViewRows,
  toCurrentDeviceTask,
  toTaskFields,
} from './device-store-rows.helpers';
import { toTaskValuesMoment } from './device-task-values.helpers';

export function readViewTaskSource(
  database: DeviceDatabase,
  momentSource: DeviceMomentSource
): ViewTaskSource {
  const versions = readHistory(database);
  const { history, now } = toTaskValuesMoment(versions, momentSource);
  const tasks = readTaskRows(database).map(row => toTaskFields(row.task));
  return {
    tasks: tasks.map(task => toCurrentDeviceTask(task, { versions, now })),
    routines: readRoutineRows(database).map(row => row.routine),
    views: readTaskViewRows(database).map(row => row.taskView),
    labels: readLabels(database),
    history,
    now,
  };
}
