import { describe, expect, it, vi } from 'vitest';

import { readMusic, startMusicPlayer } from '../_fixtures/music-player/started-player';
import { toTestFile } from '../_fixtures/track-file/test-file';

const openRoad = {
  title: 'Open Road',
  artist: 'Lumen Trio',
  album: 'Long Way Home',
  lengthInSeconds: 211,
  fileName: 'open-road.mp3',
};

const live = { ...openRoad, title: 'Open Road (Live)', lengthInSeconds: 290 };

describe('the file that plays for a track of a playlist', () => {
  it('plays and shows the closest file "Open Road (Live)", and counts the play for "Open Road"', async () => {
    const { fileName: _fileName, ...liveTags } = live;
    const catalog = [
      toTestFile('Live/open road (live).mp3', liveTags),
      toTestFile('Other/tide.mp3', { title: 'Tide', artist: 'Marlow', lengthInSeconds: 90 }),
    ];
    const { actor, started, plays, report } = await startMusicPlayer({ catalog });
    const places = [{ key: 'first', track: openRoad }];

    actor.send({
      type: 'playlistRequested',
      playlist: { id: 'kitchen', order: 'inOrder', places, startKey: null },
    });
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Open Road (Live)'));
    report({ type: 'soundMoved', seconds: 30 });

    expect(started.map(({ file }) => file.path)).toEqual(['Live/open road (live).mp3']);
    expect(plays).toEqual([openRoad]);
  });

  it('plays the file that the last scan saved, and not a file that is closer', async () => {
    const { fileName: _fileName, ...liveTags } = live;
    const catalog = [
      toTestFile('open road (live).mp3', liveTags),
      toTestFile('open-road.flac', { ...liveTags, title: 'Open Road', lengthInSeconds: 211 }),
    ];
    const details = { ...live, fileName: 'open road (live).mp3' };
    const savedFiles = [{ entryId: 'first', details, previousDetails: null, earlierDetails: [] }];
    const { actor, started } = await startMusicPlayer({ catalog, savedFiles });
    const places = [{ key: 'first', track: openRoad }];

    actor.send({
      type: 'playlistRequested',
      playlist: { id: 'kitchen', order: 'inOrder', places, startKey: null },
    });

    await vi.waitFor(() => expect(started).toHaveLength(1));
    expect(started[0]?.file.path).toBe('open road (live).mp3');
  });

  it('counts the end of a file of 10 seconds as a play of a playlist track of 200 seconds', async () => {
    const track = { ...openRoad, lengthInSeconds: 200 };
    const catalog = [toTestFile('short.mp3', { title: 'Open Road', lengthInSeconds: 10 })];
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
