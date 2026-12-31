import {
  type MissingTag,
  toDayText,
  type TrackDay,
  type TrackDetailProperty,
  type TrackPage,
  type TrackProperty,
  trackFieldSet,
  type TrackSortProperty,
} from '@run-my-day/core/library-screen';
import type { FilePlays } from '@run-my-day/core/track-play';

import type { TrackDetail, TrackDetailValue } from './music-library.domain';
import type { FilterFields, SortFields } from '../list-query/list-query.domain';
import { toTrackCountText } from './music-library.messages';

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

const detailLabels: Record<TrackDetailProperty, string> = {
  ...sortLabels,
  albumArtist: 'Album artist',
  discNumber: 'Disc number',
  trackNumber: 'Track number',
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

export const trackDetailLines: readonly (readonly TrackDetail[])[] = [
  [toTrackDetail('title')],
  [toTrackDetail('artist')],
  [toTrackDetail('album')],
  [toTrackDetail('albumArtist')],
  [toTrackDetail('discNumber'), toTrackDetail('trackNumber')],
  [toTrackDetail('genre'), toTrackDetail('mood')],
  [toTrackDetail('year'), toTrackDetail('bpm')],
  [toTrackDetail('key'), toTrackDetail('language')],
  [toTrackDetail('length'), toTrackDetail('addedAt')],
];

const NOT_LOADED = '\u00A0';

export function toPlayValues(plays: FilePlays | null, day: TrackDay): TrackDetailValue[] {
  if (plays === null) {
    return [
      { label: 'Plays', text: NOT_LOADED },
      { label: 'Last played', text: NOT_LOADED },
    ];
  }

  const { playCount, lastPlayedAt } = plays;
  return [
    { label: 'Plays', text: numberFormat.format(playCount) },
    { label: 'Last played', text: lastPlayedAt === null ? '' : toDayText(lastPlayedAt, day) },
  ];
}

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

export function toMatchCountText(foundCount: number, trackCount: number): string {
  const total = toTrackCountText(trackCount);
  const verb = trackCount === 1 ? 'matches' : 'match';
  return `${numberFormat.format(foundCount)} of ${total} ${verb}`;
}

export function toTotalText(trackCount: number): string {
  return numberFormat.format(trackCount);
}

function toTrackDetail(property: TrackDetailProperty): TrackDetail {
  return { property, label: detailLabels[property] };
}
