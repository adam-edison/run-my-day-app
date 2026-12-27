import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { createActor } from 'xstate';

import type { PlaylistApiInterface } from '../../src/playlist/playlist';
import { createPlaylistPickerMachine } from '../../src/playlist-picker/playlist-picker';
import { toTestPlaylist, toTestTrack } from '../_fixtures/playlist/test-playlist';

describe('adding a track to a playlist from the Library', () => {
  it('lists the active playlists by name, and adds the track to the chosen one', async () => {
    const track = toTestTrack('Second Cup');
    const kitchen = toTestPlaylist('Kitchen', []);
    const focus = toTestPlaylist('Focus', []);
    const gym = { ...toTestPlaylist('Gym', []), isArchived: true };
    const entryId = crypto.randomUUID();
    const listPlaylists = vi.fn().mockResolvedValue([kitchen, gym, focus]);
    const changed = { ...kitchen, entries: [{ id: entryId, track }] };
    const savePlaylist = vi.fn().mockResolvedValue({ type: 'saved', playlist: changed });
    const finishAdding = vi.fn();
    const actor = createActor(
      createPlaylistPickerMachine({ listPlaylists, savePlaylist }, { finishAdding }, track)
    ).start();
    onTestFinished(() => void actor.stop());
    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));
    const listed = actor.getSnapshot().context.playlists;

    actor.send({ type: 'playlistChosen', playlistId: kitchen.id, entryId });

    await vi.waitFor(() => expect(finishAdding).toHaveBeenCalledExactlyOnceWith(changed));
    expect(listed).toEqual([focus, kitchen]);
    expect(savePlaylist.mock.calls[0]?.[0]).toEqual({
      id: kitchen.id,
      entryChanges: { added: [{ id: entryId, track }], deletedIds: [] },
    });
  });

  it('keeps the list open with the reason when the playlist was archived on another device', async () => {
    const kitchen = toTestPlaylist('Kitchen', []);
    const listPlaylists = vi.fn().mockResolvedValue([kitchen]);
    const savePlaylist = vi
      .fn<PlaylistApiInterface['savePlaylist']>()
      .mockResolvedValue({ type: 'rejected', rejection: 'playlistLocked' });
    const finishAdding = vi.fn();
    const actor = createActor(
      createPlaylistPickerMachine(
        { listPlaylists, savePlaylist },
        { finishAdding },
        toTestTrack('Second Cup')
      )
    ).start();
    onTestFinished(() => void actor.stop());
    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));
    listPlaylists.mockResolvedValue([{ ...kitchen, isArchived: true }]);

    actor.send({ type: 'playlistChosen', playlistId: kitchen.id, entryId: crypto.randomUUID() });

    await vi.waitFor(() => expect(actor.getSnapshot().context.playlists).toEqual([]));
    expect(actor.getSnapshot().context.problem).toEqual({
      type: 'refused',
      rejection: 'playlistLocked',
    });
    expect(finishAdding).not.toHaveBeenCalled();
  });

  it('keeps the shown playlists while it loads them again, and then shows the new one', async () => {
    const focus = toTestPlaylist('Focus', []);
    const kitchen = toTestPlaylist('Kitchen', []);
    const listPlaylists = vi
      .fn()
      .mockResolvedValueOnce([focus])
      .mockResolvedValueOnce([focus, kitchen]);
    const actor = createActor(
      createPlaylistPickerMachine(
        { listPlaylists, savePlaylist: vi.fn() },
        { finishAdding: vi.fn() },
        toTestTrack('Second Cup')
      )
    ).start();
    onTestFinished(() => void actor.stop());
    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));

    actor.send({ type: 'refreshed' });
    const during = actor.getSnapshot();
    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));

    expect(during.value).toBe('refreshing');
    expect(during.context.playlists).toEqual([focus]);
    expect(actor.getSnapshot().context.playlists).toEqual([focus, kitchen]);
  });
});
