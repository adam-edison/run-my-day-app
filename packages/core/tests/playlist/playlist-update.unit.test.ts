import { describe, expect, it } from 'vitest';

import { applyPlaylistSave } from '../../src/sync/sync';
import { toTestPlaylist, toTestTrack, toTrackTitles } from '../_fixtures/playlist/test-playlist';

describe('changes of a playlist', () => {
  it('adds the same track again at the end', () => {
    const sundaySocks = toTestTrack('Sunday Socks');
    const kitchen = toTestPlaylist('Kitchen', [sundaySocks, toTestTrack('Second Cup')]);
    const added = { id: crypto.randomUUID(), track: sundaySocks };

    const result = applyPlaylistSave(
      { id: kitchen.id, entryChanges: { added: [added], deletedIds: [] } },
      kitchen
    );

    expect(result).toEqual({
      type: 'changed',
      playlist: { ...kitchen, entries: [...kitchen.entries, added] },
    });
  });

  it('moves "Second Cup" to the top, and keeps both places of "Sunday Socks"', () => {
    const sundaySocks = toTestTrack('Sunday Socks');
    const kitchen = toTestPlaylist('Kitchen', [
      sundaySocks,
      toTestTrack('Second Cup'),
      sundaySocks,
    ]);
    const [first, secondCup, last] = kitchen.entries.map(entry => entry.id);

    const result = applyPlaylistSave(
      {
        id: kitchen.id,
        entryChanges: {
          added: [],
          deletedIds: [],
          order: { ids: [secondCup!, first!, last!], isReordered: true },
        },
      },
      kitchen
    );

    expect(result).toMatchObject({
      type: 'changed',
      playlist: { entries: [{ id: secondCup }, { id: first }, { id: last }] },
    });
  });

  it('removes only the last place of "Sunday Socks"', () => {
    const sundaySocks = toTestTrack('Sunday Socks');
    const kitchen = toTestPlaylist('Kitchen', [
      toTestTrack('Second Cup'),
      sundaySocks,
      sundaySocks,
    ]);
    const lastId = kitchen.entries[2]!.id;

    const result = applyPlaylistSave(
      { id: kitchen.id, entryChanges: { added: [], deletedIds: [lastId] } },
      kitchen
    );

    expect(result.type === 'changed' && toTrackTitles(result.playlist.entries)).toEqual([
      'Second Cup',
      'Sunday Socks',
    ]);
  });

  it('trims a new name', () => {
    const kitchen = toTestPlaylist('Kitchen', []);

    const result = applyPlaylistSave({ id: kitchen.id, name: ' Cooking ' }, kitchen);

    expect(result).toMatchObject({ type: 'changed', playlist: { name: 'Cooking' } });
  });

  it('refuses a name without text', () => {
    const cooking = toTestPlaylist('Cooking', []);

    const result = applyPlaylistSave({ id: cooking.id, name: '   ' }, cooking);

    expect(result).toEqual({ type: 'rejected', rejection: 'invalidName' });
  });

  it('sets the order to shuffle, and keeps the name and the tracks', () => {
    const kitchen = toTestPlaylist('Kitchen', [toTestTrack('Sunday Socks')]);

    const result = applyPlaylistSave({ id: kitchen.id, order: 'shuffle' }, kitchen);

    expect(result).toEqual({ type: 'changed', playlist: { ...kitchen, order: 'shuffle' } });
  });

  it('refuses a new order for an archived playlist', () => {
    const kitchen = { ...toTestPlaylist('Kitchen', []), isArchived: true };

    const result = applyPlaylistSave({ id: kitchen.id, order: 'shuffle' }, kitchen);

    expect(result).toEqual({ type: 'rejected', rejection: 'playlistLocked' });
  });

  it('refuses a new name for an archived playlist', () => {
    const kitchen = { ...toTestPlaylist('Kitchen', []), isArchived: true };

    const result = applyPlaylistSave({ id: kitchen.id, name: 'Cooking' }, kitchen);

    expect(result).toEqual({ type: 'rejected', rejection: 'playlistLocked' });
  });
});
