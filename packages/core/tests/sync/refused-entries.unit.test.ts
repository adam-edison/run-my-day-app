import { describe, expect, it, vi } from 'vitest';

import { toSyncState } from '../../src/sync/sync-state.helpers';
import {
  createSyncServer,
  OutboxFake,
  startSync,
  toStepDoneEntry,
  toTaskSaveEntry,
} from '../_fixtures/sync/sync-fakes';

describe('refused device changes', () => {
  it('keeps a refused save, sends the changes after it, and replaces it with a newer accepted save', async () => {
    const vitamins = '1a2b3c4d-0000-4000-8000-000000000001';
    const payRent = '1a2b3c4d-0000-4000-8000-000000000002';
    const oneTime = '1a2b3c4d-0000-4000-8000-000000000011';
    const rename = '1a2b3c4d-0000-4000-8000-000000000012';
    const fiveTimes = '1a2b3c4d-0000-4000-8000-000000000013';
    const outbox = new OutboxFake([
      toTaskSaveEntry(oneTime, vitamins, 'Vitamins'),
      toTaskSaveEntry(rename, payRent, 'Pay March rent'),
    ]);
    const syncServer = createSyncServer(async ({ id }) =>
      id === oneTime ? { type: 'refused', rejection: 'endCountBelowCompletions' } : { type: 'sent' }
    );

    const actor = startSync(outbox, syncServer);
    await vi.waitFor(() => expect(toSyncState(actor.getSnapshot()).phase).toBe('idle'));
    const refusalsAfterFirstSend = outbox.readRefusals(vitamins);
    const keptAfterFirstSend = outbox.entryIds;
    outbox.queue(toTaskSaveEntry(fiveTimes, vitamins, 'Vitamins'));
    actor.send({ type: 'changeQueued' });
    await vi.waitFor(() => expect(outbox.entryIds).toEqual([]));

    expect(refusalsAfterFirstSend).toEqual(['endCountBelowCompletions']);
    expect(keptAfterFirstSend).toEqual([oneTime]);
    expect(syncServer.sentIds).toEqual([oneTime, rename, oneTime, fiveTimes]);
    expect(outbox.readRefusals(vitamins)).toEqual([]);
  });

  it('sends a refused step done again when its task changes, and keeps it refused after the rename is accepted', async () => {
    const cleaning = '2a2b3c4d-0000-4000-8000-000000000001';
    const floor = '2a2b3c4d-0000-4000-8000-000000000002';
    const stepDone = '2a2b3c4d-0000-4000-8000-000000000011';
    const rename = '2a2b3c4d-0000-4000-8000-000000000012';
    const outbox = new OutboxFake([toStepDoneEntry(stepDone, cleaning, floor)]);
    const syncServer = createSyncServer(async ({ id }) =>
      id === stepDone ? { type: 'refused', rejection: 'notFound' } : { type: 'sent' }
    );

    const actor = startSync(outbox, syncServer);
    await vi.waitFor(() => expect(outbox.refusals).toHaveLength(1));
    outbox.queue(toTaskSaveEntry(rename, cleaning, 'Clean kitchen'));
    actor.send({ type: 'changeQueued' });
    await vi.waitFor(() => expect(syncServer.sentIds).toHaveLength(3));
    await vi.waitFor(() => expect(outbox.entryIds).toEqual([stepDone]));

    expect(syncServer.sentIds).toEqual([stepDone, stepDone, rename]);
    expect(outbox.readRefusals(cleaning)).toEqual(['notFound']);
  });

  it('sends a refused save again when the device starts a new app version', async () => {
    const vitamins = '3a2b3c4d-0000-4000-8000-000000000001';
    const oneTime = '3a2b3c4d-0000-4000-8000-000000000011';
    const outbox = new OutboxFake([toTaskSaveEntry(oneTime, vitamins, 'Vitamins')]);
    const refusingServer = createSyncServer(async () => ({
      type: 'refused',
      rejection: 'endCountBelowCompletions',
    }));
    const firstActor = startSync(outbox, refusingServer);
    await vi.waitFor(() => expect(outbox.refusals).toHaveLength(1));
    firstActor.stop();
    const fixedServer = createSyncServer(async () => ({ type: 'sent' }));

    outbox.startNewVersion();
    startSync(outbox, fixedServer);
    await vi.waitFor(() => expect(outbox.entryIds).toEqual([]));

    expect(fixedServer.sentIds).toEqual([oneTime]);
    expect(outbox.readRefusals(vitamins)).toEqual([]);
  });
});
