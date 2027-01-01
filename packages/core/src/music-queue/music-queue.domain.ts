import type { CatalogTrack } from '../music-library/music-library.domain';
import type { Playlist, PlaylistTrack } from '../playlist/playlist.domain';

export type MusicFile = Pick<CatalogTrack, 'folderId' | 'path'>;

export type MusicSource =
  { type: 'library' } | { type: 'playlist'; playlistId: string; isShuffled?: boolean };

export interface PlaylistPlace {
  key: string;
  track: PlaylistTrack;
}

export interface QueuedTrack extends PlaylistPlace {
  playlistTrack: PlaylistTrack | null;
  file: MusicFile;
}

export interface MusicQueue {
  source: MusicSource;
  tracks: QueuedTrack[];
  index: number;
}

export interface PlaylistRequest extends Pick<Playlist, 'id' | 'order'> {
  places: PlaylistPlace[];
  startKey: string | null;
}

export interface PlaylistQueueInput extends PlaylistRequest {
  files: ReadonlyMap<string, CatalogTrack>;
  random: () => number;
}
