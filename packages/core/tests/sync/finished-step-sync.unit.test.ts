import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { openIdleSync, toStepDoneEntry } from '../_fixtures/sync/sync-fakes';

const taskId = 'b1b2c3d4-0000-4000-8000-000000000001';
const stepId = 'c1b2c3d4-0000-4000-8000-000000000001';
const doneEntry = toStepDoneEntry('a1b2c3d4-0000-4000-8000-000000000001', taskId, stepId);
const nextEntry = toStepDoneEntry('a1b2c3d4-0000-4000-8000-000000000002', taskId, stepId);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the sync after a finished step', () => {
  it('does not read all tasks again when the device saved the task that the server answered', async () => {
    const { outbox, syncServer, actor } = await openIdleSync({ type: 'copyCurrent' });

    outbox.queue(doneEntry);
    actor.send({ type: 'changeQueued' });
    await vi.advanceTimersByTimeAsync(5000);

    expect(syncServer.sentIds).toEqual([doneEntry.id]);
    expect(outbox.entryIds).toEqual([]);
    expect(syncServer.refreshCount).toBe(1);
  });

  it('reads all tasks again when the server refuses the step', async () => {
    const { outbox, syncServer, actor } = await openIdleSync({
      type: 'refused',
      rejection: 'taskLocked',
    });

    outbox.queue(doneEntry);
    actor.send({ type: 'changeQueued' });
    await vi.advanceTimersByTimeAsync(5000);

    expect(syncServer.refreshCount).toBe(2);
  });

  it('reads all tasks again when another device changes something after the finished step', async () => {
    const { outbox, syncServer, actor } = await openIdleSync({ type: 'copyCurrent' });

    outbox.queue(doneEntry);
    actor.send({ type: 'changeQueued' });
    await vi.advanceTimersByTimeAsync(5000);
    actor.send({ type: 'changeNoticed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(syncServer.refreshCount).toBe(2);
  });

  it('reads all tasks after the finished step is sent, when you finished it during a read', async () => {
    const { outbox, syncServer, actor } = await openIdleSync({ type: 'copyCurrent' });
    const read = Promise.withResolvers<'keptForQueuedChanges'>();
    vi.spyOn(syncServer, 'refresh').mockReturnValueOnce(read.promise);

    actor.send({ type: 'changeNoticed' });
    await vi.advanceTimersByTimeAsync(0);
    outbox.queue(nextEntry);
    actor.send({ type: 'changeQueued' });
    read.resolve('keptForQueuedChanges');
    await vi.advanceTimersByTimeAsync(0);

    expect(syncServer.sentIds).toEqual([nextEntry.id]);
    expect(syncServer.refresh).toHaveBeenCalledTimes(2);
  });

  it('reads all tasks a second later when the device could not use a read and has nothing to send', async () => {
    const { syncServer, actor } = await openIdleSync({ type: 'copyCurrent' });
    const refresh = vi.spyOn(syncServer, 'refresh').mockResolvedValueOnce('keptForQueuedChanges');

    actor.send({ type: 'changeNoticed' });
    await vi.advanceTimersByTimeAsync(5000);

    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it('reads all tasks after a finished step that you made offline', async () => {
    const { outbox, syncServer, actor } = await openIdleSync({ type: 'copyCurrent' });
    const send = vi.spyOn(syncServer, 'sendEntry').mockRejectedValue(new Error('Offline'));
    outbox.queue(doneEntry);
    actor.send({ type: 'changeQueued' });
    await vi.advanceTimersByTimeAsync(100);
    const refreshesOffline = syncServer.refreshCount;
    send.mockRestore();

    actor.send({ type: 'wentOnline' });
    await vi.advanceTimersByTimeAsync(0);

    expect(refreshesOffline).toBe(1);
    expect(outbox.entryIds).toEqual([]);
    expect(syncServer.refreshCount).toBe(2);
  });
});
