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
import {
  readRoutineTaskIds,
  readTasksById,
  toCurrentDeviceTask,
} from '../device-store-rows.helpers';
import {
  readJoinRequest,
  readOpenTaskIds,
  readPlacedTaskRange,
  readPlacedTasks,
  readTaskListCounts,
  readTaskTitles,
} from '../device-task-list.helpers';
import { refreshTaskValues, toTaskValuesMoment } from '../device-task-values.helpers';

export class DeviceTaskListClient implements TaskListApiInterface, OpenTaskApiInterface {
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
    const placedTasks = readPlacedTaskRange(database, { query, moment, range });
    const ids = placedTasks.map(task => task.id);
    const tasks = readTasksById(database, ids);
    return {
      ...readTaskListCounts(database, query, moment),
      tasks: tasks.map(task => toCurrentDeviceTask(task, moment)),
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
    const { routineTaskIds, labels, versions: dayAndTimeHistory, today } = moment;
    return {
      tasks: tasks.map(task => toCurrentDeviceTask(task, moment)),
      routineTaskIds,
      labels,
      dayAndTimeHistory,
      today,
    };
  }

  async listTaskTitles(signal: AbortSignal): Promise<TaskTitle[]> {
    const { database } = await this.deviceLoader.whenCopied(signal);
    return readTaskTitles(database);
  }

  private toCurrentValues({ database, store }: DeviceStores) {
    const versions = store.readHistory();
    const moment = toTaskValuesMoment(versions, this.momentSource);
    refreshTaskValues(database, moment);
    const routineTaskIds = readRoutineTaskIds(database);
    return { database, moment: { ...moment, routineTaskIds, labels: store.readLabels() } };
  }
}
