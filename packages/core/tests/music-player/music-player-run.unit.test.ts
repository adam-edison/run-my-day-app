import { describe, expect, it, vi } from 'vitest';

import {
  MusicStoreFake,
  readMusic,
  startMusicPlayer,
  toRun,
} from '../_fixtures/music-player/started-player';
import { toCatalogOf } from '../_fixtures/music-queue/kitchen';
import { toTestPlaylist, toTestTrack } from '../_fixtures/playlist/test-playlist';

const calm = toTestPlaylist('Calm', [toTestTrack('Slow Kettle'), toTestTrack('Green Hour')]);
const focus = toTestPlaylist('Focus', [toTestTrack('Second Cup')]);
const catalog = toCatalogOf('Slow Kettle', 'Green Hour', 'Second Cup', 'Sunday Socks');
const calmLayer = { key: 'calm', music: { type: 'playlist' as const, playlistId: calm.id } };
const focusLayer = { key: 'focus', music: { type: 'playlist' as const, playlistId: focus.id } };
const silentLayer = { key: 'rest', music: { type: 'silence' as const } };

describe('the music of a routine in the player', () => {
  it('plays Calm, then Focus from its beginning, and then Calm from where it stopped', async () => {
    const { actor, report, started } = await startMusicPlayer({
      catalog,
      playlists: [calm, focus],
    });

    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Slow Kettle'));
    report({ type: 'soundPlaying' });
    report({ type: 'soundMoved', seconds: 42 });
    actor.send(toRun('running', ['morning'], { layers: [calmLayer, focusLayer] }));
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Second Cup'));
    const inFocus = readMusic(actor);
    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));

    expect(inFocus).toMatchObject({ isPlaying: true, seconds: 0 });
    expect(readMusic(actor)).toMatchObject({
      title: 'Slow Kettle',
      isPlaying: true,
      seconds: 42,
    });
    expect(started.map(({ seconds, volume }) => [seconds, volume])).toEqual([
      [0, 0.6],
      [0, 0.6],
      [42, 0.6],
    ]);
  });

  it('starts Calm when the app has said the name of the routine', async () => {
    const { actor, started } = await startMusicPlayer({ catalog, playlists: [calm] });

    actor.send(toRun('running', ['morning'], { layers: [calmLayer], isWaiting: true }));
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Slow Kettle'));
    const startedWhileWaiting = started.length;
    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));

    expect(startedWhileWaiting).toBe(0);
    expect(readMusic(actor).isPlaying).toBe(true);
  });

  it('stays paused in the next steps when you pause the music, until you press play', async () => {
    const { actor } = await startMusicPlayer({ catalog, playlists: [calm, focus] });
    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Slow Kettle'));

    actor.send({ type: 'pauseRequested' });
    actor.send(toRun('running', ['morning'], { layers: [calmLayer, focusLayer] }));
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Second Cup'));
    const inFocus = readMusic(actor);
    actor.send({ type: 'playRequested' });
    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));

    expect(inFocus.isPlaying).toBe(false);
    expect(readMusic(actor)).toMatchObject({ title: 'Slow Kettle', isPlaying: true });
  });

  it('stops and hides the music bar when the routine ends and you had no own music', async () => {
    const { actor, report, commands } = await startMusicPlayer({ catalog, playlists: [calm] });
    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Slow Kettle'));
    report({ type: 'soundPlaying' });

    actor.send(toRun('none', []));

    expect(commands).toEqual(['stop']);
    expect(readMusic(actor)).toMatchObject({ title: null, isPlaying: false });
  });

  it('is silent during "No music", keeps the music bar, and goes on after it', async () => {
    const { actor } = await startMusicPlayer({ catalog, playlists: [calm] });
    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Slow Kettle'));

    actor.send(toRun('running', ['morning'], { layers: [calmLayer, silentLayer] }));
    const inRest = readMusic(actor);
    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));

    expect(inRest).toMatchObject({ title: 'Slow Kettle', isPlaying: false });
    expect(readMusic(actor)).toMatchObject({ title: 'Slow Kettle', isPlaying: true });
  });
});

describe('the music of a routine after a reload', () => {
  it('shows Calm at the same place, paused, and goes on with your own music later', async () => {
    const store = new MusicStoreFake();
    const before = await startMusicPlayer({ catalog, playlists: [calm], store });
    before.actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Sunday Socks'), index: 0 });
    before.report({ type: 'soundPlaying' });
    before.actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
    await vi.waitFor(() => expect(readMusic(before.actor).title).toBe('Slow Kettle'));
    before.report({ type: 'soundPlaying' });
    before.report({ type: 'soundMoved', seconds: 42 });
    before.actor.send({ type: 'pageHidden' });
    before.actor.stop();

    const { actor } = await startMusicPlayer({ catalog, playlists: [calm], store });
    actor.send(toRun('running', ['morning'], { layers: [calmLayer], isContinued: true }));
    const restored = readMusic(actor);
    actor.send({ type: 'playRequested' });
    const played = readMusic(actor);
    actor.send(toRun('none', []));

    expect(restored).toMatchObject({ title: 'Slow Kettle', isPlaying: false, seconds: 42 });
    expect(played.isPlaying).toBe(true);
    expect(readMusic(actor)).toMatchObject({ title: 'Sunday Socks', isPlaying: true });
    expect(store.savedLayerKeys).toEqual([null]);
  });

  it('plays Calm when the routine moves here from another device', async () => {
    const { actor } = await startMusicPlayer({ catalog, playlists: [calm] });
    actor.send(toRun('none', []));

    actor.send(toRun('running', ['morning'], { layers: [calmLayer], isContinued: true }));

    await vi.waitFor(() =>
      expect(readMusic(actor)).toMatchObject({ title: 'Slow Kettle', isPlaying: true })
    );
  });

  it('keeps your own music paused when the routine ends before you press play', async () => {
    const store = new MusicStoreFake();
    const before = await startMusicPlayer({ catalog, playlists: [calm], store });
    before.actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Sunday Socks'), index: 0 });
    before.report({ type: 'soundPlaying' });
    before.actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
    await vi.waitFor(() => expect(readMusic(before.actor).title).toBe('Slow Kettle'));
    before.report({ type: 'soundPlaying' });
    before.actor.stop();

    const { actor } = await startMusicPlayer({ catalog, playlists: [calm], store });
    actor.send(toRun('running', ['morning'], { layers: [calmLayer], isContinued: true }));
    actor.send(toRun('none', []));

    expect(readMusic(actor)).toMatchObject({ title: 'Sunday Socks', isPlaying: false });
  });

  it('follows a routine that the app opens with before the saved music is read', async () => {
    const store = new MusicStoreFake();
    const before = await startMusicPlayer({ catalog, playlists: [calm], store });
    before.actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
    await vi.waitFor(() => expect(readMusic(before.actor).title).toBe('Slow Kettle'));
    before.report({ type: 'soundPlaying' });
    before.actor.stop();

    const run = toRun('running', ['morning'], { layers: [calmLayer], isContinued: true });
    const { actor } = await startMusicPlayer({ catalog, playlists: [calm], store, firstRun: run });

    expect(readMusic(actor)).toMatchObject({ title: 'Slow Kettle', isPlaying: false });
  });
});
