import { describe, expect, it, vi } from 'vitest';

import { readMusic, startMusicPlayer } from '../_fixtures/music-player/started-player';
import { toCatalogOf, toPlaces } from '../_fixtures/music-queue/kitchen';

describe('music that cannot play', () => {
  it('keeps the current music and shows a message for an empty playlist and for an empty library', async () => {
    const { actor } = await startMusicPlayer({ catalog: [] });
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Green Hour'), index: 0 });
    const kitchen = { id: 'kitchen', order: 'inOrder' as const, startKey: null };

    actor.send({ type: 'playlistRequested', playlist: { ...kitchen, places: [] } });
    const empty = readMusic(actor);
    const places = toPlaces('Second Cup');
    actor.send({ type: 'playlistRequested', playlist: { ...kitchen, places } });

    expect(empty).toMatchObject({ title: 'Green Hour', message: 'emptyPlaylist' });
    await vi.waitFor(() => expect(readMusic(actor).message).toBe('noMusic'));
    expect(readMusic(actor)).toMatchObject({ title: 'Green Hour', isPlaying: true });
  });

  it.each([
    { startKey: null, places: ['Second Cup'], message: 'noFiles' },
    { startKey: 'Second Cup', places: ['Sunday Socks', 'Second Cup'], message: 'noFilesFromHere' },
  ])(
    'shows the message $message for $places when only Sunday Socks has a file',
    async ({ startKey, places, message }) => {
      const { actor } = await startMusicPlayer({ catalog: toCatalogOf('Sunday Socks') });
      const kitchen = { id: 'kitchen', order: 'inOrder' as const, places: toPlaces(...places) };

      actor.send({ type: 'playlistRequested', playlist: { ...kitchen, startKey } });

      await vi.waitFor(() => expect(readMusic(actor).message).toBe(message));
      expect(readMusic(actor).title).toBeNull();
    }
  );

  it('skips Second Cup when the device has no file for it, also when it is pressed', async () => {
    const catalog = toCatalogOf('Sunday Socks', 'First Coffee');
    const { actor, report } = await startMusicPlayer({ catalog });
    const places = toPlaces('Sunday Socks', 'Second Cup', 'First Coffee');
    const kitchen = { id: 'kitchen', order: 'inOrder' as const, places };
    actor.send({ type: 'playlistRequested', playlist: { ...kitchen, startKey: null } });
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Sunday Socks'));

    report({ type: 'soundEnded' });
    const afterSundaySocks = readMusic(actor);
    actor.send({ type: 'playlistRequested', playlist: { ...kitchen, startKey: 'Sunday Socks' } });
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Sunday Socks'));
    actor.send({ type: 'playlistRequested', playlist: { ...kitchen, startKey: 'Second Cup' } });

    expect(afterSundaySocks).toMatchObject({ title: 'First Coffee', isPlaying: true });
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('First Coffee'));
  });

  it('goes on to the next track and shows a message when the library cannot be read', async () => {
    const { actor, report } = await startMusicPlayer({
      listTracks: () => Promise.reject(new Error('The library is locked.')),
    });
    const tracks = toCatalogOf('Green Hour', 'Slow Kettle');
    actor.send({ type: 'tracksRequested', tracks, index: 0 });
    const places = toPlaces('Second Cup');
    const kitchen = { id: 'kitchen', order: 'inOrder' as const, places, startKey: null };

    actor.send({ type: 'playlistRequested', playlist: kitchen });

    await vi.waitFor(() => expect(readMusic(actor).message).toBe('catalogUnread'));
    expect(readMusic(actor)).toMatchObject({ title: 'Green Hour', isPlaying: true });
    report({ type: 'soundEnded' });
    expect(readMusic(actor)).toMatchObject({ title: 'Slow Kettle', isPlaying: true });
  });

  it('skips Second Cup when its file cannot be opened, also when it is pressed', async () => {
    const titles = ['Sunday Socks', 'Second Cup', 'First Coffee'];
    const { actor, report } = await startMusicPlayer({ catalog: toCatalogOf(...titles) });
    const kitchen = { id: 'kitchen', order: 'inOrder' as const, places: toPlaces(...titles) };
    actor.send({ type: 'playlistRequested', playlist: { ...kitchen, startKey: null } });
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Sunday Socks'));

    report({ type: 'soundEnded' });
    report({ type: 'fileUnplayable' });
    const afterSundaySocks = readMusic(actor);
    actor.send({ type: 'playlistRequested', playlist: { ...kitchen, startKey: 'Second Cup' } });
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Second Cup'));
    report({ type: 'fileUnplayable' });

    expect(afterSundaySocks).toMatchObject({ title: 'First Coffee', isPlaying: true });
    expect(readMusic(actor)).toMatchObject({ title: 'First Coffee', isPlaying: true });
  });

  it('skips a file that cannot be opened, and says so when no track can play', async () => {
    const { actor, report } = await startMusicPlayer();
    const tracks = toCatalogOf('Sunday Socks', 'Second Cup');
    actor.send({ type: 'tracksRequested', tracks, index: 0 });

    report({ type: 'fileUnplayable' });
    const skipped = readMusic(actor);
    report({ type: 'fileUnplayable' });

    expect(skipped).toMatchObject({ title: 'Second Cup', isPlaying: true, message: null });
    expect(readMusic(actor)).toMatchObject({ title: null, message: 'nothingPlays' });
  });

  it('names a track whose file is gone, forgets the file, and goes on to the next track', async () => {
    const { actor, forgotten, report } = await startMusicPlayer();
    const tracks = toCatalogOf('Open Road', 'Second Cup');
    actor.send({ type: 'tracksRequested', tracks, index: 0 });

    report({ type: 'fileGone' });

    const message = { type: 'fileMissing', title: 'Open Road' };
    expect(readMusic(actor)).toMatchObject({ title: 'Second Cup', isPlaying: true, message });
    expect(forgotten).toEqual([tracks[0]?.path]);
  });

  it('restores the file of a track only when you hear the track', async () => {
    const { actor, restored, report } = await startMusicPlayer();
    const tracks = toCatalogOf('Open Road', 'Second Cup');
    actor.send({ type: 'tracksRequested', tracks, index: 0 });

    report({ type: 'fileGone' });
    const afterOpenRoad = [...restored];
    report({ type: 'soundPlaying' });

    expect(afterOpenRoad).toEqual([]);
    expect(restored).toEqual([tracks[1]?.path]);
  });

  it('plays nothing and names the track when the file of the last track is gone', async () => {
    const { actor, forgotten, report } = await startMusicPlayer();
    const tracks = toCatalogOf('Open Road');
    actor.send({ type: 'tracksRequested', tracks, index: 0 });

    report({ type: 'fileGone' });

    const message = { type: 'fileMissing', title: 'Open Road' };
    expect(readMusic(actor)).toMatchObject({ title: null, isPlaying: false, message });
    expect(forgotten).toEqual([tracks[0]?.path]);
  });

  it('names a pressed track without a file, and plays the track after it', async () => {
    const { actor } = await startMusicPlayer({ catalog: toCatalogOf('First Coffee') });
    const places = toPlaces('Second Cup', 'First Coffee');
    const kitchen = { id: 'kitchen', order: 'inOrder' as const, places };

    actor.send({ type: 'playlistRequested', playlist: { ...kitchen, startKey: 'Second Cup' } });
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('First Coffee'));
    const pressed = readMusic(actor);
    actor.send({ type: 'playlistRequested', playlist: { ...kitchen, startKey: null } });

    expect(pressed.message).toEqual({ type: 'fileMissing', title: 'Second Cup' });
    await vi.waitFor(() => expect(readMusic(actor).message).toBeNull());
  });

  it('stays paused on the next track when the file of a paused track is gone', async () => {
    const { actor, report } = await startMusicPlayer();
    const tracks = toCatalogOf('Open Road', 'Second Cup');
    actor.send({ type: 'tracksRequested', tracks, index: 0 });
    actor.send({ type: 'pauseRequested' });

    report({ type: 'fileGone' });

    const message = { type: 'fileMissing', title: 'Open Road' };
    expect(readMusic(actor)).toMatchObject({ title: 'Second Cup', isPlaying: false, message });
  });

  it('stays paused on the next track when the paused file cannot be opened', async () => {
    const { actor, report } = await startMusicPlayer();
    const tracks = toCatalogOf('Sunday Socks', 'Second Cup');
    actor.send({ type: 'tracksRequested', tracks, index: 0 });
    actor.send({ type: 'pauseRequested' });

    report({ type: 'fileUnplayable' });

    expect(readMusic(actor)).toMatchObject({ title: 'Second Cup', isPlaying: false });
  });

  it('plays nothing and says why when access to the folder is refused', async () => {
    const { actor, report } = await startMusicPlayer();
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Green Hour'), index: 0 });

    report({ type: 'accessRefused' });

    expect(readMusic(actor)).toMatchObject({ title: null, message: 'noAccess' });
  });
});
