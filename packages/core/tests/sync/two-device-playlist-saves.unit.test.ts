import { describe, expect, it } from 'vitest';

import {
  applyPlaylistSave,
  type OutboxEntry,
  type StoredOutboxEntry,
  toAcceptance,
} from '../../src/sync/sync';
import { toTestPlaylist, toTestTrack, toTrackTitles } from '../_fixtures/playlist/test-playlist';

describe('saves of one playlist from two devices', () => {
  it('keeps the track that the laptop added and the move that the offline phone sends later', () => {
    const kitchen = toTestPlaylist('Kitchen', [
      toTestTrack('Sunday Socks'),
      toTestTrack('Second Cup'),
    ]);
    const [sundaySocks, secondCup] = kitchen.entries.map(entry => entry.id);
    const added = { id: crypto.randomUUID(), track: toTestTrack('First Coffee') };

    const laptop = applyPlaylistSave(
      {
        id: kitchen.id,
        entryChanges: {
          added: [added],
          deletedIds: [],
          order: { ids: [sundaySocks!, secondCup!, added.id], isReordered: false },
        },
      },
      kitchen
    );
    const both = applyPlaylistSave(
      {
        id: kitchen.id,
        entryChanges: {
          added: [],
          deletedIds: [],
          order: { ids: [secondCup!, sundaySocks!], isReordered: true },
        },
      },
      laptop.type === 'changed' ? laptop.playlist : undefined
    );

    expect(both.type === 'changed' && toTrackTitles(both.playlist.entries)).toEqual([
      'Second Cup',
      'First Coffee',
      'Sunday Socks',
    ]);
  });

  it('keeps the name from the laptop and the order from the phone, and the last order wins', () => {
    const kitchen = toTestPlaylist('Kitchen', []);

    const laptop = applyPlaylistSave({ id: kitchen.id, name: 'Cooking' }, kitchen);
    const phone = applyPlaylistSave(
      { id: kitchen.id, order: 'shuffle' },
      laptop.type === 'changed' ? laptop.playlist : undefined
    );
    const last = applyPlaylistSave(
      { id: kitchen.id, order: 'inOrder' },
      phone.type === 'changed' ? phone.playlist : undefined
    );

    expect(phone).toMatchObject({ playlist: { name: 'Cooking', order: 'shuffle' } });
    expect(last).toMatchObject({ playlist: { name: 'Cooking', order: 'inOrder' } });
  });

  it('keeps a track removed when the other device moves it', () => {
    const kitchen = toTestPlaylist('Kitchen', [
      toTestTrack('Sunday Socks'),
      toTestTrack('Second Cup'),
    ]);
    const [sundaySocks, secondCup] = kitchen.entries.map(entry => entry.id);

    const removed = applyPlaylistSave(
      { id: kitchen.id, entryChanges: { added: [], deletedIds: [secondCup!] } },
      kitchen
    );
    const both = applyPlaylistSave(
      {
        id: kitchen.id,
        entryChanges: {
          added: [],
          deletedIds: [],
          order: { ids: [secondCup!, sundaySocks!], isReordered: true },
        },
      },
      removed.type === 'changed' ? removed.playlist : undefined
    );

    expect(both.type === 'changed' && toTrackTitles(both.playlist.entries)).toEqual([
      'Sunday Socks',
    ]);
  });

  it('keeps the added track of a refused save when a newer name is accepted', () => {
    const playlistId = '5a2b3c4d-0000-4000-8000-000000000001';
    const added = { id: '5a2b3c4d-0000-4000-8000-000000000021', track: toTestTrack('Second Cup') };
    const entryChanges = { added: [added], deletedIds: [] };
    const refused: StoredOutboxEntry = {
      id: '5a2b3c4d-0000-4000-8000-000000000011',
      refusal: 'playlistLocked',
      change: {
        type: 'updatePlaylist',
        request: { id: playlistId, name: 'Kitchen', entryChanges },
      },
    };
    const accepted: OutboxEntry = {
      id: '5a2b3c4d-0000-4000-8000-000000000012',
      change: { type: 'updatePlaylist', request: { id: playlistId, name: 'Cooking' } },
    };

    const result = toAcceptance([refused, { ...accepted, refusal: null }], accepted);

    expect(result).toEqual({
      removedIds: [accepted.id],
      requeuedIds: [refused.id],
      shortened: [
        {
          id: refused.id,
          change: { type: 'updatePlaylist', request: { id: playlistId, entryChanges } },
        },
      ],
    });
  });
});
