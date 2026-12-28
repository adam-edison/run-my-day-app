import type { ScannedTrack } from '../../../src/music-library/music-library.domain';

export function toScannedTrack(folderId: string, path: string): ScannedTrack {
  return {
    folderId,
    path,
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
}
