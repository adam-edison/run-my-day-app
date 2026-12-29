import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { OutboxEntry } from '../../src/sync/sync.domain';
import {
  createSyncServer,
  failOnceThenSend,
  OutboxFake,
  startSync,
  toTitleEntry,
} from '../_fixtures/sync/sync-fakes';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

const savedRunsEntry: OutboxEntry = {
  id: 'a1b2c3d4-0000-4000-8000-000000000009',
  change: {
    type: 'saveRunningDevice',
    request: { deviceId: 'd1b2c3d4-0000-4000-8000-000000000001' },
  },
};

describe('the runs in the sync', () => {
  it('reads the runs, and not the whole copy, after this device saved its runs', async () => {
    const outbox = new OutboxFake([]);
    const syncServer = createSyncServer(async () => ({ type: 'sent' }));
    const actor = startSync(outbox, syncServer);
    await vi.advanceTimersByTimeAsync(2000);

    outbox.queue(savedRunsEntry);
    actor.send({ type: 'changeQueued' });
    await vi.advanceTimersByTimeAsync(2000);

    expect(syncServer.sentIds).toEqual(['a1b2c3d4-0000-4000-8000-000000000009']);
    expect(syncServer.runsRefreshCount).toBe(1);
    expect(syncServer.refreshCount).toBe(1);
  });

  it('reads the runs, and not the whole copy, after another device saved its runs', async () => {
    const syncServer = createSyncServer(async () => ({ type: 'sent' }));
    const actor = startSync(new OutboxFake([]), syncServer);
    await vi.advanceTimersByTimeAsync(2000);

    actor.send({ type: 'runsNoticed' });
    await vi.advanceTimersByTimeAsync(2000);

    expect(syncServer.runsRefreshCount).toBe(1);
    expect(syncServer.refreshCount).toBe(1);
  });

  it('reads both when a changed task waits with the runs', async () => {
    const outbox = new OutboxFake([]);
    const syncServer = createSyncServer(async () => ({ type: 'sent' }));
    const actor = startSync(outbox, syncServer);
    await vi.advanceTimersByTimeAsync(2000);

    outbox.queue(savedRunsEntry);
    outbox.queue(toTitleEntry('a1b2c3d4-0000-4000-8000-000000000001', 'Call the bank'));
    actor.send({ type: 'changeQueued' });
    await vi.advanceTimersByTimeAsync(2000);

    expect(syncServer.runsRefreshCount).toBe(1);
    expect(syncServer.refreshCount).toBe(2);
  });

  it('reads the whole copy, and not the runs, after another device changed a task', async () => {
    const syncServer = createSyncServer(async () => ({ type: 'sent' }));
    const actor = startSync(new OutboxFake([]), syncServer);
    await vi.advanceTimersByTimeAsync(2000);

    actor.send({ type: 'changeNoticed' });
    await vi.advanceTimersByTimeAsync(2000);

    expect(syncServer.runsRefreshCount).toBe(0);
    expect(syncServer.refreshCount).toBe(2);
  });

  it('keeps the save of the runs after a server error, and sends it again', async () => {
    const outbox = new OutboxFake([savedRunsEntry]);
    const syncServer = createSyncServer(failOnceThenSend());
    startSync(outbox, syncServer);
    await vi.advanceTimersByTimeAsync(0);
    const waiting = outbox.entryIds;

    await vi.advanceTimersByTimeAsync(10_000);

    expect(waiting).toEqual(['a1b2c3d4-0000-4000-8000-000000000009']);
    expect(outbox.entryIds).toEqual([]);
    expect(syncServer.sentIds).toHaveLength(2);
  });
});
