import { describe, expect, it, vi } from 'vitest';

import { type OutboxEntry, type StoredOutboxEntry, toAcceptance } from '../../src/sync/sync';
import { createSyncServer, OutboxFake, startSync } from '../_fixtures/sync/sync-fakes';

const vitamins = '5a2b3c4d-0000-4000-8000-000000000001';
const older = '5a2b3c4d-0000-4000-8000-000000000011';
const newer = '5a2b3c4d-0000-4000-8000-000000000012';
const newest = '5a2b3c4d-0000-4000-8000-000000000013';

describe('refused date changes after a newer change of the same task', () => {
  it('drops the postpone change of a refused save together with its due date', () => {
    const due = { date: '2026-12-17', time: null, isOptional: false };
    const details = { id: vitamins, editEventId: null };
    const accepted: OutboxEntry = {
      id: newer,
      change: { type: 'updateTask', request: { ...details, due } },
    };
    const refused: StoredOutboxEntry = {
      id: older,
      refusal: 'other',
      change: {
        type: 'updateTask',
        request: { ...details, due, notes: 'With food', postponeChange: 1 },
      },
    };

    const result = toAcceptance([refused, { ...accepted, refusal: null }], accepted);

    expect(result.shortened).toEqual([
      {
        id: older,
        change: { type: 'updateTask', request: { ...details, notes: 'With food' } },
      },
    ]);
  });

  it('drops a refused "Next date" when a newer due date is accepted, and keeps it when a rename is accepted', () => {
    const details = { id: vitamins, editEventId: null };
    const due = { date: '2026-12-20', time: null, isOptional: false };
    const refused: StoredOutboxEntry = {
      id: older,
      refusal: 'repeatDoesNotFit',
      change: { type: 'moveToNextDate', request: { id: vitamins, dueDate: '2026-12-17' } },
    };
    const newDate: OutboxEntry = {
      id: newer,
      change: { type: 'updateTask', request: { ...details, due } },
    };
    const rename: OutboxEntry = {
      id: newer,
      change: { type: 'updateTask', request: { ...details, title: 'Vitamin D' } },
    };

    const afterDate = toAcceptance([refused, { ...newDate, refusal: null }], newDate);
    const afterRename = toAcceptance([refused, { ...rename, refusal: null }], rename);

    expect(afterDate).toEqual({ removedIds: [newer, older], shortened: [], requeuedIds: [] });
    expect(afterRename).toEqual({ removedIds: [newer], shortened: [], requeuedIds: [older] });
  });

  it('keeps only the title of a refused save when a newer "Next date" is accepted', () => {
    const due = { date: '2026-12-20', time: null, isOptional: false };
    const details = { id: vitamins, editEventId: null };
    const refused: StoredOutboxEntry = {
      id: older,
      refusal: 'other',
      change: {
        type: 'updateTask',
        request: { ...details, title: 'Vitamin D', due, postponeChange: 1 },
      },
    };
    const accepted: OutboxEntry = {
      id: newer,
      change: { type: 'moveToNextDate', request: { id: vitamins, dueDate: '2026-12-21' } },
    };

    const result = toAcceptance([refused, { ...accepted, refusal: null }], accepted);

    expect(result.shortened).toEqual([
      {
        id: older,
        change: { type: 'updateTask', request: { ...details, title: 'Vitamin D' } },
      },
    ]);
  });

  it('forgets a refused date move together with its undo, so a later rename does not send it again', async () => {
    const due = { date: '2026-12-17', time: null, isOptional: false };
    const details = { id: vitamins, editEventId: null };
    const outbox = new OutboxFake([
      { id: older, change: { type: 'updateTask', request: { ...details, due } } },
      {
        id: newer,
        change: { type: 'undoCompletion', request: { id: vitamins, completionId: older } },
      },
    ]);
    const syncServer = createSyncServer(async ({ id }) => {
      const rejection = id === older ? 'repeatDoesNotFit' : 'undoOutdated';
      return id === newest ? { type: 'sent' } : { type: 'refused', rejection };
    });

    const actor = startSync(outbox, syncServer);
    await vi.waitFor(() => expect(outbox.entryIds).toEqual([]));
    outbox.queue({
      id: newest,
      change: { type: 'updateTask', request: { ...details, title: 'Vitamin D' } },
    });
    actor.send({ type: 'changeQueued' });
    await vi.waitFor(() => expect(outbox.entryIds).toEqual([]));

    expect(syncServer.sentIds).toEqual([older, newer, newest]);
  });
});
