import { describe, expect, it, vi } from 'vitest';

import { type OutboxEntry, type StoredOutboxEntry, toAcceptance } from '../../src/sync/sync';
import { createSyncServer, OutboxFake, startSync, toStepsSave } from '../_fixtures/sync/sync-fakes';

const vitamins = '5a2b3c4d-0000-4000-8000-000000000001';
const older = '5a2b3c4d-0000-4000-8000-000000000011';
const newer = '5a2b3c4d-0000-4000-8000-000000000012';
const newest = '5a2b3c4d-0000-4000-8000-000000000013';
const pill = '5a2b3c4d-0000-4000-8000-000000000021';
const water = '5a2b3c4d-0000-4000-8000-000000000022';

describe('refused saves after a newer save of the same item is accepted', () => {
  it('keeps the refused count of "Vitamins" after a rename is accepted, until a new count is accepted', async () => {
    const rule = { frequency: 'daily' as const, interval: 1, skipWeekends: false };
    const base = { type: 'dueDates' as const, ifMissed: 'oweAll' as const, rule };
    const once = { ...base, ends: { type: 'afterCount' as const, count: 1, completedCount: 1 } };
    const fiveTimes = { ...once, ends: { ...once.ends, count: 5 } };
    const details = { id: vitamins, editEventId: null };
    const outbox = new OutboxFake([
      { id: older, change: { type: 'updateTask', request: { ...details, repeat: once } } },
    ]);
    const syncServer = createSyncServer(async ({ id }) =>
      id === older ? { type: 'refused', rejection: 'endCountBelowCompletions' } : { type: 'sent' }
    );

    const actor = startSync(outbox, syncServer);
    await vi.waitFor(() => expect(outbox.refusals).toHaveLength(1));
    outbox.queue({
      id: newer,
      change: { type: 'updateTask', request: { ...details, title: 'Vitamin D' } },
    });
    actor.send({ type: 'changeQueued' });
    await vi.waitFor(() => expect(syncServer.sentIds).toEqual([older, older, newer, older]));
    await vi.waitFor(() => expect(outbox.refusals).toHaveLength(1));
    expect(outbox.entryIds).toEqual([older]);
    const refusalsAfterRename = outbox.readRefusals(vitamins);
    outbox.queue({
      id: newest,
      change: { type: 'updateTask', request: { ...details, repeat: fiveTimes } },
    });
    actor.send({ type: 'changeQueued' });
    await vi.waitFor(() => expect(outbox.entryIds).toEqual([]));

    expect(refusalsAfterRename).toEqual(['endCountBelowCompletions']);
    expect(outbox.readRefusals(vitamins)).toEqual([]);
  });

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

  it('keeps only the notes of a refused save when its title is accepted from a newer save', () => {
    const accepted: OutboxEntry = {
      id: newer,
      change: {
        type: 'updateTask',
        request: { id: vitamins, title: 'Vitamin D', editEventId: null },
      },
    };
    const refused: StoredOutboxEntry = {
      id: older,
      refusal: 'other',
      change: {
        type: 'updateTask',
        request: { id: vitamins, title: 'Vitamins', notes: 'With food', editEventId: null },
      },
    };

    const result = toAcceptance([refused, { ...accepted, refusal: null }], accepted);

    expect(result).toEqual({
      removedIds: [newer],
      requeuedIds: [older],
      shortened: [
        {
          id: older,
          change: {
            type: 'updateTask',
            request: { id: vitamins, notes: 'With food', editEventId: null },
          },
        },
      ],
    });
  });

  it('keeps the refused rename of the step "Water" when a new length of the step "Pill" is accepted', () => {
    const accepted: OutboxEntry = {
      id: newer,
      change: toStepsSave(vitamins, { changed: [{ id: pill, estimateSeconds: 60 }] }),
    };
    const refused: StoredOutboxEntry = {
      id: older,
      refusal: 'other',
      change: toStepsSave(vitamins, {
        changed: [
          { id: pill, estimateSeconds: 90 },
          { id: water, title: 'Drink water' },
        ],
      }),
    };

    const result = toAcceptance([refused, { ...accepted, refusal: null }], accepted);

    expect(result.shortened).toEqual([
      {
        id: older,
        change: toStepsSave(vitamins, { changed: [{ id: water, title: 'Drink water' }] }),
      },
    ]);
  });

  it('adds the accepted new name to a step whose own save was refused', () => {
    const step = {
      id: pill,
      title: 'Pill',
      estimateSeconds: 60,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
    };
    const order = { ids: [water, pill], isReordered: false };
    const accepted: OutboxEntry = {
      id: newer,
      change: toStepsSave(vitamins, { changed: [{ id: pill, title: 'Take the pill' }] }),
    };
    const refused: StoredOutboxEntry = {
      id: older,
      refusal: 'other',
      change: toStepsSave(vitamins, { added: [step] }, order),
    };

    const result = toAcceptance([refused, { ...accepted, refusal: null }], accepted);

    expect(result.shortened).toEqual([
      {
        id: older,
        change: toStepsSave(vitamins, { added: [{ ...step, title: 'Take the pill' }] }, order),
      },
    ]);
  });

  it('removes a refused routine save when the entry it added is deleted by an accepted save', () => {
    const accepted: OutboxEntry = {
      id: newer,
      change: {
        type: 'updateRoutine',
        request: { id: vitamins, entryChanges: { added: [], deletedIds: [pill] } },
      },
    };
    const refused: StoredOutboxEntry = {
      id: older,
      refusal: 'routineTooLong',
      change: {
        type: 'updateRoutine',
        request: {
          id: vitamins,
          entryChanges: { added: [{ id: pill, taskId: water }], deletedIds: [] },
        },
      },
    };

    const result = toAcceptance([refused, { ...accepted, refusal: null }], accepted);

    expect(result).toEqual({ removedIds: [newer, older], shortened: [], requeuedIds: [] });
  });

  it('keeps a refused title that is newer than the accepted one', () => {
    const accepted: OutboxEntry = {
      id: older,
      change: {
        type: 'updateTask',
        request: { id: vitamins, title: 'Vitamins', editEventId: null },
      },
    };
    const refused: StoredOutboxEntry = {
      id: newer,
      refusal: 'other',
      change: {
        type: 'updateTask',
        request: { id: vitamins, title: 'Vitamin D', editEventId: null },
      },
    };

    const result = toAcceptance([{ ...accepted, refusal: null }, refused], accepted);

    expect(result).toEqual({ removedIds: [older], shortened: [], requeuedIds: [newer] });
  });
});
