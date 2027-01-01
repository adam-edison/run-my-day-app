import type { SkippedTask, SkippedTaskApiInterface } from '@run-my-day/core/skipped-task';
import type {
  TaskApiInterface,
  TaskListApiInterface,
  TaskListPage,
  TaskListQuery,
  TaskListRange,
  TaskTitle,
} from '@run-my-day/core/task-screen';
import { toDayAndTimeHistory, toUserDate } from '@run-my-day/core/day-and-time';
import { isLockedStatus } from '@run-my-day/core/task';
import type { ManualOrderRequest, PlacedTask, TaskView } from '@run-my-day/core/task-view';
import type { OpenTaskApiInterface, OpenTasks } from '@run-my-day/core/task-view-plan';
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

export class TaskListApiFake
  implements TaskListApiInterface, OpenTaskApiInterface, SkippedTaskApiInterface
{
  readonly readRanges: TaskListRange[] = [];
  private readonly clients: Pick<
    AppClients,
    'labelApi' | 'dayAndTimeApi' | 'deviceTimeZone' | 'clock'
  > & {
    taskApi: TaskApiInterface;
  };

  private readonly skippedTasks: SkippedTask[];

  constructor(clients: TaskListApiFake['clients'], skippedTasks: SkippedTask[] = []) {
    this.clients = clients;
    this.skippedTasks = skippedTasks;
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
    const { tooLong, within, after, notDue } = toListedTasks(engineTasks, query);
    return [...tooLong, ...within, ...after, ...notDue];
  }

  async listJoinRequests(
    manualViews: TaskView[],
    signal: AbortSignal
  ): Promise<ManualOrderRequest[]> {
    const engineTasks = await this.readEngineTasks(signal);
    return toJoinRequests(manualViews, toPickedInput(engineTasks, everyTask));
  }

  async readOpenTasks(signal: AbortSignal): Promise<OpenTasks> {
    const { deviceTimeZone, now, ...read } = await this.readEngineTasks(signal);
    const history = toDayAndTimeHistory(read.dayAndTimeHistory, deviceTimeZone);
    const tasks = read.tasks.filter(task => !isLockedStatus(task.status));
    return { ...read, tasks, today: toUserDate(history, now) };
  }

  async listTaskTitles(signal: AbortSignal): Promise<TaskTitle[]> {
    const { tasks } = await this.readEngineTasks(signal);
    return tasks.map(({ id, title }) => ({ id, title }));
  }

  listSkippedTasks(): Promise<SkippedTask[]> {
    return Promise.resolve(this.skippedTasks);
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
      skippedTasks: this.skippedTasks,
      deviceTimeZone: deviceTimeZone.readTimeZone(),
      now: clock.now().toISOString(),
    };
  }
}
