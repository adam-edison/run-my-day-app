import { toUserDate } from '../day-and-time/user-date.helpers';
import {
  dateField,
  numberField,
  optionListField,
  textField,
} from '../list-query/list-field-types.helpers';
import type { ListFieldDefinition, ListFieldSet } from '../list-query/list-query.domain';
import {
  type LibraryTrack,
  missingTagSchema,
  type MissingTag,
  type TrackMoment,
  type TrackProperty,
} from './library-screen.domain';

export const trackFields: Record<TrackProperty, ListFieldDefinition<LibraryTrack, TrackMoment>> = {
  missingMetadata: optionListField(missingTagSchema, toMissingTags),
  title: textField(track => track.shownTitle),
  artist: textField(track => track.artist),
  album: textField(track => track.album),
  genre: textField(track => track.genre),
  mood: textField(track => track.mood),
  year: numberField(track => track.year),
  bpm: numberField(track => track.bpm),
  key: textField(track => track.key),
  language: textField(track => track.language),
  length: numberField(track => Math.round(track.lengthInSeconds)),
  addedAt: dateField(
    (track, moment) => toUserDate(moment.history, track.addedAt),
    track => track.addedAt
  ),
};

export const trackFieldSet: ListFieldSet<TrackProperty> = {
  fields: trackFields,
  firstProperty: 'title',
};

function toMissingTags(track: LibraryTrack): MissingTag[] {
  return missingTagSchema.options.filter(tag => track[tag] === null);
}
