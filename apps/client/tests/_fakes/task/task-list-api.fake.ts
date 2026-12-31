import type {
  TaskApiInterface,
  TaskListApiInterface,
  TaskListPage,
  TaskListQuery,
  TaskListRange,
  TaskTitle,
} from '@run-my-day/core/task-screen';
import type { ManualOrderRequest, PlacedTask, TaskView } from '@run-my-day/core/task-view';
import { toJoinRequests } from '@run-my-day/core/task-view-picker';

import type { AppClients } from '../../../src/app.domain';
import {
  type EngineTasks,
  toEngineTaskList,
  toListedTasks,
  toPickedInput,
} from '../../_fixtures/task/engine-task-list';

const everyTask: TaskListQuery = {
  view: null,
  search: '',
  areDoneAndCanceledShown: true,
  countedViews: [],
};

export class TaskListApiFake implements TaskListApiInterface {
  readonly readRanges: TaskListRange[] = [];
  private readonly clients: Pick<
    AppClients,
    'labelApi' | 'dayAndTimeApi' | 'deviceTimeZone' | 'clock'
  > & {
    taskApi: TaskApiInterface;
  };

  constructor(clients: TaskListApiFake['clients']) {
    this.clients = clients;
  }

  async readTaskList(
    query: TaskListQuery,
    range: TaskListRange,
    signal: AbortSignal
  ): Promise<TaskListPage> {
    this.readRanges.push(range);
    const engineTasks = await this.readEngineTasks(signal);
    return toEngineTaskList(engineTasks, query, range);
  }

  async listPlacedTasks(query: TaskListQuery, signal: AbortSignal): Promise<PlacedTask[]> {
    const engineTasks = await this.readEngineTasks(signal);
    const { within, after, otherDays } = toListedTasks(engineTasks, query);
    return [...within, ...after, ...otherDays];
  }

  async listJoinRequests(
    manualViews: TaskView[],
    signal: AbortSignal
  ): Promise<ManualOrderRequest[]> {
    const engineTasks = await this.readEngineTasks(signal);
    return toJoinRequests(manualViews, toPickedInput(engineTasks, everyTask));
  }

  async listTaskTitles(signal: AbortSignal): Promise<TaskTitle[]> {
    const { tasks } = await this.readEngineTasks(signal);
    return tasks.map(({ id, title }) => ({ id, title }));
  }

  private async readEngineTasks(signal: AbortSignal): Promise<EngineTasks> {
    const { taskApi, labelApi, dayAndTimeApi, deviceTimeZone, clock } = this.clients;
    const [tasks, labels, dayAndTimeHistory] = await Promise.all([
      taskApi.listTasks(signal),
      labelApi.listLabels(signal),
      dayAndTimeApi.listDayAndTimeHistory(signal),
    ]);
    return {
      tasks,
      dayAndTimeHistory,
      labels,
      routineTaskIds: [],
      deviceTimeZone: deviceTimeZone.readTimeZone(),
      now: clock.now().toISOString(),
    };
  }
}
