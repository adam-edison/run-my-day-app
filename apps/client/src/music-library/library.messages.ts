import {
  type LibraryTrack,
  type MissingTag,
  type TrackPage,
  type TrackProperty,
  trackFieldSet,
  type TrackSortProperty,
} from '@run-my-day/core/library-screen';

import type { FilterFields, SortFields } from '../list-query/list-query.domain';
import { toTrackCountText } from './music-library.messages';

const SECONDS_PER_MINUTE = 60;

const numberFormat = new Intl.NumberFormat('en-US');

const tagLabels: Record<MissingTag, string> = {
  title: 'Title',
  artist: 'Artist',
  album: 'Album',
  genre: 'Genre',
  mood: 'Mood',
  year: 'Year',
  bpm: 'BPM',
  key: 'Key',
  language: 'Language',
};

const sortLabels: Record<TrackSortProperty, string> = {
  ...tagLabels,
  length: 'Length',
  addedAt: 'Date added',
};

const sortOrder: readonly TrackSortProperty[] = [
  'title',
  'artist',
  'album',
  'genre',
  'mood',
  'year',
  'bpm',
  'key',
  'language',
  'length',
  'addedAt',
];

export const trackSortFields: SortFields<TrackSortProperty> = {
  labels: sortLabels,
  order: sortOrder,
  noSortText: 'Sorted by title.',
};

export const trackFilterFields: FilterFields<TrackProperty> = {
  fieldSet: trackFieldSet,
  labels: { ...sortLabels, missingMetadata: 'Missing metadata' },
  order: ['missingMetadata', ...sortOrder],
  minuteFields: ['length'],
  optionLabels: tagLabels,
};

export function toFoundCountText(foundCount: number, trackCount: number): string {
  const total = toTrackCountText(trackCount);
  return foundCount === trackCount ? total : `${numberFormat.format(foundCount)} of ${total}`;
}

export function toPageRangeText(
  { firstPosition, lastPosition }: TrackPage,
  foundCount: number
): string {
  const first = numberFormat.format(firstPosition);
  const last = numberFormat.format(lastPosition);
  return `${first}–${last} of ${numberFormat.format(foundCount)}`;
}

export function toTrackDetailText({ artist, mood, lengthInSeconds }: LibraryTrack): string {
  const details = [artist, mood, toLengthText(lengthInSeconds)];
  return details.filter(detail => detail !== null).join(' · ');
}

function toLengthText(lengthInSeconds: number): string {
  const wholeSeconds = Math.round(lengthInSeconds);
  const minutes = Math.floor(wholeSeconds / SECONDS_PER_MINUTE);
  const seconds = String(wholeSeconds % SECONDS_PER_MINUTE).padStart(2, '0');
  return `${minutes}:${seconds}`;
}
