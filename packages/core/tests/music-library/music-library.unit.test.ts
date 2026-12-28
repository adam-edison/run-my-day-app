import { describe, expect, it } from 'vitest';

import {
  hasRoomForMusicFolder,
  isAudioFile,
  toCatalogTracks,
  toScannedFile,
} from '../../src/music-library/music-library.helpers';

describe('scanned music files', () => {
  it('turns every tag of "Eye of the Tiger" into a track', () => {
    const tags = {
      title: 'Eye of the Tiger',
      artist: 'Survivor',
      album: 'Eye of the Tiger',
      albumArtist: 'Various Artists',
      discNumber: 1,
      trackNumber: 3,
      genres: ['Rock'],
      year: 1982,
      bpm: 109,
      key: 'Cm',
      language: 'eng',
      mood: 'energizing',
      lengthInSeconds: 245.6,
    };

    expect(toScannedFile('folder-1', 'Music/Eye of the Tiger.mp3', tags)).toEqual({
      type: 'track',
      track: {
        folderId: 'folder-1',
        path: 'Music/Eye of the Tiger.mp3',
        title: 'Eye of the Tiger',
        artist: 'Survivor',
        album: 'Eye of the Tiger',
        albumArtist: 'Various Artists',
        discNumber: 1,
        trackNumber: 3,
        genres: ['Rock'],
        year: 1982,
        bpm: 109,
        key: 'Cm',
        language: 'eng',
        mood: 'energizing',
        lengthInSeconds: 245.6,
      },
    });
  });

  it('adds a file whose only tag is its length, with every other tag blank', () => {
    expect(toScannedFile('folder-1', 'no-tags.mp3', { lengthInSeconds: 200 })).toEqual({
      type: 'track',
      track: {
        folderId: 'folder-1',
        path: 'no-tags.mp3',
        title: null,
        artist: null,
        album: null,
        albumArtist: null,
        discNumber: null,
        trackNumber: null,
        genres: [],
        year: null,
        bpm: null,
        key: null,
        language: null,
        mood: null,
        lengthInSeconds: 200,
      },
    });
  });

  it('does not add a file with no length', () => {
    expect(toScannedFile('folder-1', 'live.mp3', { title: 'Live' })).toEqual({
      type: 'unadded',
      file: { folderId: 'folder-1', path: 'live.mp3', reason: 'noLength' },
    });
  });

  it('does not add a file with a length of zero', () => {
    expect(toScannedFile('folder-1', 'empty.wav', { lengthInSeconds: 0 })).toEqual({
      type: 'unadded',
      file: { folderId: 'folder-1', path: 'empty.wav', reason: 'noLength' },
    });
  });

  it('leaves a blank title and a zero year blank, keeps two genres apart, and rounds a BPM of 127.6', () => {
    const tags = {
      title: '   ',
      genres: ['Rock', ' ', ' Pop '],
      year: 0,
      bpm: 127.6,
      lengthInSeconds: 200,
    };

    expect(toScannedFile('folder-1', 'mix.mp3', tags)).toMatchObject({
      track: { title: null, genres: ['Rock', 'Pop'], year: null, bpm: 128 },
    });
  });

  it('keeps the first added date of a known file, and dates a new file by the scan', () => {
    const blankTags = {
      title: null,
      artist: null,
      album: null,
      albumArtist: null,
      discNumber: null,
      trackNumber: null,
      genres: [],
      year: null,
      bpm: null,
      key: null,
      language: null,
      mood: null,
      lengthInSeconds: 200,
    };
    const tracks = [
      { folderId: 'folder-1', path: 'known.mp3', ...blankTags },
      { folderId: 'folder-1', path: 'new.mp3', ...blankTags },
    ];

    const catalogTracks = toCatalogTracks(tracks, {
      addedAtByPath: new Map([['known.mp3', '2026-12-01T08:00:00.000Z']]),
      scannedAt: '2026-12-21T09:00:00.000Z',
    });

    expect(catalogTracks.map(track => [track.path, track.addedAt])).toEqual([
      ['known.mp3', '2026-12-01T08:00:00.000Z'],
      ['new.mp3', '2026-12-21T09:00:00.000Z'],
    ]);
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
      problem: null,
    }));

    expect(hasRoomForMusicFolder(folders)).toBe(true);
  });

  it('refuses a 21st music folder', () => {
    const folders = Array.from({ length: 20 }, (_, index) => ({
      id: `folder-${index + 1}`,
      name: `Folder ${index + 1}`,
      problem: null,
    }));

    expect(hasRoomForMusicFolder(folders)).toBe(false);
  });
});

describe('hidden files', () => {
  it('skips the hidden files "._song.mp3" and "Rock/.mp3", and reads "Rock/song.mp3"', () => {
    const paths = ['._song.mp3', 'Rock/.mp3', 'Rock/song.mp3'];

    expect(paths.filter(isAudioFile)).toEqual(['Rock/song.mp3']);
  });
});
