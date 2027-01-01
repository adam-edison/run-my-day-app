import type { DeviceRuns, RunningDevice } from '@run-my-day/core/running-device';
import {
  type CopyReplacement,
  type OutboxChange,
  type OutboxEntry,
  type SendResult,
  type SyncServerInterface,
} from '@run-my-day/core/sync';
import type { Task } from '@run-my-day/core/task';
import type { MarkStepDoneResult } from '@run-my-day/core/task-editor';

import type { ClockClientInterface } from '../../clock/clock.domain';
import type {
  DeviceDataInterface,
  DeviceStoreInterface,
  ServerResult,
  SyncServerClientInput,
} from '../device-data.domain';
import type { DeviceDataEvent } from '../device-data-event.domain';
import type { DeviceServerApis } from '../device-server.domain';
import type { DeviceRunStoreInterface } from '../device-run.domain';
import { sendChange } from '../send-change.helpers';

const SESSION_REJECTIONS = new Set(['unauthorized', 'forbidden']);

const OUTDATING_EVENTS = new Set<DeviceDataEvent>(['changeSent', 'changeNoticed']);

const RUN_RECORDS = new Set<OutboxChange['type']>(['recordRunStart', 'recordRunEnd']);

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
  renameOwnSound: ['notFound'],
};

export class SyncServerClient implements SyncServerInterface {
  private readonly deviceData: DeviceDataInterface;
  private readonly serverApis: DeviceServerApis;
  private readonly clock: ClockClientInterface;
  private sharedRead: { store: DeviceStoreInterface; done: Promise<CopyReplacement> } | null = null;
  private startedReads = 0;
  private newestSavedRead = 0;

  constructor(input: SyncServerClientInput) {
    this.deviceData = input.deviceData;
    this.serverApis = input.serverApis;
    this.clock = input.clock;
  }

  async sendEntry(entry: OutboxEntry, signal: AbortSignal): Promise<SendResult> {
    const { change } = entry;
    const { store } = await this.deviceData.whenOpen();
    const result =
      change.type === 'saveRunningDevice'
        ? await this.sendRuns(signal)
        : await sendChange(this.serverApis, { id: entry.id, change }, signal);

    if (change.type === 'markStepDone' && isTaskMarkedDone(result)) {
      return this.saveMarkedTask(store, result.task, entry.id);
    }

    const settled = SETTLED_REJECTIONS[change.type] ?? [];

    if (!('rejection' in result) || settled.includes(result.rejection)) {
      return { type: RUN_RECORDS.has(change.type) ? 'copyCurrent' : 'sent' };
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

  async refresh(signal: AbortSignal): Promise<CopyReplacement> {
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

  private async saveMarkedTask(
    store: DeviceStoreInterface,
    task: Task,
    entryId: string
  ): Promise<SendResult> {
    const { store: openStore } = await this.deviceData.whenOpen();

    if (openStore !== store) {
      return { type: 'sent' };
    }

    const replacement = store.saveServerTask(task, entryId);

    if (replacement === 'replaced') {
      this.deviceData.notify('copyReplaced', task.id);
    }

    return { type: replacement === 'keptForQueuedChanges' ? 'sent' : 'copyCurrent' };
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

  private async replaceCopy(
    store: DeviceStoreInterface,
    signal: AbortSignal
  ): Promise<CopyReplacement> {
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

    if (readNumber < this.newestSavedRead) {
      return 'replaced';
    }

    if (isChangeSent) {
      return 'keptForQueuedChanges';
    }

    const loadedAt = this.clock.now().toISOString();
    const replacement = store.replaceWithServerCopy({ ...copy, loadedAt });

    if (replacement === 'replaced') {
      this.newestSavedRead = readNumber;
      this.deviceData.notify('copyReplaced');
    }

    return replacement;
  }
}

function isTaskMarkedDone(
  result: ServerResult | MarkStepDoneResult
): result is Extract<MarkStepDoneResult, { type: 'markedDone' }> {
  return result.type === 'markedDone';
}
