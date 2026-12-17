import type {
  OutboxChange,
  OutboxEntry,
  SendResult,
  SyncServerInterface,
} from '@run-my-day/core/sync';

import type { ClockClientInterface } from '../../clock/clock.domain';
import type {
  ChangeSenders,
  DeviceDataInterface,
  DeviceServerApis,
  ServerResult,
  SyncServerClientInput,
} from '../device-data.domain';

const RETRIED_REJECTIONS = new Set(['unauthorized', 'forbidden']);

const REPEATED_REJECTIONS: Partial<Record<OutboxChange['type'], string>> = {
  markStepDone: 'alreadyDone',
  deleteTask: 'notFound',
  deleteRoutine: 'notFound',
};

export class SyncServerClient implements SyncServerInterface {
  private readonly deviceData: DeviceDataInterface;
  private readonly serverApis: DeviceServerApis;
  private readonly clock: ClockClientInterface;

  constructor(input: SyncServerClientInput) {
    this.deviceData = input.deviceData;
    this.serverApis = input.serverApis;
    this.clock = input.clock;
  }

  async sendEntry(entry: OutboxEntry, signal: AbortSignal): Promise<SendResult> {
    const { change } = entry;
    const result = await sendChange(this.serverApis, entry, signal);

    if (!('rejection' in result) || REPEATED_REJECTIONS[change.type] === result.rejection) {
      return { type: 'sent' };
    }

    if (RETRIED_REJECTIONS.has(result.rejection)) {
      throw new Error(`The server did not accept the session: ${result.rejection}`);
    }

    return { type: 'refused', rejection: result.rejection };
  }

  async refresh(signal: AbortSignal): Promise<void> {
    const { taskApi, routineApi, dayAndTimeApi } = this.serverApis;
    let isChangeSent = false;
    const stopWatching = this.deviceData.subscribe(event => {
      isChangeSent ||= event === 'changeSent';
    });
    const lists = Promise.all([
      taskApi.listTasks(signal),
      routineApi.listRoutines(signal),
      dayAndTimeApi.listDayAndTimeHistory(signal),
    ]);
    const [tasks, routines, history] = await lists.finally(stopWatching);

    if (isChangeSent) {
      return;
    }

    const { store } = await this.deviceData.whenOpen();
    const loadedAt = this.clock.now().toISOString();
    const replacement = store.replaceWithServerCopy({ tasks, routines, history, loadedAt });

    if (replacement === 'replaced') {
      this.deviceData.notify('copyReplaced');
    }
  }
}

function sendChange(
  { taskApi, routineApi }: DeviceServerApis,
  { id, change }: OutboxEntry,
  signal: AbortSignal
): Promise<ServerResult> {
  const senders: ChangeSenders = {
    createTask: request => taskApi.createTask(request, signal),
    updateTask: request => taskApi.saveTask(request, signal),
    markStepDone: request => taskApi.markStepDone(request, signal),
    completeTask: request => taskApi.completeTask(request, signal),
    restoreProgress: request => taskApi.restoreProgress(request, signal),
    deleteTask: request => taskApi.deleteTask(request, signal),
    createRoutine: request => routineApi.createRoutine(request, signal),
    updateRoutine: request => routineApi.saveRoutine(request, signal),
    deleteRoutine: request => routineApi.deleteRoutine(request, signal),
  };
  const send = senders[change.type] as (request: OutboxChange['request']) => Promise<ServerResult>;
  const isCreation = change.type === 'createTask' || change.type === 'createRoutine';
  return send(isCreation ? change.request : { ...change.request, changeId: id });
}
