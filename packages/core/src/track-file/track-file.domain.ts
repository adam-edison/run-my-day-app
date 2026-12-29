import type { CatalogTrack } from '../music-library/music-library.domain';
import type { PlaylistEntry, PlaylistTrack } from '../playlist/playlist.domain';

export interface TrackFile {
  entryId: string;
  details: PlaylistTrack;
  previousDetails: PlaylistTrack | null;
  earlierDetails: PlaylistTrack[];
}

export interface TrackFileScan {
  entries: PlaylistEntry[];
  savedFiles: TrackFile[];
  tracks: CatalogTrack[];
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

export type ClosestFileSearch = (details: PlaylistTrack) => PlaylistTrack;

export interface ComparedText {
  text: string;
  letterCounts: Uint16Array;
}

export type TextComparison = (first: ComparedText, second: ComparedText) => number;

export interface ComparedFile {
  details: PlaylistTrack;
  position: number;
  texts: Record<'title' | 'artist' | 'album' | 'fileName', ComparedText>;
  seconds: number;
}

export interface FileDifference {
  file: ComparedFile;
  difference: number;
}
