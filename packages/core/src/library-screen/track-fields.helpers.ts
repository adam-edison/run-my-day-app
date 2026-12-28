import {
  dateField,
  numberRangeField,
  optionListField,
  textField,
  valuesField,
} from '../list-query/list-field-types.helpers';
import type { ListFieldDefinition, ListFieldSet } from '../list-query/list-query.domain';
import { toListValues } from '../list-query/list-values.helpers';
import {
  type LibraryTrack,
  missingTagSchema,
  type MissingTag,
  type TrackMoment,
  type TrackProperty,
  type TrackValueProperty,
} from './library-screen.domain';

const trackValues: Record<TrackValueProperty, (track: LibraryTrack) => string[]> = {
  artist: track => toSingleValue(track.artist),
  album: track => toSingleValue(track.album),
  genre: track => track.genres,
  mood: track => toSingleValue(track.mood),
  key: track => toSingleValue(track.key),
  language: track => toSingleValue(track.language),
};

export const trackFields: Record<TrackProperty, ListFieldDefinition<LibraryTrack, TrackMoment>> = {
  missingMetadata: optionListField(missingTagSchema, toMissingTags),
  title: textField(track => track.shownTitle),
  artist: valuesField(trackValues.artist),
  album: valuesField(trackValues.album),
  genre: valuesField(trackValues.genre),
  mood: valuesField(trackValues.mood),
  year: numberRangeField(track => track.year),
  bpm: numberRangeField(track => track.bpm),
  key: valuesField(trackValues.key),
  language: valuesField(trackValues.language),
  length: numberRangeField(track => Math.round(track.lengthInSeconds)),
  addedAt: dateField(
    (track, moment) => moment.addedDates.get(track.addedAt) ?? null,
    track => track.addedAt
  ),
};

export const trackFieldSet: ListFieldSet<TrackProperty> = {
  fields: trackFields,
  firstProperty: 'title',
};

export function toTrackValues(tracks: LibraryTrack[], property: TrackProperty): string[] {
  if (!isTrackValueProperty(property)) {
    return [];
  }

  const values = tracks.flatMap(trackValues[property]);
  return toListValues(values);
}

function toMissingTags(track: LibraryTrack): MissingTag[] {
  return missingTagSchema.options.filter(tag =>
    tag === 'genre' ? track.genres.length === 0 : track[tag] === null
  );
}

function isTrackValueProperty(property: TrackProperty): property is TrackValueProperty {
  return property in trackValues;
}

function toSingleValue(value: string | null): string[] {
  return value === null ? [] : [value];
}
