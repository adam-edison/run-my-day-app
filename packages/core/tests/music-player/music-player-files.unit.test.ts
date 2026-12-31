import { describe, expect, it, vi } from 'vitest';

import { toMusicPlayerState } from '../../src/music-player/music-player';
import { readMusic, startMusicPlayer } from '../_fixtures/music-player/started-player';
import { toTestFile } from '../_fixtures/track-file/test-file';

const openRoad = {
  title: 'Open Road',
  artist: 'Lumen Trio',
  album: 'Long Way Home',
  lengthInSeconds: 211,
  fileName: 'open-road.mp3',
};

describe('the file that plays for a track of a playlist', () => {
  it('plays and shows the 3:33 of "Open Road" from another album, and counts the play for the playlist track', async () => {
    const { fileName: _fileName, ...tags } = openRoad;
    const catalog = [
      toTestFile('Best/open road.flac', { ...tags, album: 'Best Of', lengthInSeconds: 213 }),
      toTestFile('open-road.mp3', { ...tags, title: 'Open Road (Live)' }),
    ];
    const { actor, started, plays, report } = await startMusicPlayer({ catalog });
    const places = [{ key: 'first', track: openRoad }];

    actor.send({
      type: 'playlistRequested',
      playlist: { id: 'kitchen', order: 'inOrder', places, startKey: null },
    });
    await vi.waitFor(() => expect(started).toHaveLength(1));
    report({ type: 'soundMoved', seconds: 30 });

    const { current } = toMusicPlayerState(actor.getSnapshot());
    expect(current?.track.lengthInSeconds).toBe(213);
    expect(started.map(({ file }) => file.path)).toEqual(['Best/open road.flac']);
    expect(plays).toEqual([openRoad]);
  });

  it('plays the file that the device remembered after its title changed', async () => {
    const { fileName: _fileName, ...tags } = openRoad;
    const catalog = [toTestFile('open-road.mp3', { ...tags, title: 'Long Road' })];
    const details = { ...openRoad, title: 'Long Road' };
    const savedFiles = [
      { entryId: 'first', details, previousDetails: null, knownDetails: [details] },
    ];
    const { actor } = await startMusicPlayer({ catalog, savedFiles });
    const places = [{ key: 'first', track: openRoad }];

    actor.send({
      type: 'playlistRequested',
      playlist: { id: 'kitchen', order: 'inOrder', places, startKey: null },
    });

    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Long Road'));
  });

  it('counts the end of a file of 10 seconds as a play of a playlist track of 200 seconds', async () => {
    const { fileName: _fileName, ...tags } = openRoad;
    const track = { ...openRoad, lengthInSeconds: 200 };
    const catalog = [toTestFile('short.mp3', { ...tags, lengthInSeconds: 10 })];
    const { actor, plays, report } = await startMusicPlayer({ catalog });

    actor.send({
      type: 'playlistRequested',
      playlist: { id: 'kitchen', order: 'inOrder', places: [{ key: 'a', track }], startKey: null },
    });
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Open Road'));
    report({ type: 'soundMoved', seconds: 9 });
    const playsBeforeEnd = plays.length;
    report({ type: 'soundEnded' });

    expect(playsBeforeEnd).toBe(0);
    expect(plays).toEqual([track]);
  });
});
