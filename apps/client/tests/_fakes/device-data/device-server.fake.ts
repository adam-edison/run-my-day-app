import type { Task } from '@run-my-day/core/task';
import type { TaskView } from '@run-my-day/core/task-view';

import type { DeviceServerApis } from '../../../src/device-data/device-data.domain';
import { SessionFake } from '../authentication/session.fake';
import { ConnectionEventsFake } from '../connection/connection-events.fake';
import { DayAndTimeApiFake } from '../day-and-time/day-and-time-api.fake';
import { IdClientFake } from '../id/id-client.fake';
import { RoutineApiFake } from '../routine/routine-api.fake';
import { TaskApiFake } from '../task/task-api.fake';
import { TaskViewServerFake } from '../task-view/task-view-server.fake';

interface DeviceServerContents {
  tasks?: Task[];
  taskViews?: TaskView[];
}

type ServerMethod = {
  [Api in keyof DeviceServerApis]: keyof DeviceServerApis[Api];
}[keyof DeviceServerApis];

const answerMilliseconds = 100;

export class DeviceServerFake {
  readonly session = new SessionFake('signed-in');
  readonly connectionEvents = new ConnectionEventsFake();
  readonly ids = new IdClientFake();
  readonly taskApi: TaskApiFake;
  readonly taskViewApi: TaskViewServerFake;
  readonly apis: DeviceServerApis;
  private readonly failing = new Set<string>();
  private readonly refusals = new Map<string, string>();
  private isSessionExpired = false;

  constructor({ tasks = [], taskViews = [] }: DeviceServerContents = {}) {
    this.taskApi = new TaskApiFake(tasks);
    this.taskViewApi = new TaskViewServerFake(taskViews);
    this.apis = {
      taskApi: this.toAnswering(this.taskApi),
      taskViewApi: this.toAnswering(this.taskViewApi),
      routineApi: this.toAnswering(new RoutineApiFake([], this.taskApi)),
      dayAndTimeApi: this.toAnswering(new DayAndTimeApiFake()),
      runLogApi: this.toAnswering({
        recordRunStart: async () => ({ type: 'recorded' }),
        recordRunEnd: async () => ({ type: 'recorded' }),
      }),
    };
  }

  fail(method: ServerMethod): void {
    this.failing.add(method);
  }

  refuse(method: ServerMethod, rejection: string): void {
    this.refusals.set(method, rejection);
  }

  accept(method: ServerMethod): void {
    this.failing.delete(method);
    this.refusals.delete(method);
  }

  expireSession(): void {
    this.isSessionExpired = true;
  }

  signIn(): void {
    this.isSessionExpired = false;
    this.session.publish('signed-in');
  }

  private toAnswering<Api extends object>(api: Api): Api {
    return new Proxy(api, {
      get: (target, name) => {
        const method = Reflect.get(target, name) as (...input: unknown[]) => Promise<unknown>;
        return (...input: unknown[]) =>
          this.answer(String(name), () => method.apply(target, input));
      },
    });
  }

  private async answer(method: string, send: () => Promise<unknown>): Promise<unknown> {
    await new Promise(resolve => setTimeout(resolve, answerMilliseconds));

    if (!this.connectionEvents.isOnline() || this.failing.has(method)) {
      throw new Error('The server did not answer');
    }

    if (this.isSessionExpired) {
      this.session.publish('signed-out');
      return toExpiredAnswer(method);
    }

    const rejection = this.refusals.get(method);
    return rejection === undefined ? send() : { type: 'rejected', rejection };
  }
}

function toExpiredAnswer(method: string): unknown {
  if (method.startsWith('list')) {
    throw new Error('The session expired');
  }

  return { type: 'rejected', rejection: 'unauthorized' };
}
