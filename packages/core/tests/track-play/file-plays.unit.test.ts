import { describe, expect, it } from 'vitest';

import { findTrackFiles } from '../../src/track-file/track-file';
import { findFilePlays, toPlayedTracks } from '../../src/track-play/track-play';
import { toTestPlaylist } from '../_fixtures/playlist/test-playlist';
import { toTestFile } from '../_fixtures/track-file/test-file';

const tiger = {
  title: 'Eye of the Tiger',
  artist: 'Survivor',
  album: 'Eye of the Tiger',
  lengthInSeconds: 245,
};

const slowKettle = {
  title: 'Slow Kettle',
  artist: 'Mara Lindqvist',
  album: 'Tides',
  lengthInSeconds: 227,
};

describe('the plays of a file', () => {
  it('keeps the 12 plays of "Eye of the Tiger" after the phone file gets a new name', async () => {
    const track = { ...tiger, fileName: 'Eye of the Tiger.mp3' };
    const { entries } = toTestPlaylist('Workout', [track]);
    const renamed = toTestFile('Music/Gym/01 - Eye of the Tiger.mp3', tiger);
    const tracks = [renamed];
    const savedFiles = await findTrackFiles({ entries, savedFiles: [], tracks });
    const lastPlayedAt = '2026-12-20T08:00:00.000Z';
    const playedTracks = [{ track, playCount: 12, lastPlayedAt }];
    const phone = { file: renamed, entries, savedFiles, tracks, playedTracks, earlierDetails: [] };

    const plays = await findFilePlays(phone);

    expect(plays).toEqual({ playCount: 12, lastPlayedAt });
  });

  it('shows the plays of the phone for the FLAC file that the laptop plays', async () => {
    const track = { ...tiger, fileName: 'Eye of the Tiger.mp3' };
    const { entries } = toTestPlaylist('Workout', [track]);
    const flac = toTestFile('Rock/Survivor - Eye of the Tiger.flac', tiger);
    const lastPlayedAt = '2026-12-20T08:00:00.000Z';

    const plays = await findFilePlays({
      file: flac,
      entries,
      savedFiles: [],
      tracks: [flac],
      playedTracks: [{ track, playCount: 12, lastPlayedAt }],
      earlierDetails: [],
    });

    expect(plays).toEqual({ playCount: 12, lastPlayedAt });
  });

  it('counts a track in two playlists and in two folders once, with the same number for each file', async () => {
    const track = { ...slowKettle, fileName: 'slow-kettle.mp3' };
    const first = toTestFile('A/slow-kettle.mp3', slowKettle);
    const second = toTestFile('B/slow-kettle.mp3', slowKettle);
    const input = {
      entries: [toTestPlaylist('Kitchen', [track]), toTestPlaylist('Focus', [track])].flatMap(
        playlist => playlist.entries
      ),
      savedFiles: [],
      tracks: [first, second],
      playedTracks: [{ track, playCount: 4, lastPlayedAt: '2026-12-20T08:00:00.000Z' }],
      earlierDetails: [],
    };

    const firstPlays = await findFilePlays({ ...input, file: first });
    const secondPlays = await findFilePlays({ ...input, file: second });

    expect(firstPlays.playCount).toBe(4);
    expect(secondPlays.playCount).toBe(4);
  });

  it('keeps the plays of the same song on two albums apart, and shows 0 for a file without plays', async () => {
    const tides = toTestFile('tides.mp3', slowKettle);
    const best = toTestFile('best.mp3', { ...slowKettle, album: 'Best Of' });
    const unplayed = toTestFile('unplayed.mp3', { ...slowKettle, album: 'Live' });
    const lastPlayedAt = '2026-12-20T08:00:00.000Z';
    const input = {
      entries: [],
      savedFiles: [],
      tracks: [tides, best, unplayed],
      playedTracks: [
        { track: { ...slowKettle, fileName: 'tides.mp3' }, playCount: 4, lastPlayedAt },
        {
          track: { ...slowKettle, album: 'Best Of', fileName: 'best.mp3' },
          playCount: 1,
          lastPlayedAt,
        },
      ],
      earlierDetails: [],
    };

    expect((await findFilePlays({ ...input, file: tides })).playCount).toBe(4);
    expect((await findFilePlays({ ...input, file: best })).playCount).toBe(1);
    expect(await findFilePlays({ ...input, file: unplayed })).toEqual({
      playCount: 0,
      lastPlayedAt: null,
    });
  });

  it('adds the plays from before a new name, and shows the latest day', async () => {
    const file = toTestFile('07 Slow Kettle.mp3', slowKettle);

    const plays = await findFilePlays({
      file,
      entries: [],
      savedFiles: [],
      tracks: [file],
      playedTracks: [
        {
          track: { ...slowKettle, fileName: '07 Slow Kettle.mp3' },
          playCount: 1,
          lastPlayedAt: '2026-12-22T08:00:00.000Z',
        },
        {
          track: { ...slowKettle, fileName: 'slow-kettle.mp3' },
          playCount: 4,
          lastPlayedAt: '2026-12-20T08:00:00.000Z',
        },
      ],
      earlierDetails: [{ ...slowKettle, fileName: 'slow-kettle.mp3' }],
    });

    expect(plays).toEqual({ playCount: 5, lastPlayedAt: '2026-12-22T08:00:00.000Z' });
  });

  it('joins the plays of two tracks whose lengths differ by 0.2 seconds', () => {
    const track = { ...slowKettle, fileName: 'slow-kettle.mp3' };

    const played = toPlayedTracks([
      { track, playCount: 2, lastPlayedAt: '2026-12-22T08:00:00.000Z' },
      {
        track: { ...track, lengthInSeconds: 227.2 },
        playCount: 3,
        lastPlayedAt: '2026-12-20T08:00:00.000Z',
      },
    ]);

    expect([...played.values()]).toMatchObject([
      { playCount: 5, lastPlayedAt: '2026-12-22T08:00:00.000Z' },
    ]);
  });
});
