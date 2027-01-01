import {
  type MatchingView,
  type SavedEntries,
  toRoutineViews,
  toSavedEntries,
  type ViewTaskSource,
} from '@run-my-day/core/routine';
import { toSkippedTaskMap } from '@run-my-day/core/skipped-task';
import type { Task } from '@run-my-day/core/task';

import type { DeviceDatabase, DeviceMomentSource } from './device-data.domain';
import { readLabels } from './device-label-rows.helpers';
import { readSkippedTasks } from './device-last-task-run-rows.helpers';
import {
  readHistory,
  readRoutineRows,
  readTaskRows,
  readTaskViewRows,
  toCurrentDeviceTask,
  toTaskFields,
} from './device-store-rows.helpers';
import { toTaskValuesMoment } from './device-task-values.helpers';

export function readSavedEntries(
  database: DeviceDatabase,
  momentSource: DeviceMomentSource
): SavedEntries {
  const source = readViewTaskSource(database, momentSource);
  return toSavedEntries({ ...source, views: toRoutineViews(source.views, source) });
}

export function readViewTasks<View extends MatchingView>(
  database: DeviceDatabase,
  momentSource: DeviceMomentSource,
  views: View[]
): (View & { tasks: Task[] })[] {
  const source = readViewTaskSource(database, momentSource);
  return toRoutineViews(views, source);
}

function readViewTaskSource(
  database: DeviceDatabase,
  momentSource: DeviceMomentSource
): ViewTaskSource {
  const versions = readHistory(database);
  const { history, now } = toTaskValuesMoment(versions, momentSource);
  const skippedTasks = readSkippedTasks(database);
  const tasks = readTaskRows(database).map(row => toTaskFields(row.task));
  return {
    tasks: tasks.map(task => toCurrentDeviceTask(task, { versions, now })),
    routines: readRoutineRows(database).map(row => row.routine),
    views: readTaskViewRows(database).map(row => row.taskView),
    labels: readLabels(database),
    skippedTasks: toSkippedTaskMap(skippedTasks),
    history,
    now,
  };
}
