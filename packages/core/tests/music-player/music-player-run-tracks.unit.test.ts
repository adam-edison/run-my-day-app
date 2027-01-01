import { describe, expect, it, vi } from 'vitest';

import { readMusic, startMusicPlayer, toRun } from '../_fixtures/music-player/started-player';
import { toCatalogOf } from '../_fixtures/music-queue/kitchen';
import { toTestPlaylist, toTestTrack } from '../_fixtures/playlist/test-playlist';

const calm = toTestPlaylist('Calm', [toTestTrack('Slow Kettle'), toTestTrack('Green Hour')]);
const catalog = toCatalogOf('Slow Kettle', 'Green Hour', 'Second Cup', 'Sunday Socks');
const calmLayer = { key: 'calm', music: { type: 'playlist' as const, playlistId: calm.id } };

describe('the tracks of the music of a routine', () => {
  it('plays the first track again after the last one', async () => {
    const { actor, report } = await startMusicPlayer({ catalog, playlists: [calm] });
    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Slow Kettle'));

    actor.send({ type: 'nextRequested' });
    const last = readMusic(actor);
    report({ type: 'soundEnded' });

    expect(last.title).toBe('Green Hour');
    expect(readMusic(actor)).toMatchObject({ title: 'Slow Kettle', isPlaying: true });
  });

  it('plays every track again after the last one of a shuffled playlist', async () => {
    const shuffled = { ...calm, order: 'shuffle' as const };
    const { actor, report } = await startMusicPlayer({ catalog, playlists: [shuffled] });
    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
    await vi.waitFor(() => expect(readMusic(actor).title).not.toBeNull());

    report({ type: 'soundEnded' });
    report({ type: 'soundEnded' });
    const first = readMusic(actor).title;
    report({ type: 'soundEnded' });
    const second = readMusic(actor).title;

    expect([first, second].sort()).toEqual(['Green Hour', 'Slow Kettle']);
  });

  it('plays an archived playlist', async () => {
    const archived = { ...calm, isArchived: true };
    const { actor } = await startMusicPlayer({ catalog, playlists: [archived] });

    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));

    await vi.waitFor(() =>
      expect(readMusic(actor)).toMatchObject({ title: 'Slow Kettle', isPlaying: true })
    );
  });

  it('repeats the one track of a step', async () => {
    const track = toTestTrack('Second Cup');
    const { actor, report, started } = await startMusicPlayer({ catalog });
    const layers = [{ key: 'read', music: { type: 'track' as const, track } }];
    actor.send(toRun('running', ['morning'], { layers }));
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Second Cup'));

    report({ type: 'soundEnded' });

    expect(readMusic(actor)).toMatchObject({ title: 'Second Cup', isPlaying: true });
    expect(started).toHaveLength(2);
  });

  it('names the track of a step that has no file, and plays nothing', async () => {
    const track = toTestTrack('Lost Song');
    const { actor } = await startMusicPlayer({ catalog });
    const layers = [{ key: 'read', music: { type: 'track' as const, track } }];

    actor.send(toRun('running', ['morning'], { layers }));

    await vi.waitFor(() =>
      expect(readMusic(actor)).toMatchObject({
        title: null,
        message: { type: 'fileMissing', title: 'Lost Song' },
      })
    );
  });

  it('keeps the music bar when access to the folder is refused, and asks again on play', async () => {
    const { actor, report, started } = await startMusicPlayer({ catalog, playlists: [calm] });
    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Slow Kettle'));

    report({ type: 'accessRefused' });
    const refused = readMusic(actor);
    actor.send({ type: 'playRequested' });

    expect(refused).toMatchObject({
      title: 'Slow Kettle',
      isPlaying: false,
      message: 'noAccess',
    });
    expect(started).toHaveLength(2);
  });

  it.each([
    { state: 'has no tracks', playlists: [toTestPlaylist('Calm', [])], message: 'emptyPlaylist' },
    { state: 'cannot be read', playlists: [], message: 'playlistUnread' },
  ])('says why nothing plays when the playlist $state', async ({ playlists, message }) => {
    const { actor } = await startMusicPlayer({ catalog, playlists });
    const playlistId = playlists[0]?.id ?? calm.id;
    const layers = [{ key: 'calm', music: { type: 'playlist' as const, playlistId } }];

    actor.send(toRun('running', ['morning'], { layers }));

    await vi.waitFor(() => expect(readMusic(actor)).toMatchObject({ title: null, message }));
  });
});
