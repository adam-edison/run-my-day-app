import type { CatalogTrack } from '../music-library/music-library.domain';
import type { PlaylistEntry, PlaylistTrack } from '../playlist/playlist.domain';

export interface TrackFile {
  entryId: string;
  details: PlaylistTrack;
  previousDetails: PlaylistTrack | null;
  knownDetails: PlaylistTrack[];
}

export interface LibraryFiles {
  savedFiles: TrackFile[];
  tracks: CatalogTrack[];
}

export interface PlaylistFilesInput extends LibraryFiles {
  entries: PlaylistEntry[];
}

export interface TrackFileScan {
  entries: PlaylistEntry[];
  savedFiles: TrackFile[];
  before: CatalogTrack[];
  after: CatalogTrack[];
}

export interface LibraryFile {
  file: CatalogTrack;
  details: PlaylistTrack;
}

export interface FileSearch {
  filesByDetails: ReadonlyMap<string, LibraryFile[]>;
  filesBySong: ReadonlyMap<string, LibraryFile[]>;
}

export interface EntryFile {
  shownTrack: PlaylistTrack;
  file: CatalogTrack | null;
}

export interface FileChange extends Pick<CatalogTrack, 'folderId' | 'path'> {
  trackBefore: CatalogTrack | null;
  isScanFinished: boolean;
}

export interface ChangedFile {
  before: CatalogTrack;
  after: CatalogTrack;
}

export interface LibraryFilesInterface {
  listTracks(): Promise<CatalogTrack[]>;
  listTrackFiles(): Promise<TrackFile[]>;
}

export type LibraryFilesEvent =
  { type: 'refreshed' } | { type: 'loaded'; library: LibraryFiles } | { type: 'loadFailed' };

export interface LibraryFilesMachineTypes {
  context: { library: LibraryFiles | null };
  events: LibraryFilesEvent;
}

export type TrackFileDetail = 'title' | 'artist' | 'album' | 'length' | 'fileName';

export interface TrackFileChange {
  detail: TrackFileDetail;
  before: string | null;
  after: string | null;
}

export interface ChangedTrack {
  id: string;
  title: string;
  playlistNames: string[];
  changes: TrackFileChange[];
}
