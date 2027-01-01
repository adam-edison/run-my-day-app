import type { SkippedTask, SkippedTaskApiInterface } from '@run-my-day/core/skipped-task';
import type {
  TaskListApiInterface,
  TaskListPage,
  TaskListQuery,
  TaskListRange,
  TaskTitle,
} from '@run-my-day/core/task-screen';
import type { ManualOrderRequest, PlacedTask, TaskView } from '@run-my-day/core/task-view';
import type { OpenTaskApiInterface, OpenTasks } from '@run-my-day/core/task-view-plan';

import type {
  DeviceLoaderInterface,
  DeviceMomentSource,
  DeviceStores,
  DeviceTaskListInput,
} from '../device-data.domain';
import { readShownSkippedTasks, readSkippedTasks } from '../device-last-task-run-rows.helpers';
import { readTasksById, toCurrentDeviceTask } from '../device-store-rows.helpers';
import {
  readJoinRequest,
  readOpenTaskIds,
  readPlacedTaskRange,
  readPlacedTasks,
  readTaskListCounts,
  readTaskTitles,
} from '../device-task-list.helpers';
import { refreshTaskValues, toTaskValuesMoment } from '../device-task-values.helpers';
import { createRoutineTaskRead, listLimitedViews } from '../device-view-tasks.helpers';

export class DeviceTaskListClient
  implements TaskListApiInterface, OpenTaskApiInterface, SkippedTaskApiInterface
{
  private readonly deviceLoader: DeviceLoaderInterface;
  private readonly momentSource: DeviceMomentSource;

  constructor({ deviceLoader, clock, deviceTimeZone }: DeviceTaskListInput) {
    this.deviceLoader = deviceLoader;
    this.momentSource = { clock, deviceTimeZone };
  }

  async readTaskList(
    query: TaskListQuery,
    range: TaskListRange,
    signal: AbortSignal
  ): Promise<TaskListPage> {
    const stores = await this.deviceLoader.whenCopied(signal);
    const { database, moment } = this.toCurrentValues(stores);
    const limitedViews = listLimitedViews(database, query, moment);
    const read = { query, moment, limitedViews };
    const placedTasks = readPlacedTaskRange(database, read, range);
    const ids = placedTasks.map(task => task.id);
    const tasks = readTasksById(database, ids);
    return {
      ...readTaskListCounts(database, read),
      tasks: tasks.map(task => toCurrentDeviceTask(task, moment)),
      skippedTasks: moment.skippedTasks.filter(({ taskId }) => ids.includes(taskId)),
      dayAndTimeHistory: moment.versions,
      today: moment.today,
    };
  }

  async listPlacedTasks(query: TaskListQuery, signal: AbortSignal): Promise<PlacedTask[]> {
    const stores = await this.deviceLoader.whenCopied(signal);
    const { database, moment } = this.toCurrentValues(stores);
    return readPlacedTasks(database, query, moment);
  }

  async listJoinRequests(
    manualViews: TaskView[],
    signal: AbortSignal
  ): Promise<ManualOrderRequest[]> {
    const stores = await this.deviceLoader.whenLoaded(signal);
    const { database, moment } = this.toCurrentValues(stores);
    const requests = manualViews.map(view => readJoinRequest(database, view, moment));
    return requests.filter(request => request.taskIds.length > 0);
  }

  async readOpenTasks(signal: AbortSignal): Promise<OpenTasks> {
    const stores = await this.deviceLoader.whenCopied(signal);
    const { database, moment } = this.toCurrentValues(stores);
    const ids = readOpenTaskIds(database);
    const tasks = readTasksById(database, ids);
    const { labels, skippedTasks, versions: dayAndTimeHistory, today } = moment;
    return {
      tasks: tasks.map(task => toCurrentDeviceTask(task, moment)),
      routineTaskIds: moment.readRoutineTaskIds(null),
      skippedTasks,
      labels,
      dayAndTimeHistory,
      today,
    };
  }

  async listTaskTitles(signal: AbortSignal): Promise<TaskTitle[]> {
    const { database } = await this.deviceLoader.whenCopied(signal);
    return readTaskTitles(database);
  }

  async listSkippedTasks(signal: AbortSignal): Promise<SkippedTask[]> {
    const { database } = await this.deviceLoader.whenLoaded(signal);
    return readSkippedTasks(database);
  }

  private toCurrentValues({ database, store }: DeviceStores) {
    const versions = store.readHistory();
    const moment = toTaskValuesMoment(versions, this.momentSource);
    refreshTaskValues(database, moment);
    const labels = store.readLabels();
    const skippedTasks = readShownSkippedTasks(database, moment);
    const listMoment = { ...moment, labels, skippedTasks };
    const readRoutineTaskIds = createRoutineTaskRead(database, listMoment);
    return { database, moment: { ...listMoment, readRoutineTaskIds } };
  }
}
