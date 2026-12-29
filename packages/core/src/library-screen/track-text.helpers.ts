import { toUserDate } from '../day-and-time/user-date.helpers';
import { toFinishedListFilter } from '../list-query/finished-filter.helpers';
import { toTrackLengthText } from '../playlist/playlist-track.helpers';
import { toMonthDayText } from '../task/due-text.helpers';
import type {
  LibraryTrack,
  TrackDay,
  TrackDetailProperty,
  TrackFilter,
  TrackProperty,
  TrackQueryProperty,
  TrackSort,
} from './library-screen.domain';
import { trackFieldSet } from './track-fields.helpers';

const alwaysShownProperties: readonly TrackProperty[] = [
  'title',
  'artist',
  'length',
  'missingMetadata',
];

const trackTexts: Record<TrackDetailProperty, (track: LibraryTrack, day: TrackDay) => string> = {
  title: track => track.shownTitle,
  artist: track => track.artist ?? '',
  album: track => track.album ?? '',
  albumArtist: track => track.albumArtist ?? '',
  discNumber: track => String(track.discNumber ?? ''),
  trackNumber: track => String(track.trackNumber ?? ''),
  genre: track => track.genres.join(', '),
  mood: track => track.mood ?? '',
  year: track => String(track.year ?? ''),
  bpm: track => String(track.bpm ?? ''),
  key: track => track.key ?? '',
  language: track => track.language ?? '',
  length: track => toTrackLengthText(track.lengthInSeconds),
  addedAt: (track, day) => toDayText(track.addedAt, day),
};

export function toQueryProperties(filter: TrackFilter, sorts: TrackSort[]): TrackQueryProperty[] {
  const finishedFilter = toFinishedListFilter(trackFieldSet, filter);
  const filterProperties = toFilterProperties(finishedFilter);
  const sortProperties = sorts.map(sort => sort.property);
  const properties = new Set([...filterProperties, ...sortProperties]);
  return [...properties].filter(isQueryProperty);
}

export function toTrackQueryText(
  track: LibraryTrack,
  properties: TrackQueryProperty[],
  day: TrackDay
): string {
  const texts = properties.map(property => {
    const text = toTrackText(track, property, day);
    return text === '' ? '' : toNamedText(property, text);
  });
  return texts.filter(text => text !== '').join(' · ');
}

export function toTrackText(
  track: LibraryTrack,
  property: TrackDetailProperty,
  day: TrackDay
): string {
  return trackTexts[property](track, day);
}

export function toDayText(moment: string, { history, today }: TrackDay): string {
  const date = toUserDate(history, moment);
  return toMonthDayText(date, today);
}

function toFilterProperties({ conditions }: TrackFilter): TrackProperty[] {
  return conditions.flatMap(item =>
    item.type === 'group' ? toFilterProperties(item) : [item.property]
  );
}

function isQueryProperty(property: TrackProperty): property is TrackQueryProperty {
  return !alwaysShownProperties.includes(property);
}

function toNamedText(property: TrackQueryProperty, text: string): string {
  if (property === 'bpm') {
    return `${text} BPM`;
  }

  return property === 'addedAt' ? `Added ${text}` : text;
}
