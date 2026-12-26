import { describe, expect, it, vi } from 'vitest';

import { createSyncServer, OutboxFake, startSync } from '../_fixtures/sync/sync-fakes';

const plants = '5a2b3c4d-0000-4000-8000-000000000001';
const repeatSave = '5a2b3c4d-0000-4000-8000-000000000011';
const dueSave = '5a2b3c4d-0000-4000-8000-000000000012';

describe('a refused save after the reason for its refusal is gone', () => {
  it('sends the refused repeat of "Water plants" again once its new due date is accepted', async () => {
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'never' as const },
    };
    const due = { date: '2026-12-18', time: null, isOptional: false };
    const details = { id: plants, editEventId: null };
    const outbox = new OutboxFake([
      { id: repeatSave, change: { type: 'updateTask', request: { ...details, repeat } } },
    ]);
    let hasDueDate = false;
    const syncServer = createSyncServer(async ({ id }) => {
      hasDueDate ||= id === dueSave;
      return hasDueDate ? { type: 'sent' } : { type: 'refused', rejection: 'repeatDoesNotFit' };
    });

    const actor = startSync(outbox, syncServer);
    await vi.waitFor(() => expect(outbox.refusals).toHaveLength(1));
    outbox.queue({ id: dueSave, change: { type: 'updateTask', request: { ...details, due } } });
    actor.send({ type: 'changeQueued' });
    await vi.waitFor(() => expect(outbox.entryIds).toEqual([]));

    expect(syncServer.sentIds).toEqual([repeatSave, repeatSave, dueSave, repeatSave]);
    expect(outbox.readRefusals(plants)).toEqual([]);
  });
});
