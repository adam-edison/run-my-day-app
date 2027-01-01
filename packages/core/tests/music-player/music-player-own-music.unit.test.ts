import { describe, expect, it, vi } from 'vitest';

import { readMusic, startMusicPlayer, toRun } from '../_fixtures/music-player/started-player';
import { toCatalogOf } from '../_fixtures/music-queue/kitchen';
import { toTestPlaylist, toTestTrack } from '../_fixtures/playlist/test-playlist';

const calm = toTestPlaylist('Calm', [toTestTrack('Slow Kettle'), toTestTrack('Green Hour')]);
const focus = toTestPlaylist('Focus', [toTestTrack('Second Cup')]);
const catalog = toCatalogOf('Slow Kettle', 'Green Hour', 'Second Cup', 'Sunday Socks');
const calmLayer = { key: 'calm', music: { type: 'playlist' as const, playlistId: calm.id } };
const silentLayer = { key: 'rest', music: { type: 'silence' as const } };

describe('your own music before and after a routine', () => {
  it('stops your own music for Calm, and goes on with it after the routine', async () => {
    const { actor, report } = await startMusicPlayer({ catalog, playlists: [calm] });
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Sunday Socks'), index: 0 });
    report({ type: 'soundPlaying' });
    report({ type: 'soundMoved', seconds: 61 });

    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Slow Kettle'));
    actor.send(toRun('none', []));

    expect(readMusic(actor)).toMatchObject({
      title: 'Sunday Socks',
      isPlaying: true,
      seconds: 61,
    });
  });

  it('goes on with your own music after a routine in which you had paused Calm', async () => {
    const { actor, report } = await startMusicPlayer({ catalog, playlists: [calm] });
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Sunday Socks'), index: 0 });
    report({ type: 'soundPlaying' });
    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Slow Kettle'));

    actor.send({ type: 'pauseRequested' });
    const paused = readMusic(actor);
    actor.send(toRun('none', []));

    expect(paused).toMatchObject({ title: 'Slow Kettle', isPlaying: false });
    expect(readMusic(actor)).toMatchObject({ title: 'Sunday Socks', isPlaying: true });
  });

  it('leaves your own music paused after a routine that kept it on and in which you paused it', async () => {
    const { actor, report } = await startMusicPlayer({ catalog });
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Sunday Socks'), index: 0 });
    report({ type: 'soundPlaying' });
    actor.send(toRun('running', ['morning']));

    actor.send({ type: 'pauseRequested' });
    actor.send(toRun('none', []));

    expect(readMusic(actor)).toMatchObject({ title: 'Sunday Socks', isPlaying: false });
  });

  it('leaves your own music paused after the routine when you had paused it before', async () => {
    const { actor, report } = await startMusicPlayer({ catalog, playlists: [calm] });
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Sunday Socks'), index: 0 });
    report({ type: 'soundPlaying' });
    actor.send({ type: 'pauseRequested' });

    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Slow Kettle'));
    const inRun = readMusic(actor);
    actor.send(toRun('none', []));

    expect(inRun.isPlaying).toBe(true);
    expect(readMusic(actor)).toMatchObject({ title: 'Sunday Socks', isPlaying: false });
  });

  it('leaves your own music paused after a routine that you paused and stopped', async () => {
    const { actor, report } = await startMusicPlayer({ catalog, playlists: [calm] });
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Sunday Socks'), index: 0 });
    report({ type: 'soundPlaying' });
    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Slow Kettle'));

    actor.send(toRun('paused', ['morning'], { layers: [calmLayer] }));
    actor.send(toRun('none', []));

    expect(readMusic(actor)).toMatchObject({ title: 'Sunday Socks', isPlaying: false });
  });

  it('keeps your own music on in a routine without music of its own', async () => {
    const { actor, commands } = await startMusicPlayer({ catalog });
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Sunday Socks'), index: 0 });

    actor.send(toRun('running', ['morning'], { isWaiting: true }));
    actor.send(toRun('running', ['morning']));
    actor.send(toRun('none', []));

    expect(readMusic(actor)).toMatchObject({ title: 'Sunday Socks', isPlaying: true });
    expect(commands).toEqual([]);
  });

  it('goes on at once when you resume a routine while the app still says its name', async () => {
    const { actor, report } = await startMusicPlayer({ catalog });
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Sunday Socks'), index: 0 });
    report({ type: 'soundPlaying' });
    actor.send(toRun('running', ['morning'], { isWaiting: true }));
    actor.send(toRun('paused', ['morning']));
    const inPause = readMusic(actor);

    actor.send(toRun('running', ['morning'], { isWaiting: true }));

    expect(inPause.isPlaying).toBe(false);
    expect(readMusic(actor)).toMatchObject({ title: 'Sunday Socks', isPlaying: true });
  });

  it('goes on after a routine that you paused and resumed at a step with Calm', async () => {
    const { actor, report } = await startMusicPlayer({ catalog, playlists: [calm] });
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Sunday Socks'), index: 0 });
    report({ type: 'soundPlaying' });
    actor.send(toRun('running', ['morning']));
    actor.send(toRun('paused', ['morning']));

    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Slow Kettle'));
    const inCalm = readMusic(actor);
    actor.send(toRun('none', []));

    expect(inCalm.isPlaying).toBe(true);
    expect(readMusic(actor)).toMatchObject({ title: 'Sunday Socks', isPlaying: true });
  });
});

