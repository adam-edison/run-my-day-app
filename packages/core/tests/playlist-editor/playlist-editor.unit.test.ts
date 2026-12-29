import { describe, expect, it, vi } from 'vitest';

import { toPlaylistEditorState } from '../../src/playlist-editor/playlist-editor';
import { startPlaylistEditor } from '../_fixtures/playlist/open-playlist-editor';
import { toTestPlaylist, toTestTrack, toTrackTitles } from '../_fixtures/playlist/test-playlist';

describe('the open playlist editor', () => {
  it('saves an added track at the end, also when the playlist has it already', async () => {
    const sundaySocks = toTestTrack('Sunday Socks');
    const { actor, readSaved } = await startPlaylistEditor(
      toTestPlaylist('Kitchen', [sundaySocks, toTestTrack('Second Cup')])
    );

    actor.send({ type: 'trackAdded', key: crypto.randomUUID(), track: sundaySocks });

    const savingStatus = toPlaylistEditorState(actor.getSnapshot()).saveStatus;
    await vi.waitFor(() =>
      expect(toPlaylistEditorState(actor.getSnapshot()).saveStatus).toBe('saved')
    );

    expect(savingStatus).toBe('saving');
    expect(toTrackTitles(readSaved().entries)).toEqual([
      'Sunday Socks',
      'Second Cup',
      'Sunday Socks',
    ]);
  });

  it('saves the new order after a track is moved', async () => {
    const kitchen = toTestPlaylist('Kitchen', [
      toTestTrack('Sunday Socks'),
      toTestTrack('Second Cup'),
    ]);
    const { actor, readSaved } = await startPlaylistEditor(kitchen);

    actor.send({ type: 'entryMoved', key: kitchen.entries[1]!.id, toIndex: 0 });

    await vi.waitFor(() =>
      expect(toTrackTitles(readSaved().entries)).toEqual(['Second Cup', 'Sunday Socks'])
    );
  });

  it('saves the chosen order alone, and keeps an order that another device chose during a rename', async () => {
    const kitchen = toTestPlaylist('Kitchen', []);
    const { actor, playlistApi, readSaved, changeElsewhere } = await startPlaylistEditor(kitchen);

    actor.send({ type: 'orderChosen', order: 'shuffle' });
    await vi.waitFor(() => expect(readSaved().order).toBe('shuffle'));
    await vi.waitFor(() =>
      expect(toPlaylistEditorState(actor.getSnapshot()).saveStatus).toBe('saved')
    );
    changeElsewhere({ order: 'inOrder' });
    actor.send({ type: 'nameChanged', name: 'Cooking' });
    actor.send({ type: 'refreshed' });

    await vi.waitFor(() =>
      expect(toPlaylistEditorState(actor.getSnapshot())).toMatchObject({
        name: 'Cooking',
        order: 'inOrder',
      })
    );
    expect(playlistApi.savePlaylist.mock.calls[0]?.[0]).toEqual({
      id: kitchen.id,
      order: 'shuffle',
    });
  });

  it('removes the selected one of two equal tracks, and keeps the other one', async () => {
    const sundaySocks = toTestTrack('Sunday Socks');
    const kitchen = toTestPlaylist('Kitchen', [sundaySocks, sundaySocks]);
    const [first, last] = kitchen.entries;
    const { actor, readSaved } = await startPlaylistEditor(kitchen);

    actor.send({ type: 'selectStarted' });
    actor.send({ type: 'entryToggled', key: last!.id });
    actor.send({ type: 'selectedRemoved' });

    await vi.waitFor(() => expect(readSaved().entries).toEqual([first]));
    expect(toPlaylistEditorState(actor.getSnapshot()).selectedKeys).toEqual([]);
  });

  it('shows a message for an empty name, and keeps the saved name', async () => {
    const { actor, playlistApi } = await startPlaylistEditor(toTestPlaylist('Kitchen', []));

    actor.send({ type: 'nameChanged', name: '  ' });

    const state = toPlaylistEditorState(actor.getSnapshot());
    expect(state).toMatchObject({ saveStatus: 'invalid', nameError: 'Enter a name.' });
    expect(playlistApi.savePlaylist).not.toHaveBeenCalled();
  });

  it('saves a typed name before it archives the playlist, and then finishes', async () => {
    const { actor, readSaved } = await startPlaylistEditor(toTestPlaylist('Kitchen', []));

    actor.send({ type: 'nameChanged', name: 'Cooking' });
    actor.send({ type: 'archiveRequested' });

    await vi.waitFor(() =>
      expect(toPlaylistEditorState(actor.getSnapshot())).toMatchObject({
        phase: 'done',
        finishedChange: 'archive',
      })
    );
    expect(readSaved()).toMatchObject({ name: 'Cooking', isArchived: true });
  });

  it('ignores a new name and an added track while the playlist is archived, and restores it', async () => {
    const { actor, playlistApi } = await startPlaylistEditor({
      ...toTestPlaylist('Kitchen', []),
      isArchived: true,
    });

    actor.send({ type: 'nameChanged', name: 'Cooking' });
    actor.send({ type: 'trackAdded', key: crypto.randomUUID(), track: toTestTrack('Second Cup') });
    const state = toPlaylistEditorState(actor.getSnapshot());
    actor.send({ type: 'restoreRequested' });
    await vi.waitFor(() =>
      expect(toPlaylistEditorState(actor.getSnapshot()).finishedChange).toBe('restore')
    );

    expect(state).toMatchObject({ name: 'Kitchen', entries: [] });
    expect(playlistApi.savePlaylist).not.toHaveBeenCalled();
  });

  it('shows a new name from another device, and becomes read-only when it is archived there', async () => {
    const { actor, changeElsewhere } = await startPlaylistEditor(toTestPlaylist('Kitchen', []));

    changeElsewhere({ name: 'Cooking', isArchived: true });
    actor.send({ type: 'refreshed' });

    await vi.waitFor(() =>
      expect(toPlaylistEditorState(actor.getSnapshot())).toMatchObject({
        name: 'Cooking',
        isArchived: true,
        phase: 'ready',
      })
    );
  });

  it('waits with a track from another device until the selection ends', async () => {
    const kitchen = toTestPlaylist('Kitchen', [toTestTrack('Sunday Socks')]);
    const { actor, changeElsewhere } = await startPlaylistEditor(kitchen);
    const added = { id: crypto.randomUUID(), track: toTestTrack('Second Cup') };

    actor.send({ type: 'selectStarted' });
    changeElsewhere({ entries: [...kitchen.entries, added] });
    actor.send({ type: 'refreshed' });
    await vi.waitFor(() => expect(actor.getSnapshot().context.heldPlaylist).not.toBeNull());
    const whileSelecting = toPlaylistEditorState(actor.getSnapshot()).entries;
    actor.send({ type: 'selectEnded' });
    const afterwards = toPlaylistEditorState(actor.getSnapshot()).entries;

    expect(toTrackTitles(whileSelecting)).toEqual(['Sunday Socks']);
    expect(toTrackTitles(afterwards)).toEqual(['Sunday Socks', 'Second Cup']);
  });

  it('shows the refusal of a save, and keeps the change on the page', async () => {
    const { actor, playlistApi } = await startPlaylistEditor(toTestPlaylist('Kitchen', []));
    playlistApi.savePlaylist.mockResolvedValue({ type: 'rejected', rejection: 'playlistLocked' });

    actor.send({ type: 'trackAdded', key: crypto.randomUUID(), track: toTestTrack('Second Cup') });

    await vi.waitFor(() =>
      expect(toPlaylistEditorState(actor.getSnapshot())).toMatchObject({
        saveStatus: 'refused',
        rejection: 'playlistLocked',
        entries: [{ track: { title: 'Second Cup' } }],
      })
    );
  });
});
