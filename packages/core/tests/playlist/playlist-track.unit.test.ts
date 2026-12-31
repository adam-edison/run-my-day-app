import { describe, expect, it } from 'vitest';

import {
  toPlaylistTrack,
  toPlaylistTrackTitle,
  toTotalLengthText,
  toTrackLengthText,
} from '../../src/playlist/playlist';
import { toTestTrack } from '../_fixtures/playlist/test-playlist';

const secondCup = {
  folderId: 'music',
  path: 'Lumen Trio/Daylight/second-cup.mp3',
  title: 'Second Cup',
  artist: 'Lumen Trio',
  album: 'Daylight',
  albumArtist: null,
  discNumber: null,
  trackNumber: null,
  genres: ['Jazz'],
  year: 2021,
  bpm: null,
  key: null,
  language: null,
  mood: null,
  lengthInSeconds: 206,
  addedAt: '2026-12-20T08:00:00.000Z',
  isMissing: false,
};

describe('tracks in a playlist', () => {
  it('keeps the title, artist, album, length, and file name without the folder', () => {
    const track = toPlaylistTrack(secondCup);

    expect(track).toEqual({
      title: 'Second Cup',
      artist: 'Lumen Trio',
      album: 'Daylight',
      lengthInSeconds: 206,
      fileName: 'second-cup.mp3',
    });
  });

  it('is the same track when the same file is in another folder', () => {
    const copy = { ...secondCup, folderId: 'backup', path: 'second-cup.mp3' };

    expect(toPlaylistTrack(copy)).toEqual(toPlaylistTrack(secondCup));
  });

  it('replaces the null character that the server cannot store, and drops a tag with no other text', () => {
    const track = toPlaylistTrack({ ...secondCup, artist: 'Lumen\0Trio', album: '\0' });

    expect(track).toMatchObject({ artist: 'Lumen Trio', album: null });
  });

  it('shows a title made from the file name when the track has no title', () => {
    const track = { ...toTestTrack('Second Cup'), title: null, fileName: '02 - second_cup.mp3' };

    expect(toPlaylistTrackTitle(track)).toBe('Second Cup');
  });

  it.each([
    [178, '2:58'],
    [59.6, '1:00'],
    [3725, '1:02:05'],
  ])('shows a length of %d seconds as %s', (seconds, text) => {
    expect(toTrackLengthText(seconds)).toBe(text);
  });

  it.each([
    [[], '0 min'],
    [[20.4, 20.4], '41 s'],
    [[178, 206, 211, 185, 310], '18 min'],
    [[3600, 1210], '1 h 20 min'],
  ])('shows the total length of tracks with %j seconds as %s', (lengths, text) => {
    const entries = lengths.map(length => ({ track: toTestTrack('Second Cup', length) }));

    expect(toTotalLengthText(entries)).toBe(text);
  });
});
