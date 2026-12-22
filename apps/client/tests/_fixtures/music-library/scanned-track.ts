import type { ScannedTrack } from '@run-my-day/core/music-library';

export function toScannedTrack(folderId: string, path: string): ScannedTrack {
  return {
    folderId,
    path,
    title: null,
    artist: null,
    album: null,
    genre: null,
    year: null,
    bpm: null,
    key: null,
    language: null,
    mood: null,
    lengthInSeconds: 200,
  };
}
