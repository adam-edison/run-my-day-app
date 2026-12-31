import { describe, expect, it } from 'vitest';

import { findPlaylistFiles } from '../../src/track-file/track-file';
import { toTestPlaylist } from '../_fixtures/playlist/test-playlist';
import { toTestFile } from '../_fixtures/track-file/test-file';

const openRoad = {
  title: 'Open Road',
  artist: 'Lumen Trio',
  album: 'Long Way Home',
  lengthInSeconds: 211,
};

describe('a file with the same title and artist as a playlist track', () => {
  it.each([
    { name: 'another title', tags: { title: 'Open Road (Live)' } },
    { name: 'another artist', tags: { artist: 'Zoe Park' } },
    { name: 'no title', tags: { title: null } },
    { name: 'no artist', tags: { artist: null } },
  ])('is not a file with $name', ({ tags }) => {
    const { entries } = toTestPlaylist('Kitchen', [{ ...openRoad, fileName: 'open-road.mp3' }]);
    const tracks = [toTestFile('open-road.mp3', { ...openRoad, ...tags })];

    expect(findPlaylistFiles({ entries, savedFiles: [], tracks }).size).toBe(0);
  });

  it('is a file with other capital letters, and an accent that is stored in another way', () => {
    const track = { ...openRoad, title: 'Caf\u00e9 Road', fileName: 'cafe.mp3' };
    const { entries } = toTestPlaylist('Kitchen', [track]);
    const tracks = [toTestFile('road.flac', { title: 'CAFE\u0301 ROAD', artist: 'lumen trio' })];

    expect(findPlaylistFiles({ entries, savedFiles: [], tracks }).size).toBe(1);
  });

  it('comes from the same album first, and then has the closest length', () => {
    const { entries } = toTestPlaylist('Kitchen', [{ ...openRoad, fileName: 'open-road.mp3' }]);
    const id = entries[0]?.id ?? '';
    const sameAlbum = toTestFile('album.flac', { ...openRoad, lengthInSeconds: 290 });
    const closeLength = toTestFile('close.flac', {
      ...openRoad,
      album: 'Best Of',
      lengthInSeconds: 213,
    });
    const farLength = toTestFile('a-far.flac', {
      ...openRoad,
      album: 'Best Of',
      lengthInSeconds: 250,
    });
    const others = [farLength, closeLength];

    const withAlbum = findPlaylistFiles({
      entries,
      savedFiles: [],
      tracks: [...others, sameAlbum],
    });
    const withoutAlbum = findPlaylistFiles({ entries, savedFiles: [], tracks: others });

    expect(withAlbum.get(id)?.path).toBe('album.flac');
    expect(withoutAlbum.get(id)?.path).toBe('close.flac');
  });

  it('is needed only when no file has the same five values, also for a track without tags', () => {
    const track = {
      title: null,
      artist: null,
      album: null,
      lengthInSeconds: 100,
      fileName: 'demo.mp3',
    };
    const { entries } = toTestPlaylist('Kitchen', [track]);
    const id = entries[0]?.id ?? '';
    const untagged = { title: null, artist: null, album: null };
    const tracks = [
      toTestFile('other.mp3', { ...untagged, lengthInSeconds: 100 }),
      toTestFile('Demos/demo.mp3', { ...untagged, lengthInSeconds: 100 }),
    ];

    const files = findPlaylistFiles({ entries, savedFiles: [], tracks });

    expect(files.get(id)?.path).toBe('Demos/demo.mp3');
  });
});
