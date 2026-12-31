import { onTestFinished, vi } from 'vitest';
import { createActor } from 'xstate';

import { toAcceptance } from '../../../src/sync/accepted-save.helpers';
import {
  findAllRefusedEntryIds,
  findItemRefusals,
  findRefusedEntryIds,
  findUndoneRefusalIds,
  toItemId,
  toSendableEntries,
} from '../../../src/sync/refused-entries.helpers';
import type {
  CopyReplacement,
  OutboxEntry,
  OutboxInterface,
  SendResult,
  StoredOutboxEntry,
  SyncServerInterface,
} from '../../../src/sync/sync.domain';
import { createSyncMachine } from '../../../src/sync/sync.machine';
import type { DeviceRuns } from '../../../src/running-device/running-device.domain';
import type { StepChanges } from '../../../src/task/step-changes.domain';

const eventMemory = { blocks: [], toldEventIds: [] };

export class OutboxFake implements OutboxInterface {
  private entries: StoredOutboxEntry[];

  constructor(entries: OutboxEntry[]) {
    this.entries = entries.map(entry => ({ ...entry, refusal: null }));
  }

  get entryIds(): string[] {
    return this.entries.map(entry => entry.id);
  }

  get refusals(): { id: string; rejection: string }[] {
    return this.entries.flatMap(({ id, refusal }) =>
      refusal === null ? [] : [{ id, rejection: refusal }]
    );
  }

  queue(entry: OutboxEntry): void {
    const requeued = findRefusedEntryIds(this.entries, toItemId(entry));
    this.entries = this.entries.map(stored =>
      requeued.includes(stored.id) ? { ...stored, refusal: null } : stored
    );
    this.entries.push({ ...entry, refusal: null });
  }

  startNewVersion(): void {
    const requeued = findAllRefusedEntryIds(this.entries);
    this.entries = this.entries.map(stored =>
      requeued.includes(stored.id) ? { ...stored, refusal: null } : stored
    );
  }

  readRefusals(itemId: string): string[] {
    return findItemRefusals(this.entries, itemId);
  }

  async readQueuedEntries(): Promise<OutboxEntry[]> {
    return toSendableEntries(this.entries);
  }

  async removeEntry(entry: OutboxEntry): Promise<void> {
    const { removedIds, shortened, requeuedIds } = toAcceptance(this.entries, entry);
    const left = this.entries.filter(stored => !removedIds.includes(stored.id));
    this.entries = left.map(stored => {
      const kept = shortened.find(({ id }) => id === stored.id) ?? stored;
      const refusal = requeuedIds.includes(stored.id) ? null : stored.refusal;
      return { ...stored, ...kept, refusal };
    });
  }

  async refuseEntry(entry: OutboxEntry, rejection: string): Promise<void> {
    const undoneIds = findUndoneRefusalIds(this.entries, entry);
    const left = this.entries.filter(stored => !undoneIds.includes(stored.id));
    this.entries = left.map(stored =>
      stored.id === entry.id ? { ...stored, refusal: rejection } : stored
    );
  }
}

export function toTitleEntry(id: string, title: string): OutboxEntry {
  const labels = { categoryId: null, tagIds: [] };
  const request = {
    ...labels,
    title,
    status: 'ready' as const,
    priority: 'none' as const,
    due: null,
  };
  return { id, change: { type: 'createTask', request: { ...request, repeat: null } } };
}

export function createSyncServer(
  sendEntry: (entry: OutboxEntry) => Promise<SendResult>
): SyncServerInterface & { sentIds: string[]; refreshCount: number; runsRefreshCount: number } {
  const server = {
    sentIds: [] as string[],
    refreshCount: 0,
    runsRefreshCount: 0,
    async sendEntry(entry: OutboxEntry): Promise<SendResult> {
      server.sentIds.push(entry.id);
      return sendEntry(entry);
    },
    async refreshRuns(): Promise<DeviceRuns> {
      server.runsRefreshCount += 1;
      return { runs: [], background: [], eventMemory, elsewhere: null };
    },
    async refresh(): Promise<CopyReplacement> {
      server.refreshCount += 1;
      return 'replaced';
    },
  };
  return server;
}

export function startSync(outbox: OutboxInterface, syncServer: SyncServerInterface) {
  const actor = createActor(createSyncMachine({ outbox, syncServer }));
  actor.start();
  onTestFinished(() => {
    actor.stop();
  });
  return actor;
}

export async function openIdleSync(result: SendResult) {
  const outbox = new OutboxFake([]);
  const syncServer = createSyncServer(async () => result);
  const actor = startSync(outbox, syncServer);
  await vi.advanceTimersByTimeAsync(2000);
  return { outbox, syncServer, actor };
}

export function failOnceThenSend(): (entry: OutboxEntry) => Promise<SendResult> {
  const send = vi.fn<(entry: OutboxEntry) => Promise<SendResult>>();
  send.mockRejectedValueOnce(new Error('The server cannot be reached'));
  send.mockResolvedValue({ type: 'sent' });
  return send;
}

export function toTaskSaveEntry(id: string, taskId: string, title: string): OutboxEntry {
  const request = {
    id: taskId,
    title,
    priority: 'none' as const,
    notes: '',
    groups: [],
    steps: [],
  };
  const fields = { due: null, repeat: null, editEventId: null };
  return { id, change: { type: 'updateTask', request: { ...request, ...fields } } };
}

export function toStepDoneEntry(id: string, taskId: string, stepId: string): OutboxEntry {
  const request = { id: taskId, stepId, timeSpentSeconds: 300 };
  return { id, change: { type: 'markStepDone', request } };
}

export function toStepsSave(
  taskId: string,
  changes: Partial<StepChanges['steps']>,
  order?: StepChanges['order']
): OutboxEntry['change'] {
  const noChanges = { added: [], changed: [], deletedIds: [] };
  const stepChanges = { groups: noChanges, steps: { ...noChanges, ...changes }, order };
  return { type: 'updateTask', request: { id: taskId, stepChanges, editEventId: null } };
}
