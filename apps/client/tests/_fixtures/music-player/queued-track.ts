import type { QueuedTrack } from '@run-my-day/core/music-player';

export function toQueuedTrack(title: string): QueuedTrack {
  const fileName = `${title.toLowerCase().replaceAll(' ', '-')}.mp3`;
  const track = { title, artist: 'Lumen Trio', album: 'Daylight', lengthInSeconds: 180, fileName };
  return {
    key: `music/${track.fileName}`,
    track,
    playlistTrack: null,
    file: { folderId: 'music', path: track.fileName },
  };
}
