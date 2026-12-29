import { describe, expect, it } from 'vitest';

import {
  applyBlockSave,
  type OutboxEntry,
  type StoredOutboxEntry,
  toAcceptance,
  toKeptCopy,
} from '../../src/sync/sync';
import { toTestBlock } from '../_fixtures/block/test-block';

describe('saves of one block from two devices', () => {
  it('keeps the view that the laptop added and the buffer that the offline phone sends later', () => {
    const morning = toTestBlock('Morning');
    const tidy = { id: crypto.randomUUID(), taskViewId: crypto.randomUUID(), limit: null };

    const laptop = applyBlockSave(
      { id: morning.id, entryChanges: { added: [tidy], changed: [], deletedIds: [] } },
      [morning]
    );
    const both = applyBlockSave(
      { id: morning.id, bufferMinutes: 10 },
      laptop.type === 'changed' ? [laptop.block] : []
    );

    expect(both).toMatchObject({
      type: 'changed',
      block: { bufferMinutes: 10, entries: [tidy] },
    });
  });

  it('keeps a view removed when the other device changes its limit', () => {
    const tidy = { id: crypto.randomUUID(), taskViewId: crypto.randomUUID(), limit: null };
    const morning = toTestBlock('Morning', { entries: [tidy] });
    const limit = { unit: 'tasks' as const, count: 3 };

    const removed = applyBlockSave(
      { id: morning.id, entryChanges: { added: [], changed: [], deletedIds: [tidy.id] } },
      [morning]
    );
    const both = applyBlockSave(
      {
        id: morning.id,
        entryChanges: { added: [], changed: [{ id: tidy.id, limit }], deletedIds: [] },
      },
      removed.type === 'changed' ? [removed.block] : []
    );

    expect(both).toMatchObject({ type: 'changed', block: { entries: [] } });
  });

  it('keeps the new limit of a refused save when a newer name is accepted', () => {
    const blockId = '5a2b3c4d-0000-4000-8000-000000000001';
    const limit = { unit: 'steps' as const, count: 4 };
    const changed = [{ id: '5a2b3c4d-0000-4000-8000-000000000021', limit }];
    const entryChanges = { added: [], changed, deletedIds: [] };
    const refused: StoredOutboxEntry = {
      id: '5a2b3c4d-0000-4000-8000-000000000011',
      refusal: 'nameTaken',
      change: { type: 'updateBlock', request: { id: blockId, name: 'Morning', entryChanges } },
    };
    const accepted: OutboxEntry = {
      id: '5a2b3c4d-0000-4000-8000-000000000012',
      change: { type: 'updateBlock', request: { id: blockId, name: 'Early' } },
    };

    const result = toAcceptance([refused, { ...accepted, refusal: null }], accepted);

    expect(result).toEqual({
      removedIds: [accepted.id],
      requeuedIds: [refused.id],
      shortened: [
        {
          id: refused.id,
          change: { type: 'updateBlock', request: { id: blockId, entryChanges } },
        },
      ],
    });
  });

  it('takes a view that another device deleted out of a block whose rename was refused', () => {
    const tidy = { id: crypto.randomUUID(), taskViewId: crypto.randomUUID(), limit: null };
    const allTasks = { id: crypto.randomUUID(), taskViewId: null, limit: null };
    const onDevice = toTestBlock('Early', { entries: [tidy, allTasks] });
    const onServer = { ...onDevice, name: 'Morning', entries: [allTasks] };
    const noOthers = { tasks: [], routines: [], taskViews: [], playlists: [], labels: [] };
    const server = { ...noOthers, blocks: [onServer] };
    const device = { ...noOthers, blocks: [onDevice] };

    const kept = toKeptCopy(server, device, [onDevice.id]);

    expect(kept.blocks).toEqual([{ ...onDevice, entries: [allTasks] }]);
  });
});
