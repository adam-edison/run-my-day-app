import {
  isSentWithoutChangeId,
  type OutboxChange,
  type OutboxEntry,
  type SendResult,
  type SyncServerInterface,
} from '@run-my-day/core/sync';

import type { ClockClientInterface } from '../../clock/clock.domain';
import type {
  ChangeSenders,
  DeviceDataInterface,
  DeviceServerApis,
  ServerResult,
  SyncServerClientInput,
} from '../device-data.domain';

const SESSION_REJECTIONS = new Set(['unauthorized', 'forbidden']);

const SETTLED_REJECTIONS: Partial<Record<OutboxChange['type'], string>> = {
  markStepDone: 'alreadyDone',
  createTaskView: 'notFound',
  updateTaskView: 'notFound',
  renameTaskView: 'notFound',
  saveManualOrder: 'notFound',
  addToManualOrder: 'notFound',
  deleteTaskView: 'notFound',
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

    if (!('rejection' in result) || SETTLED_REJECTIONS[change.type] === result.rejection) {
      return { type: 'sent' };
    }

    if (SESSION_REJECTIONS.has(result.rejection)) {
      return { type: 'sessionRejected' };
    }

    return { type: 'refused', rejection: result.rejection };
  }

  async refresh(signal: AbortSignal): Promise<void> {
    const { taskApi, routineApi, taskViewApi, dayAndTimeApi } = this.serverApis;
    let isChangeSent = false;
    const stopWatching = this.deviceData.subscribe(event => {
      isChangeSent ||= event === 'changeSent';
    });
    const lists = Promise.all([
      taskApi.listTasks(signal),
      routineApi.listRoutines(signal),
      taskViewApi.listTaskViews(signal),
      dayAndTimeApi.listDayAndTimeHistory(signal),
    ]);
    const [tasks, routines, taskViews, history] = await lists.finally(stopWatching);

    if (isChangeSent) {
      return;
    }

    const { store } = await this.deviceData.whenOpen();
    const loadedAt = this.clock.now().toISOString();
    const copy = { tasks, routines, taskViews, history, loadedAt };
    const replacement = store.replaceWithServerCopy(copy);

    if (replacement === 'replaced') {
      this.deviceData.notify('copyReplaced');
    }
  }
}

function sendChange(
  { taskApi, routineApi, taskViewApi, runLogApi }: DeviceServerApis,
  { id, change }: OutboxEntry,
  signal: AbortSignal
): Promise<ServerResult> {
  const senders: ChangeSenders = {
    createTask: request => taskApi.createTask(request, signal),
    updateTask: request => taskApi.saveTask(request, signal),
    markStepDone: request => taskApi.markStepDone(request, signal),
    completeTask: request => taskApi.completeTask(request, signal),
    restoreProgress: request => taskApi.restoreProgress(request, signal),
    undoCompletion: request => taskApi.undoCompletion(request, signal),
    createRoutine: request => routineApi.createRoutine(request, signal),
    updateRoutine: request => routineApi.saveRoutine(request, signal),
    archiveRoutine: request => routineApi.archiveRoutine(request, signal),
    restoreRoutine: request => routineApi.restoreRoutine(request, signal),
    createTaskView: request => taskViewApi.createTaskView(request, signal),
    updateTaskView: request => taskViewApi.updateTaskView(request, signal),
    renameTaskView: request => taskViewApi.renameTaskView(request, signal),
    saveManualOrder: request => taskViewApi.saveManualOrder(request, signal),
    addToManualOrder: request => taskViewApi.addToManualOrder(request, signal),
    deleteTaskView: request => taskViewApi.deleteTaskView(request, signal),
    recordRunStart: request => runLogApi.recordRunStart(request, signal),
    recordRunEnd: request => runLogApi.recordRunEnd(request, signal),
  };
  const send = senders[change.type] as (request: OutboxChange['request']) => Promise<ServerResult>;
  return send(isSentWithoutChangeId(change) ? change.request : { ...change.request, changeId: id });
}
