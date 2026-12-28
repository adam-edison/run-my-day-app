import { describe, expect, it } from 'vitest';

import { createClosestFileSearch } from '../../src/track-file/closest-file.helpers';
import { toTestFile } from '../_fixtures/track-file/test-file';

describe('the closest file for a playlist track', () => {
  it('finds the MP3 file of "Eye of the Tiger" on the phone and the FLAC file on the laptop', () => {
    const tags = { title: 'Eye of the Tiger', artist: 'Survivor', album: 'Eye of the Tiger' };
    const track = { ...tags, lengthInSeconds: 245, fileName: 'Eye of the Tiger.mp3' };
    const otherSong = toTestFile('Music/Burning Heart.mp3', {
      title: 'Burning Heart',
      artist: 'Survivor',
      lengthInSeconds: 230,
    });
    const phoneSong = toTestFile('Music/Eye of the Tiger.mp3', { ...tags, lengthInSeconds: 245 });
    const laptopSong = toTestFile('Rock/Survivor - Eye of the Tiger.flac', {
      ...tags,
      lengthInSeconds: 245,
    });

    const onPhone = createClosestFileSearch([otherSong, phoneSong])(track);
    const onLaptop = createClosestFileSearch([otherSong, laptopSong])(track);

    expect(onPhone.fileName).toBe('Eye of the Tiger.mp3');
    expect(onLaptop.fileName).toBe('Survivor - Eye of the Tiger.flac');
  });

  it('finds "Open Road (Live)" for "Open Road" when the other files are by other artists', () => {
    const track = {
      title: 'Open Road',
      artist: 'Lumen Trio',
      album: 'Long Way Home',
      lengthInSeconds: 211,
      fileName: 'open-road.mp3',
    };
    const files = [
      toTestFile('calm-water.mp3', {
        title: 'Calm Water',
        artist: 'Zoe Park',
        album: 'Rivers',
        lengthInSeconds: 211,
      }),
      toTestFile('open-road-live.mp3', {
        title: 'Open Road (Live)',
        artist: 'Lumen Trio',
        album: 'Long Way Home (Tour)',
        lengthInSeconds: 290,
      }),
    ];

    expect(createClosestFileSearch(files)(track).title).toBe('Open Road (Live)');
  });

  it('finds the only file, even when none of its details are similar', () => {
    const track = {
      title: 'Open Road',
      artist: 'Lumen Trio',
      album: 'Long Way Home',
      lengthInSeconds: 211,
      fileName: 'open-road.mp3',
    };
    const onlyFile = toTestFile('xyz.wav', { title: 'Zzz', lengthInSeconds: 9 });

    expect(createClosestFileSearch([onlyFile])(track).fileName).toBe('xyz.wav');
  });

  it.each([
    { detail: 'title', near: { title: 'Open Roads' }, far: { title: 'Calm Water' } },
    { detail: 'artist', near: { artist: 'Lumen Trios' }, far: { artist: 'Zoe Park' } },
    { detail: 'album', near: { album: 'Long Way Homes' }, far: { album: 'Rivers' } },
    { detail: 'length', near: { lengthInSeconds: 212 }, far: { lengthInSeconds: 400 } },
    { detail: 'file name', near: { path: 'b/open-road2.mp3' }, far: { path: 'a/calm.mp3' } },
  ])('prefers the file with the smaller difference in the $detail', ({ near, far }) => {
    const tags = {
      title: 'Open Road',
      artist: 'Lumen Trio',
      album: 'Long Way Home',
      lengthInSeconds: 211,
    };
    const farFile = toTestFile('a/open-road.mp3', { ...tags, ...far });
    const nearFile = toTestFile('b/open-road.mp3', { ...tags, ...near });

    const found = createClosestFileSearch([farFile, nearFile])({
      ...tags,
      fileName: 'open-road.mp3',
    });

    const { title, artist, album, lengthInSeconds, path } = nearFile;
    const fileName = path.replace('b/', '');
    expect(found).toEqual({ title, artist, album, lengthInSeconds, fileName });
  });

  it('counts a missing artist on both sides as the same', () => {
    const track = {
      title: 'Demo',
      artist: null,
      album: 'Tapes',
      lengthInSeconds: 100,
      fileName: 'demo.mp3',
    };
    const files = [
      toTestFile('a/demo.mp3', {
        title: 'Demo',
        artist: 'Zoe Park',
        album: 'Tapes',
        lengthInSeconds: 100,
      }),
      toTestFile('b/demo.mp3', {
        title: 'Demo',
        artist: null,
        album: 'Tapes',
        lengthInSeconds: 101,
      }),
    ];

    expect(createClosestFileSearch(files)(track).artist).toBeNull();
  });

  it('finds the first of two equally close files by path, in both orders of the catalog', () => {
    const track = {
      title: 'Demo',
      artist: 'Zoe Park',
      album: 'Tapes',
      lengthInSeconds: 100,
      fileName: 'demo.mp3',
    };
    const tags = { title: 'Demo', artist: 'Zoe Park', album: 'Tapes', lengthInSeconds: 100 };
    const first = toTestFile('demo1.mp3', tags);
    const second = toTestFile('demo2.mp3', tags);

    expect(createClosestFileSearch([first, second])(track).fileName).toBe('demo1.mp3');
    expect(createClosestFileSearch([second, first])(track).fileName).toBe('demo1.mp3');
  });
});
