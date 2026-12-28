import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import { toDayAndTimeHistory, toUserDate } from '../day-and-time/user-date.helpers';
import { toFinishedListFilter } from '../list-query/finished-filter.helpers';
import { toQueriedItems } from '../list-query/list-items.helpers';
import type { CatalogTrack } from '../music-library/music-library.domain';
import { toShownTitle } from '../music-library/track-title.helpers';
import {
  defaultTracksPerPage,
  type FoundTracksInput,
  type LibraryTrack,
  type TrackDay,
  type TrackDayInput,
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
  const { history, today } = toTrackDay({ dayAndTimeHistory, deviceTimeZone, now });
  const addedDates = toAddedDates(tracks, history);
  const query = { filter: toFinishedListFilter(trackFieldSet, filter), sorts };
  const searchedTracks = toSearchedTracks(tracks, search);
  return toQueriedItems(query, searchedTracks, {
    fields: trackFields,
    moment: { addedDates, today },
    compareTies: compareTracksByTitle,
  });
}

export function toTrackDay({ dayAndTimeHistory, deviceTimeZone, now }: TrackDayInput): TrackDay {
  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  return { history, today: toUserDate(history, now) };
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

export function compareTracksByTitle(first: LibraryTrack, second: LibraryTrack): number {
  return (
    textOrder.compare(first.shownTitle, second.shownTitle) ||
    textOrder.compare(first.addedAt, second.addedAt) ||
    textOrder.compare(first.path, second.path)
  );
}

function toAddedDates(tracks: LibraryTrack[], history: DayAndTimeHistory): Map<string, string> {
  const dates = new Map<string, string>();

  for (const { addedAt } of tracks) {
    if (!dates.has(addedAt)) {
      const date = toUserDate(history, addedAt);
      dates.set(addedAt, date);
    }
  }

  return dates;
}

function toSearchedTracks(tracks: LibraryTrack[], search: string): LibraryTrack[] {
  const text = search.trim().normalize('NFC').toLocaleLowerCase();
  return tracks.filter(({ shownTitle, artist, album }) =>
    [shownTitle, artist, album].some(value => (value ?? '').toLocaleLowerCase().includes(text))
  );
}
