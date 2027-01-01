import { describe, expect, it, vi } from 'vitest';

import { readMusic, startMusicPlayer, toRun } from '../_fixtures/music-player/started-player';
import { toCatalogOf } from '../_fixtures/music-queue/kitchen';
import { toTestPlaylist, toTestTrack } from '../_fixtures/playlist/test-playlist';

const calm = toTestPlaylist('Calm', [toTestTrack('Slow Kettle')]);
const catalog = toCatalogOf('Slow Kettle', 'Sunday Socks');
const calmLayer = { key: 'calm', music: { type: 'playlist' as const, playlistId: calm.id } };

describe('the music when Sleep starts', () => {
  it('pauses your own music until you press play', async () => {
    const { actor, report, store } = await startMusicPlayer({ catalog });
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Sunday Socks'), index: 0 });
    report({ type: 'soundPlaying' });

    actor.send({ type: 'sleepStarted' });
    const inSleep = readMusic(actor);
    const saved = store.saved;
    actor.send({ type: 'playRequested' });

    expect(inSleep).toMatchObject({ title: 'Sunday Socks', isPlaying: false });
    expect(saved).toMatchObject({ isWanted: false });
    expect(readMusic(actor)).toMatchObject({ title: 'Sunday Socks', isPlaying: true });
  });

  it.each([
    ['Sleep is told first', ['sleep', 'pause']],
    ['the pause of the routine is told first', ['pause', 'sleep']],
  ])('keeps your own music off when you resume the routine, and %s', async (_order, told) => {
    const { actor, report } = await startMusicPlayer({ catalog });
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Sunday Socks'), index: 0 });
    report({ type: 'soundPlaying' });
    actor.send(toRun('running', ['evening']));

    told.forEach(event =>
      actor.send(event === 'sleep' ? { type: 'sleepStarted' } : toRun('paused', ['evening']))
    );
    actor.send(toRun('running', ['evening']));
    actor.send(toRun('none', []));

    expect(readMusic(actor)).toMatchObject({ title: 'Sunday Socks', isPlaying: false });
  });

  it('plays the music of the routine when you resume it, and not your own music after it', async () => {
    const { actor, report } = await startMusicPlayer({ catalog, playlists: [calm] });
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Sunday Socks'), index: 0 });
    report({ type: 'soundPlaying' });
    actor.send(toRun('running', ['evening'], { layers: [calmLayer] }));
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Slow Kettle'));
    report({ type: 'soundPlaying' });

    actor.send({ type: 'sleepStarted' });
    actor.send(toRun('paused', ['evening'], { layers: [calmLayer] }));
    const inSleep = readMusic(actor);
    actor.send(toRun('running', ['evening'], { layers: [calmLayer] }));
    const resumed = readMusic(actor);
    actor.send(toRun('none', []));

    expect(inSleep).toMatchObject({ title: 'Slow Kettle', isPlaying: false });
    expect(resumed).toMatchObject({ title: 'Slow Kettle', isPlaying: true });
    expect(readMusic(actor)).toMatchObject({ title: 'Sunday Socks', isPlaying: false });
  });
});
