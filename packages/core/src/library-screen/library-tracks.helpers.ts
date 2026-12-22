import { toDayAndTimeHistory, toUserDate } from '../day-and-time/user-date.helpers';
import { toFinishedListFilter } from '../list-query/finished-filter.helpers';
import { toQueriedItems } from '../list-query/list-items.helpers';
import type { CatalogTrack } from '../music-library/music-library.domain';
import { toShownTitle } from '../music-library/track-title.helpers';
import {
  defaultTracksPerPage,
  type FoundTracksInput,
  type LibraryTrack,
  type TrackPage,
  type TracksPerPage,
  tracksPerPageChoices,
} from './library-screen.domain';
import { trackFields, trackFieldSet } from './track-fields.helpers';

const textOrder = new Intl.Collator();

export function toLibraryTracks(tracks: CatalogTrack[]): LibraryTrack[] {
  return tracks.map(track => ({ ...track, shownTitle: toShownTitle(track) }));
}

export function toFoundTracks({
  tracks,
  dayAndTimeHistory,
  search,
  filter,
  sorts,
  deviceTimeZone,
  now,
}: FoundTracksInput): LibraryTrack[] {
  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  const today = toUserDate(history, now);
  const query = { filter: toFinishedListFilter(trackFieldSet, filter), sorts };
  const searchedTracks = toSearchedTracks(tracks, search);
  return toQueriedItems(query, searchedTracks, {
    fields: trackFields,
    moment: { history, today },
    compareTies,
  });
}

export function toTrackPage(
  tracks: LibraryTrack[],
  requestedPage: number,
  tracksPerPage: TracksPerPage
): TrackPage {
  const filledPageCount = Math.ceil(tracks.length / tracksPerPage);
  const pageCount = Math.max(1, filledPageCount);
  const pageNumber = Math.min(requestedPage, pageCount);
  const start = (pageNumber - 1) * tracksPerPage;
  const pageTracks = tracks.slice(start, start + tracksPerPage);
  return {
    tracks: pageTracks,
    firstPosition: pageTracks.length === 0 ? 0 : start + 1,
    lastPosition: start + pageTracks.length,
    pageNumber,
    pageCount,
  };
}

export function toTracksPerPage(storedChoice: string | null): TracksPerPage {
  return (
    tracksPerPageChoices.find(choice => String(choice) === storedChoice) ?? defaultTracksPerPage
  );
}

function toSearchedTracks(tracks: LibraryTrack[], search: string): LibraryTrack[] {
  const text = search.trim().toLocaleLowerCase();
  return tracks.filter(({ shownTitle, artist, album, genre, mood }) =>
    [shownTitle, artist, album, genre, mood].some(value =>
      (value ?? '').toLocaleLowerCase().includes(text)
    )
  );
}

function compareTies(first: LibraryTrack, second: LibraryTrack): number {
  return (
    textOrder.compare(first.shownTitle, second.shownTitle) ||
    textOrder.compare(first.addedAt, second.addedAt) ||
    textOrder.compare(first.path, second.path)
  );
}
