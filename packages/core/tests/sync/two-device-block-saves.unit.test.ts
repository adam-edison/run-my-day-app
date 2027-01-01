import { describe, expect, it } from 'vitest';

import {
  applyBlockSave,
  type OutboxEntry,
  type StoredOutboxEntry,
  toAcceptance,
  toKeptCopy,
} from '../../src/sync/sync';
import { toTestBlock } from '../_fixtures/block/test-block';
import { toTestView } from '../_fixtures/task-view/test-view';

describe('saves of one block from two devices', () => {
  it('keeps the view that the laptop added and the buffer that the offline phone sends later', () => {
    const morning = toTestBlock('Morning');
    const tidy = { id: crypto.randomUUID(), taskViewId: crypto.randomUUID() };

    const laptop = applyBlockSave(
      { id: morning.id, entryChanges: { added: [tidy], deletedIds: [] } },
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

  it('keeps the switch that the laptop turned off and the warning length that the phone sends later', () => {
    const morning = toTestBlock('Morning');

    const laptop = applyBlockSave({ id: morning.id, announcesEnd: false }, [morning]);
    const both = applyBlockSave(
      { id: morning.id, warningSeconds: 90 },
      laptop.type === 'changed' ? [laptop.block] : []
    );

    expect(both).toMatchObject({
      type: 'changed',
      block: { announcesEnd: false, warningSeconds: 90, announcesStart: true },
    });
  });

  it('keeps the added view of a refused save when a newer name is accepted', () => {
    const blockId = '5a2b3c4d-0000-4000-8000-000000000001';
    const added = [
      {
        id: '5a2b3c4d-0000-4000-8000-000000000021',
        taskViewId: '5a2b3c4d-0000-4000-8000-000000000031',
      },
    ];
    const entryChanges = { added, deletedIds: [] };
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
    const tidy = { id: crypto.randomUUID(), taskViewId: crypto.randomUUID() };
    const readingView = toTestView('Reading');
    const reading = { id: crypto.randomUUID(), taskViewId: readingView.id };
    const onDevice = toTestBlock('Early', { entries: [tidy, reading] });
    const onServer = { ...onDevice, name: 'Morning', entries: [reading] };
    const noOthers = {
      tasks: [],
      routines: [],
      taskViews: [],
      playlists: [],
      playedTracks: [],
      labels: [],
      ownSounds: [],
    };
    const server = { ...noOthers, taskViews: [readingView], blocks: [onServer] };
    const device = { ...noOthers, blocks: [onDevice] };

    const kept = toKeptCopy(server, device, [onDevice.id]);

    expect(kept.blocks).toEqual([{ ...onDevice, entries: [reading] }]);
  });
});
