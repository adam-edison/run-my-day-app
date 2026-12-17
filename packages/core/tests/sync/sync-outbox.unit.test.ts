import { afterEach, describe, expect, it, vi } from 'vitest';

import { toSyncState } from '../../src/sync/sync-state.helpers';
import {
  createSyncServer,
  failOnceThenSend,
  OutboxFake,
  startSync,
  toTitleEntry,
} from '../_fixtures/sync/sync-fakes';

afterEach(() => {
  vi.useRealTimers();
});

describe('sync outbox', () => {
  it('sends the entries in the order they were made', async () => {
    const outbox = new OutboxFake([
      toTitleEntry('a1b2c3d4-0000-4000-8000-000000000001', 'Call the bank'),
      toTitleEntry('a1b2c3d4-0000-4000-8000-000000000002', 'Water plants'),
      toTitleEntry('a1b2c3d4-0000-4000-8000-000000000003', 'Pay rent'),
    ]);
    const syncServer = createSyncServer(async () => ({ type: 'sent' }));

    const actor = startSync(outbox, syncServer);

    await vi.waitFor(() => expect(toSyncState(actor.getSnapshot()).phase).toBe('idle'));
    expect(syncServer.sentIds).toEqual([
      'a1b2c3d4-0000-4000-8000-000000000001',
      'a1b2c3d4-0000-4000-8000-000000000002',
      'a1b2c3d4-0000-4000-8000-000000000003',
    ]);
    expect(outbox.entryIds).toEqual([]);
  });

  it('keeps an entry the server could not receive and sends it again after one second', async () => {
    vi.useFakeTimers();
    const outbox = new OutboxFake([
      toTitleEntry('b1b2c3d4-0000-4000-8000-000000000001', 'Call the bank'),
      toTitleEntry('b1b2c3d4-0000-4000-8000-000000000002', 'Water plants'),
    ]);
    const syncServer = createSyncServer(failOnceThenSend());

    const actor = startSync(outbox, syncServer);
    await vi.advanceTimersByTimeAsync(0);
    const stateAfterFailure = toSyncState(actor.getSnapshot());
    const keptIds = outbox.entryIds;
    await vi.advanceTimersByTimeAsync(1000);

    expect(stateAfterFailure).toEqual({ phase: 'waiting', isOffline: true });
    expect(keptIds).toEqual([
      'b1b2c3d4-0000-4000-8000-000000000001',
      'b1b2c3d4-0000-4000-8000-000000000002',
    ]);
    expect(syncServer.sentIds).toEqual([
      'b1b2c3d4-0000-4000-8000-000000000001',
      'b1b2c3d4-0000-4000-8000-000000000001',
      'b1b2c3d4-0000-4000-8000-000000000002',
    ]);
    expect(toSyncState(actor.getSnapshot())).toEqual({ phase: 'idle', isOffline: false });
  });

  it('waits two seconds after a second failed send', async () => {
    vi.useFakeTimers();
    const outbox = new OutboxFake([
      toTitleEntry('c1b2c3d4-0000-4000-8000-000000000001', 'Call the bank'),
    ]);
    const syncServer = createSyncServer(async () => {
      throw new Error('The server cannot be reached');
    });

    startSync(outbox, syncServer);
    await vi.advanceTimersByTimeAsync(1000);
    const sendsAfterFirstWait = syncServer.sentIds.length;
    await vi.advanceTimersByTimeAsync(1999);
    const sendsBeforeSecondWaitEnds = syncServer.sentIds.length;
    await vi.advanceTimersByTimeAsync(1);

    expect([sendsAfterFirstWait, sendsBeforeSecondWaitEnds, syncServer.sentIds.length]).toEqual([
      2, 2, 3,
    ]);
  });

  it('sends a kept entry at once when the device is back online', async () => {
    vi.useFakeTimers();
    const outbox = new OutboxFake([
      toTitleEntry('d1b2c3d4-0000-4000-8000-000000000001', 'Call the bank'),
    ]);
    const syncServer = createSyncServer(failOnceThenSend());

    const actor = startSync(outbox, syncServer);
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'wentOnline' });
    await vi.advanceTimersByTimeAsync(0);

    expect(syncServer.sentIds).toEqual([
      'd1b2c3d4-0000-4000-8000-000000000001',
      'd1b2c3d4-0000-4000-8000-000000000001',
    ]);
    expect(outbox.entryIds).toEqual([]);
  });

  it('keeps the refusal of a refused entry and sends the entries after it', async () => {
    const outbox = new OutboxFake([
      toTitleEntry('e1b2c3d4-0000-4000-8000-000000000001', 'Call the bank'),
      toTitleEntry('e1b2c3d4-0000-4000-8000-000000000002', 'Water plants'),
    ]);
    const syncServer = createSyncServer(async ({ id }) =>
      id === 'e1b2c3d4-0000-4000-8000-000000000001'
        ? { type: 'refused', rejection: 'taskLocked' }
        : { type: 'sent' }
    );

    const actor = startSync(outbox, syncServer);

    await vi.waitFor(() => expect(toSyncState(actor.getSnapshot()).phase).toBe('idle'));
    expect(outbox.refusals).toEqual([
      { id: 'e1b2c3d4-0000-4000-8000-000000000001', rejection: 'taskLocked' },
    ]);
    expect(syncServer.sentIds).toEqual([
      'e1b2c3d4-0000-4000-8000-000000000001',
      'e1b2c3d4-0000-4000-8000-000000000002',
    ]);
  });

  it('loads the device copy from the server once the outbox is empty', async () => {
    const outbox = new OutboxFake([
      toTitleEntry('f1b2c3d4-0000-4000-8000-000000000001', 'Call the bank'),
    ]);
    const syncServer = createSyncServer(async () => ({ type: 'sent' }));

    const actor = startSync(outbox, syncServer);

    await vi.waitFor(() => expect(toSyncState(actor.getSnapshot()).phase).toBe('idle'));
    expect(syncServer.refreshCount).toBe(1);
  });

  it('sends a change made while nothing was waiting', async () => {
    const outbox = new OutboxFake([]);
    const syncServer = createSyncServer(async () => ({ type: 'sent' }));
    const actor = startSync(outbox, syncServer);
    await vi.waitFor(() => expect(toSyncState(actor.getSnapshot()).phase).toBe('idle'));

    outbox.queue(toTitleEntry('a2b2c3d4-0000-4000-8000-000000000001', 'Pay rent'));
    actor.send({ type: 'changeQueued' });

    await vi.waitFor(() => expect(outbox.entryIds).toEqual([]));
    expect(syncServer.sentIds).toEqual(['a2b2c3d4-0000-4000-8000-000000000001']);
  });

  it('keeps the entry without going offline when the server rejects the session, and sends it after signing in again', async () => {
    const outbox = new OutboxFake([
      toTitleEntry('f2b2c3d4-0000-4000-8000-000000000001', 'Call the bank'),
    ]);
    let isSignedIn = false;
    const syncServer = createSyncServer(async () =>
      isSignedIn ? { type: 'sent' } : { type: 'sessionRejected' }
    );

    const actor = startSync(outbox, syncServer);
    await vi.waitFor(() => expect(toSyncState(actor.getSnapshot()).phase).toBe('signedOut'));
    const stateWhileSignedOut = toSyncState(actor.getSnapshot());
    const keptIds = outbox.entryIds;
    isSignedIn = true;
    actor.send({ type: 'refreshRequested' });

    await vi.waitFor(() => expect(toSyncState(actor.getSnapshot()).phase).toBe('idle'));
    expect(stateWhileSignedOut).toEqual({ phase: 'signedOut', isOffline: false });
    expect(keptIds).toEqual(['f2b2c3d4-0000-4000-8000-000000000001']);
    expect(outbox.entryIds).toEqual([]);
  });
});
