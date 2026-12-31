import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createSyncServer,
  OutboxFake,
  startSync,
  toTitleEntry,
} from '../_fixtures/sync/sync-fakes';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('refreshes after a change on another device', () => {
  it('refreshes at once when nothing else is going on', async () => {
    const syncServer = createSyncServer(async () => ({ type: 'sent' }));
    const actor = startSync(new OutboxFake([]), syncServer);
    await vi.advanceTimersByTimeAsync(5000);

    actor.send({ type: 'changeNoticed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(syncServer.refreshCount).toBe(2);
  });

  it('refreshes once more after a change that arrives during a refresh', async () => {
    const syncServer = createSyncServer(async () => ({ type: 'sent' }));
    const answerAfterHalfASecond = new Promise<'replaced'>(resolve =>
      setTimeout(() => resolve('replaced'), 500)
    );
    const refresh = vi.spyOn(syncServer, 'refresh').mockReturnValueOnce(answerAfterHalfASecond);
    const actor = startSync(new OutboxFake([]), syncServer);
    await vi.advanceTimersByTimeAsync(0);

    actor.send({ type: 'changeNoticed' });
    await vi.advanceTimersByTimeAsync(5000);

    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it('refreshes at most once a second during a row of changes', async () => {
    const syncServer = createSyncServer(async () => ({ type: 'sent' }));
    const actor = startSync(new OutboxFake([]), syncServer);
    await vi.advanceTimersByTimeAsync(0);

    for (let count = 0; count < 5; count += 1) {
      actor.send({ type: 'changeNoticed' });
      await vi.advanceTimersByTimeAsync(100);
    }

    expect(syncServer.refreshCount).toBe(1);

    await vi.advanceTimersByTimeAsync(5000);

    expect(syncServer.refreshCount).toBe(2);
  });

  it('tries again a second after a change that arrives during the 8 seconds before the next try', async () => {
    const outbox = new OutboxFake([
      toTitleEntry('a1b2c3d4-0000-4000-8000-000000000001', 'Call the bank'),
    ]);
    const syncServer = createSyncServer(async () => {
      throw new Error('The server cannot be reached');
    });
    const actor = startSync(outbox, syncServer);
    await vi.advanceTimersByTimeAsync(7000);
    const triesBefore = syncServer.sentIds.length;

    actor.send({ type: 'changeNoticed' });
    await vi.advanceTimersByTimeAsync(999);
    const triesDuringTheSecond = syncServer.sentIds.length;
    await vi.advanceTimersByTimeAsync(1);

    expect([triesBefore, triesDuringTheSecond, syncServer.sentIds.length]).toEqual([4, 4, 5]);
  });

  it('sends a waiting change of this device first, and refreshes after it', async () => {
    const outbox = new OutboxFake([]);
    const order: string[] = [];
    const syncServer = createSyncServer(async () => {
      order.push('sent');
      return { type: 'sent' };
    });
    const actor = startSync(outbox, syncServer);
    await vi.advanceTimersByTimeAsync(5000);
    vi.spyOn(syncServer, 'refresh').mockImplementation(async () => {
      order.push('refreshed');
      return 'replaced';
    });

    outbox.queue(toTitleEntry('b1b2c3d4-0000-4000-8000-000000000001', 'Pay rent'));
    actor.send({ type: 'changeNoticed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(order).toEqual(['sent', 'refreshed']);
  });

  it('sends a change of this device at once during the second after a refresh', async () => {
    const outbox = new OutboxFake([]);
    const syncServer = createSyncServer(async () => ({ type: 'sent' }));
    const actor = startSync(outbox, syncServer);
    await vi.advanceTimersByTimeAsync(0);

    const entry = toTitleEntry('a1b2c3d4-0000-4000-8000-000000000001', 'Call the bank');
    outbox.queue(entry);
    actor.send({ type: 'changeQueued' });
    await vi.advanceTimersByTimeAsync(0);

    expect(syncServer.sentIds).toEqual(['a1b2c3d4-0000-4000-8000-000000000001']);
  });
});
