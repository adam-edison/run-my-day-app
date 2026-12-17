import { onTestFinished, vi } from 'vitest';
import { createActor } from 'xstate';

import type {
  OutboxEntry,
  OutboxInterface,
  SendResult,
  SyncServerInterface,
} from '../../../src/sync/sync.domain';
import { createSyncMachine } from '../../../src/sync/sync.machine';

export class OutboxFake implements OutboxInterface {
  readonly refusals: { id: string; rejection: string }[] = [];
  private entries: OutboxEntry[];

  constructor(entries: OutboxEntry[]) {
    this.entries = [...entries];
  }

  get entryIds(): string[] {
    return this.entries.map(entry => entry.id);
  }

  queue(entry: OutboxEntry): void {
    this.entries.push(entry);
  }

  async readQueuedEntries(): Promise<OutboxEntry[]> {
    return [...this.entries];
  }

  async removeEntry({ id }: OutboxEntry): Promise<void> {
    this.entries = this.entries.filter(entry => entry.id !== id);
  }

  async refuseEntry(entry: OutboxEntry, rejection: string): Promise<void> {
    this.refusals.push({ id: entry.id, rejection });
    await this.removeEntry(entry);
  }
}

export function toTitleEntry(id: string, title: string): OutboxEntry {
  const request = { title, status: 'ready' as const, priority: 'none' as const, due: null };
  return { id, change: { type: 'createTask', request: { ...request, repeat: null } } };
}

export function createSyncServer(
  sendEntry: (entry: OutboxEntry) => Promise<SendResult>
): SyncServerInterface & { sentIds: string[]; refreshCount: number } {
  const server = {
    sentIds: [] as string[],
    refreshCount: 0,
    async sendEntry(entry: OutboxEntry): Promise<SendResult> {
      server.sentIds.push(entry.id);
      return sendEntry(entry);
    },
    async refresh(): Promise<void> {
      server.refreshCount += 1;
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

export function failOnceThenSend(): (entry: OutboxEntry) => Promise<SendResult> {
  const send = vi.fn<(entry: OutboxEntry) => Promise<SendResult>>();
  send.mockRejectedValueOnce(new Error('The server cannot be reached'));
  send.mockResolvedValue({ type: 'sent' });
  return send;
}
