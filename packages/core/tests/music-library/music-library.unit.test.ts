import { describe, expect, it } from 'vitest';

import {
  hasRoomForMusicFolder,
  isAudioFile,
  toCatalogTrack,
} from '../../src/music-library/music-library.helpers';

describe('music catalog tracks', () => {
  it('turns every tag of "Eye of the Tiger" into a catalog track', () => {
    const tags = {
      title: 'Eye of the Tiger',
      artist: 'Survivor',
      album: 'Eye of the Tiger',
      genres: ['Rock'],
      year: 1982,
      bpm: 109,
      key: 'Cm',
      language: 'eng',
      mood: 'energizing',
      lengthInSeconds: 245.6,
    };

    expect(toCatalogTrack('folder-1', 'Music/Eye of the Tiger.mp3', tags)).toEqual({
      folderId: 'folder-1',
      path: 'Music/Eye of the Tiger.mp3',
      title: 'Eye of the Tiger',
      artist: 'Survivor',
      album: 'Eye of the Tiger',
      genre: 'Rock',
      year: 1982,
      bpm: 109,
      key: 'Cm',
      language: 'eng',
      mood: 'energizing',
      lengthInSeconds: 245.6,
    });
  });

  it('adds a file with no tags, with every tag blank', () => {
    expect(toCatalogTrack('folder-1', 'no-tags.mp3', {})).toEqual({
      folderId: 'folder-1',
      path: 'no-tags.mp3',
      title: null,
      artist: null,
      album: null,
      genre: null,
      year: null,
      bpm: null,
      key: null,
      language: null,
      mood: null,
      lengthInSeconds: null,
    });
  });

  it('keeps the title blank and the artist when only the title tag is missing', () => {
    const track = toCatalogTrack('folder-1', 'Survivor.flac', { artist: 'Survivor' });

    expect([track.title, track.artist]).toEqual([null, 'Survivor']);
  });

  it('leaves blank text, a zero year, and a zero length blank', () => {
    const track = toCatalogTrack('folder-1', 'blank.mp3', {
      title: '   ',
      genres: ['', ' '],
      year: 0,
      lengthInSeconds: 0,
    });

    expect([track.title, track.genre, track.year, track.lengthInSeconds]).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });

  it('joins two genres and rounds a BPM of 127.6 to 128', () => {
    const track = toCatalogTrack('folder-1', 'mix.mp3', {
      genres: ['Rock', ' Pop '],
      bpm: 127.6,
    });

    expect([track.genre, track.bpm]).toEqual(['Rock, Pop', 128]);
  });
});

describe('music files', () => {
  it('reads MP3, M4A, AAC, FLAC, OGG, OGA, Opus, WAV, and WebM files in any letter case', () => {
    const paths = [
      'a.mp3',
      'b.M4A',
      'c.aac',
      'd.flac',
      'e.ogg',
      'f.oga',
      'g.opus',
      'h.wav',
      'i.webm',
    ];

    expect(paths.filter(isAudioFile)).toEqual(paths);
  });

  it('skips a text file, a cover image, a file named only ".mp3", and a file with no extension', () => {
    const paths = ['notes.txt', 'Album/cover.jpg', '.mp3', 'README'];

    expect(paths.filter(isAudioFile)).toEqual([]);
  });
});

describe('music folder limit', () => {
  it('allows a 20th music folder', () => {
    const folders = Array.from({ length: 19 }, (_, index) => ({
      id: `folder-${index + 1}`,
      name: `Folder ${index + 1}`,
    }));

    expect(hasRoomForMusicFolder(folders)).toBe(true);
  });

  it('refuses a 21st music folder', () => {
    const folders = Array.from({ length: 20 }, (_, index) => ({
      id: `folder-${index + 1}`,
      name: `Folder ${index + 1}`,
    }));

    expect(hasRoomForMusicFolder(folders)).toBe(false);
  });
});