describe('your own music during a routine', () => {
  it('refuses a track and a playlist of the library, and keeps the music of the routine', async () => {
    const { actor } = await startMusicPlayer({ catalog, playlists: [calm] });
    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Slow Kettle'));

    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Sunday Socks'), index: 0 });
    const afterTrack = readMusic(actor);
    actor.send({ type: 'messageClosed' });
    const places = [{ key: 'second-cup', track: toTestTrack('Second Cup') }];
    const playlist = { id: focus.id, order: 'inOrder' as const, places, startKey: null };
    actor.send({ type: 'playlistRequested', playlist });

    const kept = { title: 'Slow Kettle', isPlaying: true, message: 'runPlaying' };
    expect(afterTrack).toMatchObject(kept);
    expect(readMusic(actor)).toMatchObject(kept);
  });

  it('refuses play in the music bar when a routine with "No music" stopped your own music', async () => {
    const { actor } = await startMusicPlayer({ catalog });
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Sunday Socks'), index: 0 });
    actor.send(toRun('running', ['morning'], { layers: [silentLayer] }));

    actor.send({ type: 'playRequested' });

    expect(readMusic(actor)).toMatchObject({
      title: 'Sunday Socks',
      isPlaying: false,
      message: 'runPlaying',
    });
  });

  it('plays while the routine is paused, and Calm plays again when the routine goes on', async () => {
    const { actor, report } = await startMusicPlayer({ catalog, playlists: [calm] });
    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Slow Kettle'));
    report({ type: 'soundMoved', seconds: 42 });
    actor.send(toRun('paused', ['morning'], { layers: [calmLayer] }));

    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Sunday Socks'), index: 0 });
    const inPause = readMusic(actor);
    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
    const afterPause = readMusic(actor);
    actor.send(toRun('none', []));

    expect(inPause).toMatchObject({ title: 'Sunday Socks', isPlaying: true });
    expect(afterPause).toMatchObject({ title: 'Slow Kettle', isPlaying: true, seconds: 42 });
    expect(readMusic(actor)).toMatchObject({ title: 'Sunday Socks', isPlaying: true });
  });

  it('drops a playlist that is not ready yet when the routine goes on', async () => {
    const loading = Promise.withResolvers<typeof catalog>();
    const listTracks = vi.fn().mockReturnValue(loading.promise).mockResolvedValueOnce(catalog);
    const { actor } = await startMusicPlayer({ listTracks, playlists: [calm] });
    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Slow Kettle'));
    actor.send(toRun('paused', ['morning'], { layers: [calmLayer] }));
    const places = [{ key: 'second-cup', track: toTestTrack('Second Cup') }];
    const playlist = { id: focus.id, order: 'inOrder' as const, places, startKey: null };
    actor.send({ type: 'playlistRequested', playlist });

    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
    loading.resolve(catalog);
    await loading.promise;
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(listTracks).toHaveBeenCalledTimes(2);
    expect(readMusic(actor)).toMatchObject({ title: 'Slow Kettle', isPlaying: true });
  });
});
