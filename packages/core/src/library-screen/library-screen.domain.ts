import { z } from 'zod';

import type { DayAndTimeHistory, DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type {
  ListFilterEdit,
  ListGroup,
  ListSort,
  ListSortEdit,
} from '../list-query/list-query.domain';
import type { CatalogTrack } from '../music-library/music-library.domain';

export const missingTagSchema = z.enum([
  'title',
  'artist',
  'album',
  'genre',
  'mood',
  'year',
  'bpm',
  'key',
  'language',
]);

export type MissingTag = z.infer<typeof missingTagSchema>;

export type TrackSortProperty = MissingTag | 'length' | 'addedAt';

export type TrackProperty = TrackSortProperty | 'missingMetadata';

export type TrackDetailProperty = TrackSortProperty | 'albumArtist' | 'discNumber' | 'trackNumber';

export type TrackValueProperty = 'artist' | 'album' | 'genre' | 'mood' | 'key' | 'language';

export type TrackFilter = ListGroup<TrackProperty>;

export type TrackSort = ListSort<TrackSortProperty>;

export type TrackFilterEdit = ListFilterEdit<TrackProperty>;

export type TrackSortEdit = ListSortEdit<TrackSortProperty>;

export interface LibraryTrack extends CatalogTrack {
  shownTitle: string;
}

export type TrackQueryProperty = Exclude<TrackSortProperty, 'title' | 'artist' | 'length'>;

export type TrackGroupKind = 'artist' | 'album' | 'genre';

export type LibraryList = 'track' | TrackGroupKind;

export interface TrackGroupName {
  name: string | null;
  albumArtist: string | null;
}

export interface TrackGroup extends TrackGroupName {
  key: string;
  year: number | null;
  albumCount: number;
  tracks: LibraryTrack[];
}

export type TrackGroupItem =
  | ({ type: 'album' } & Pick<TrackGroup, 'key' | 'name' | 'year'>)
  | { type: 'track'; key: string; track: LibraryTrack; index: number };

export interface TrackDay {
  history: DayAndTimeHistory;
  today: string;
}

export interface TrackMoment {
  addedDates: ReadonlyMap<string, string>;
  today: string;
}

export const tracksPerPageChoices = [50, 100, 200, 500] as const;

export type TracksPerPage = (typeof tracksPerPageChoices)[number];

export const defaultTracksPerPage: TracksPerPage = 100;

export interface TrackCatalogInterface {
  listTracks(): Promise<CatalogTrack[]>;
}

export interface TrackDayAndTimeInterface {
  listDayAndTimeHistory(signal: AbortSignal): Promise<DayAndTimeVersion[]>;
}

export interface LibraryScreenPorts {
  catalog: TrackCatalogInterface;
  dayAndTimeApi: TrackDayAndTimeInterface;
}

export interface LibraryScreenContext {
  tracks: LibraryTrack[];
  dayAndTimeHistory: DayAndTimeVersion[];
  list: LibraryList;
  search: string;
  filter: TrackFilter;
  sorts: TrackSort[];
  pageNumber: number;
}

export type LibraryScreenEvent =
  | { type: 'loaded'; tracks: CatalogTrack[]; dayAndTimeHistory: DayAndTimeVersion[] }
  | { type: 'loadFailed' }
  | { type: 'refreshed' }
  | { type: 'listChosen'; list: LibraryList }
  | { type: 'searched'; search: string }
  | { type: 'filterEdited'; edit: TrackFilterEdit }
  | { type: 'sortsEdited'; edit: TrackSortEdit }
  | { type: 'queryCleared' }
  | { type: 'pageChosen'; pageNumber: number }
  | { type: 'tracksPerPageChanged' };

export interface LibraryScreenMachineTypes {
  context: LibraryScreenContext;
  events: LibraryScreenEvent;
}

export interface FoundTracksInput extends Pick<
  LibraryScreenContext,
  'tracks' | 'dayAndTimeHistory' | 'search' | 'filter' | 'sorts'
> {
  deviceTimeZone: string;
  now: string;
}

export type TrackDayInput = Pick<FoundTracksInput, 'dayAndTimeHistory' | 'deviceTimeZone' | 'now'>;

export interface TrackPage {
  tracks: LibraryTrack[];
  firstPosition: number;
  lastPosition: number;
  pageNumber: number;
  pageCount: number;
}
