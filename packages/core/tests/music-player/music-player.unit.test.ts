import { describe, expect, it, vi } from 'vitest';

import { toMusicPlayerState } from '../../src/music-player/music-player';
import { readMusic, startMusicPlayer } from '../_fixtures/music-player/started-player';
import { toCatalogOf, toPlaces } from '../_fixtures/music-queue/kitchen';

describe('the music player', () => {
  it('plays a library track, then the tracks below it, and stops after the last one', async () => {
    const { actor, report, store } = await startMusicPlayer();
    const tracks = toCatalogOf('First Coffee', 'Green Hour', 'Slow Kettle');

    actor.send({ type: 'tracksRequested', tracks, index: 1 });
    report({ type: 'soundPlaying' });
    const first = readMusic(actor);
    report({ type: 'soundEnded' });
    const second = readMusic(actor);
    report({ type: 'soundPlaying' });
    report({ type: 'soundEnded' });

    expect(first).toMatchObject({ title: 'Green Hour', isPlaying: true });
    expect(second).toMatchObject({ title: 'Slow Kettle', isPlaying: true });
    expect(readMusic(actor)).toEqual({ title: null, isPlaying: false, seconds: 0, message: null });
    expect(store.saved).toBeNull();
  });

  it('stops the playing track and starts another one from its start when you press play there', async () => {
    const { actor, report, started, commands } = await startMusicPlayer();
    const tracks = toCatalogOf('First Coffee', 'Green Hour');
    actor.send({ type: 'tracksRequested', tracks, index: 0 });
    report({ type: 'soundPlaying' });
    report({ type: 'soundMoved', seconds: 30 });

    actor.send({ type: 'tracksRequested', tracks, index: 1 });

    expect(readMusic(actor)).toMatchObject({ title: 'Green Hour', seconds: 0 });
    expect(commands).toEqual(['stop']);
    expect(started.map(({ file }) => file.path)).toEqual(['first-coffee.mp3', 'green-hour.mp3']);
  });

  it('pauses, and resumes the same sound where it stopped', async () => {
    const { actor, report, started, commands } = await startMusicPlayer();
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Green Hour'), index: 0 });
    report({ type: 'soundPlaying' });
    report({ type: 'soundMoved', seconds: 42 });

    actor.send({ type: 'pauseRequested' });
    const paused = readMusic(actor);
    actor.send({ type: 'playRequested' });

    expect(paused).toMatchObject({ isPlaying: false, seconds: 42 });
    expect(readMusic(actor)).toMatchObject({ isPlaying: true, seconds: 42 });
    expect(commands).toEqual(['pause', 'resume']);
    expect(started).toHaveLength(1);
  });

  it('shows a pause and a resume that come from the media controls of the computer', async () => {
    const { actor, report } = await startMusicPlayer();
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Green Hour'), index: 0 });
    report({ type: 'soundPlaying' });

    report({ type: 'soundPaused' });
    const paused = readMusic(actor);
    report({ type: 'soundPlaying' });

    expect(paused.isPlaying).toBe(false);
    expect(readMusic(actor).isPlaying).toBe(true);
  });

  it('goes to the next track, and stops the music after the last one', async () => {
    const { actor } = await startMusicPlayer();
    const tracks = toCatalogOf('Sunday Socks', 'Second Cup');
    actor.send({ type: 'tracksRequested', tracks, index: 0 });

    actor.send({ type: 'nextRequested' });
    const second = readMusic(actor);
    actor.send({ type: 'nextRequested' });

    expect(second).toMatchObject({ title: 'Second Cup', isPlaying: true });
    expect(readMusic(actor).title).toBeNull();
  });

  it('starts Second Cup again at 0:10, and goes back to Sunday Socks at 0:02', async () => {
    const { actor, report, started } = await startMusicPlayer();
    const tracks = toCatalogOf('Sunday Socks', 'Second Cup');
    actor.send({ type: 'tracksRequested', tracks, index: 1 });

    report({ type: 'soundMoved', seconds: 10 });
    actor.send({ type: 'previousRequested' });
    const restarted = readMusic(actor);
    report({ type: 'soundMoved', seconds: 2 });
    actor.send({ type: 'previousRequested' });

    expect(restarted).toMatchObject({ title: 'Second Cup', seconds: 0 });
    expect(readMusic(actor)).toMatchObject({ title: 'Sunday Socks', seconds: 0 });
    expect(started.map(({ file, seconds }) => [file.path, seconds])).toEqual([
      ['second-cup.mp3', 0],
      ['second-cup.mp3', 0],
      ['sunday-socks.mp3', 0],
    ]);
  });

  it('jumps inside the track, also while the music is paused', async () => {
    const { actor, report, commands } = await startMusicPlayer();
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Green Hour'), index: 0 });
    report({ type: 'soundPlaying' });
    actor.send({ type: 'pauseRequested' });

    actor.send({ type: 'seekRequested', seconds: 90 });

    expect(readMusic(actor)).toMatchObject({ isPlaying: false, seconds: 90 });
    expect(commands).toEqual(['pause', 'seek']);
  });

  it('plays a chosen next track, and the tracks after it follow', async () => {
    const { actor } = await startMusicPlayer();
    const tracks = toCatalogOf('Sunday Socks', 'Second Cup', 'First Coffee', 'Lindenstrasse');
    actor.send({ type: 'tracksRequested', tracks, index: 0 });

    actor.send({ type: 'trackChosen', index: 2 });

    const { current, nextTracks } = toMusicPlayerState(actor.getSnapshot());
    expect(current?.track.title).toBe('First Coffee');
    expect(nextTracks.map(({ queued }) => queued.track.title)).toEqual(['Lindenstrasse']);
  });

  it('plays a playlist, and names the playlist and the place that plays', async () => {
    const { actor } = await startMusicPlayer({
      catalog: toCatalogOf('Sunday Socks', 'Second Cup'),
    });

    actor.send({
      type: 'playlistRequested',
      playlist: {
        id: 'kitchen',
        order: 'inOrder',
        places: toPlaces('Sunday Socks', 'Second Cup'),
        startKey: 'Second Cup',
      },
    });

    await vi.waitFor(() => expect(readMusic(actor).isPlaying).toBe(true));
    expect(toMusicPlayerState(actor.getSnapshot())).toMatchObject({
      source: { type: 'playlist', playlistId: 'kitchen' },
      current: { key: 'Second Cup' },
    });
  });

  it('keeps the current music and shows a message for an empty playlist and for one with no files', async () => {
    const { actor } = await startMusicPlayer({ catalog: toCatalogOf('Green Hour') });
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Green Hour'), index: 0 });
    const kitchen = { id: 'kitchen', order: 'inOrder' as const, startKey: null };

    actor.send({ type: 'playlistRequested', playlist: { ...kitchen, places: [] } });
    const empty = readMusic(actor);
    const places = toPlaces('Second Cup');
    actor.send({ type: 'playlistRequested', playlist: { ...kitchen, places } });

    expect(empty).toMatchObject({ title: 'Green Hour', message: 'emptyPlaylist' });
    await vi.waitFor(() => expect(readMusic(actor).message).toBe('noFiles'));
    expect(readMusic(actor)).toMatchObject({ title: 'Green Hour', isPlaying: true });
  });

  it('names the pressed track when only the tracks above it are on the device', async () => {
    const { actor } = await startMusicPlayer({ catalog: toCatalogOf('Sunday Socks') });
    const places = toPlaces('Sunday Socks', 'Second Cup');
    const kitchen = { id: 'kitchen', order: 'inOrder' as const, places, startKey: 'Second Cup' };

    actor.send({ type: 'playlistRequested', playlist: kitchen });

    await vi.waitFor(() => expect(readMusic(actor).message).toBe('noFilesFromHere'));
    expect(readMusic(actor).title).toBeNull();
  });

  it('stays on the track when it is moved to its end while it is paused', async () => {
    const { actor, report } = await startMusicPlayer();
    const tracks = toCatalogOf('Green Hour', 'Slow Kettle');
    actor.send({ type: 'tracksRequested', tracks, index: 0 });
    report({ type: 'soundPlaying' });
    actor.send({ type: 'pauseRequested' });
    actor.send({ type: 'seekRequested', seconds: 180 });

    report({ type: 'soundEnded' });
    const paused = readMusic(actor);
    actor.send({ type: 'playRequested' });
    report({ type: 'soundEnded' });

    expect(paused).toMatchObject({ title: 'Green Hour', isPlaying: false, seconds: 180 });
    expect(readMusic(actor)).toMatchObject({ title: 'Slow Kettle', isPlaying: true });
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

  it('stays paused on the next track when the paused file turns out to be gone', async () => {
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
