import type { DeviceRuns, RunningDevice } from '@run-my-day/core/running-device';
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
  DeviceDataEvent,
  DeviceDataInterface,
  DeviceStoreInterface,
  RequestChange,
  ServerResult,
  SyncServerClientInput,
} from '../device-data.domain';
import type { DeviceServerApis } from '../device-server.domain';
import type { DeviceRunStoreInterface } from '../device-run.domain';

const SESSION_REJECTIONS = new Set(['unauthorized', 'forbidden']);

const OUTDATING_EVENTS = new Set<DeviceDataEvent>(['changeSent', 'changeNoticed']);

const SETTLED_REJECTIONS: Partial<Record<OutboxChange['type'], string[]>> = {
  markStepDone: ['alreadyDone'],
  createTaskView: ['notFound'],
  updateTaskView: ['notFound'],
  renameTaskView: ['notFound'],
  saveManualOrder: ['notFound'],
  addToManualOrder: ['notFound'],
  deleteTaskView: ['notFound'],
  updateLabel: ['notFound'],
  moveLabel: ['notFound', 'moveRefused'],
  deleteLabel: ['notFound'],
};

export class SyncServerClient implements SyncServerInterface {
  private readonly deviceData: DeviceDataInterface;
  private readonly serverApis: DeviceServerApis;
  private readonly clock: ClockClientInterface;
  private sharedRead: { store: DeviceStoreInterface; done: Promise<void> } | null = null;
  private startedReads = 0;
  private newestSavedRead = 0;

  constructor(input: SyncServerClientInput) {
    this.deviceData = input.deviceData;
    this.serverApis = input.serverApis;
    this.clock = input.clock;
  }

  async sendEntry(entry: OutboxEntry, signal: AbortSignal): Promise<SendResult> {
    const { change } = entry;
    const result =
      change.type === 'saveRunningDevice'
        ? await this.sendRuns(signal)
        : await sendChange(this.serverApis, { id: entry.id, change }, signal);

    const settled = SETTLED_REJECTIONS[change.type] ?? [];

    if (!('rejection' in result) || settled.includes(result.rejection)) {
      return { type: 'sent' };
    }

    if (SESSION_REJECTIONS.has(result.rejection)) {
      return { type: 'sessionRejected' };
    }

    return { type: 'refused', rejection: result.rejection };
  }

  async refreshRuns(signal: AbortSignal): Promise<DeviceRuns> {
    const { runs } = await this.deviceData.whenOpen();
    const runningDevice = await this.serverApis.runningDeviceApi.readRunningDevice(signal);
    const { runs: openRuns } = await this.deviceData.whenOpen();
    return openRuns === runs ? this.followServer(runs, runningDevice) : openRuns.readRuns();
  }

  async refresh(signal: AbortSignal): Promise<void> {
    const { store } = await this.deviceData.whenOpen();

    if (this.sharedRead?.store === store) {
      return this.sharedRead.done;
    }

    const stopSharing = () => {
      if (this.sharedRead === read) {
        this.sharedRead = null;
      }
    };
    const stopWatching = this.deviceData.subscribe(event => {
      if (OUTDATING_EVENTS.has(event)) {
        stopSharing();
      }
    });
    const done = this.replaceCopy(store, signal).finally(() => {
      stopWatching();
      stopSharing();
    });
    const read = { store, done };
    this.sharedRead = read;
    return done;
  }

  private async sendRuns(signal: AbortSignal): Promise<ServerResult> {
    const { runs } = await this.deviceData.whenOpen();
    const runningDevice = runs.readRunningDevice();
    return this.serverApis.runningDeviceApi.saveRunningDevice(runningDevice, signal);
  }

  private followServer(runs: DeviceRunStoreInterface, server: RunningDevice | null): DeviceRuns {
    const { isSaved, ...followed } = runs.followServer(server);

    if (isSaved) {
      this.deviceData.notify('runsChanged');
    }

    return followed;
  }

  private async replaceCopy(store: DeviceStoreInterface, signal: AbortSignal): Promise<void> {
    this.startedReads += 1;
    const readNumber = this.startedReads;
    let isChangeSent = false;
    const stopWatching = this.deviceData.subscribe(event => {
      isChangeSent ||= event === 'changeSent';
    });
    const read = this.serverApis.deviceCopyApi.readCopy(signal);
    const { runningDevice, ...copy } = await read.finally(stopWatching);
    const { store: openStore, runs } = await this.deviceData.whenOpen();

    if (openStore !== store) {
      return this.refresh(signal);
    }

    this.followServer(runs, runningDevice);

    if (isChangeSent || readNumber < this.newestSavedRead) {
      return;
    }

    const loadedAt = this.clock.now().toISOString();
    const replacement = store.replaceWithServerCopy({ ...copy, loadedAt });

    if (replacement === 'replaced') {
      this.newestSavedRead = readNumber;
      this.deviceData.notify('copyReplaced');
    }
  }
}

function sendChange(
  serverApis: DeviceServerApis,
  { id, change }: { id: string; change: RequestChange },
  signal: AbortSignal
): Promise<ServerResult> {
  const { taskApi, routineApi, taskViewApi, blockApi, labelApi } = serverApis;
  const { playlistApi, runLogApi, trackPlayApi, defaultSoundApi } = serverApis;
  const senders: ChangeSenders = {
    createTask: request => taskApi.createTask(request, signal),
    updateTask: request => taskApi.saveTask(request, signal),
    markStepDone: request => taskApi.markStepDone(request, signal),
    setStepReady: request => taskApi.setStepReady(request, signal),
    interruptStep: request => taskApi.interruptStep(request, signal),
    completeTask: request => taskApi.completeTask(request, signal),
    restoreProgress: request => taskApi.restoreProgress(request, signal),
    moveToNextDate: request => taskApi.moveToNextDate(request, signal),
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
    createPlaylist: request => playlistApi.createPlaylist(request, signal),
    updatePlaylist: request => playlistApi.savePlaylist(request, signal),
    archivePlaylist: request => playlistApi.archivePlaylist(request, signal),
    restorePlaylist: request => playlistApi.restorePlaylist(request, signal),
    createBlock: request => blockApi.createBlock(request, signal),
    updateBlock: request => blockApi.saveBlock(request, signal),
    archiveBlock: request => blockApi.archiveBlock(request, signal),
    restoreBlock: request => blockApi.restoreBlock(request, signal),
    createLabel: request => labelApi.createLabel(request, signal),
    updateLabel: request => labelApi.updateLabel(request, signal),
    moveLabel: request => labelApi.moveLabel(request, signal),
    deleteLabel: request => labelApi.deleteLabel(request, signal),
    recordRunStart: request => runLogApi.recordRunStart(request, signal),
    recordRunEnd: request => runLogApi.recordRunEnd(request, signal),
    recordPlay: request => trackPlayApi.recordPlay(request, signal),
    saveDefaultSound: request => defaultSoundApi.saveDefaultSound(request, signal),
  };
  const send = senders[change.type] as (request: RequestChange['request']) => Promise<ServerResult>;
  return send(isSentWithoutChangeId(change) ? change.request : { ...change.request, changeId: id });
}
