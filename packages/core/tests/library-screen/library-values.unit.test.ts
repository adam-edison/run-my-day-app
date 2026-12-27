import { describe, expect, it } from 'vitest';

import { toFoundTracks, toLibraryTracks } from '../../src/library-screen/library-tracks.helpers';
import { toTrackValues, trackFieldSet } from '../../src/library-screen/track-fields.helpers';
import { toFoundListValues, toToggledListValues } from '../../src/list-query/list-values.helpers';
import { toListOperators } from '../../src/list-query/filter-conditions.helpers';
import {
  toCatalogTrack,
  toFilter,
  toFoundTracksInput,
} from '../_fixtures/library-screen/library-tracks';

describe('values of the library filters', () => {
  it.each([
    ['isAnyOf', ['Rock'], ['Slow Kettle']],
    ['isAnyOf', ['Pop', 'Jazz'], ['Green Hour', 'Slow Kettle']],
    ['isNoneOf', ['Rock'], ['First Coffee', 'Green Hour']],
    ['isAnyOf', [], ['First Coffee', 'Green Hour', 'Slow Kettle']],
    ['isEmpty', undefined, ['First Coffee']],
    ['isNotEmpty', undefined, ['Green Hour', 'Slow Kettle']],
  ] as const)('lists for genre %s %j the tracks %j', (operator, genres, titles) => {
    const tracks = [
      toCatalogTrack('a.mp3', { title: 'Slow Kettle', genres: ['Rock', 'Pop'] }),
      toCatalogTrack('b.mp3', { title: 'Green Hour', genres: ['Jazz'] }),
      toCatalogTrack('c.mp3', { title: 'First Coffee' }),
    ];
    const filter = toFilter({
      type: 'condition',
      property: 'genre',
      operator,
      ...(genres && { value: [...genres] }),
    });

    const found = toFoundTracks(toFoundTracksInput(tracks, { filter }));

    expect(found.map(track => track.shownTitle)).toEqual(titles);
  });

  it('finds the tracks of an artist or of a genre in an Or group', () => {
    const tracks = [
      toCatalogTrack('a.mp3', { title: 'By Ada', artist: 'Ada' }),
      toCatalogTrack('b.mp3', { title: 'Jazz Song', artist: 'Zoe', genres: ['Jazz'] }),
      toCatalogTrack('c.mp3', { title: 'Other', artist: 'Zoe', genres: ['Rock'] }),
    ];
    const filter = toFilter({
      type: 'group',
      match: 'any',
      conditions: [
        { type: 'condition', property: 'artist', operator: 'isAnyOf', value: ['Ada'] },
        { type: 'condition', property: 'genre', operator: 'isAnyOf', value: ['Jazz'] },
      ],
    });

    const found = toFoundTracks(toFoundTracksInput(tracks, { filter }));

    expect(found.map(track => track.shownTitle)).toEqual(['By Ada', 'Jazz Song']);
  });

  it('finds "Hip-Hop" and "Hip-hop" when "Hip-Hop" is chosen', () => {
    const tracks = [
      toCatalogTrack('a.mp3', { title: 'Capital', genres: ['Hip-Hop'] }),
      toCatalogTrack('b.mp3', { title: 'Small', genres: ['Hip-hop'] }),
      toCatalogTrack('c.mp3', { title: 'Other', genres: ['Jazz'] }),
    ];
    const filter = toFilter({
      type: 'condition',
      property: 'genre',
      operator: 'isAnyOf',
      value: ['Hip-Hop'],
    });

    const found = toFoundTracks(toFoundTracksInput(tracks, { filter }));

    expect(found.map(track => track.shownTitle)).toEqual(['Capital', 'Small']);
  });

  it('lists each genre of a track once from A to Z, and keeps a genre with a comma whole', () => {
    const tracks = toLibraryTracks([
      toCatalogTrack('a.mp3', { genres: ['Rock', 'Pop'] }),
      toCatalogTrack('b.mp3', { genres: ['Folk, World, & Country', 'Rock'] }),
      toCatalogTrack('c.mp3'),
    ]);

    expect(toTrackValues(tracks, 'genre')).toEqual(['Folk, World, & Country', 'Pop', 'Rock']);
  });

  it('lists spellings that differ in capital letters once, with the most common spelling', () => {
    const tracks = toLibraryTracks([
      toCatalogTrack('a.mp3', { genres: ['Hip-hop'] }),
      toCatalogTrack('b.mp3', { genres: ['Hip-Hop'] }),
      toCatalogTrack('c.mp3', { genres: ['Hip-Hop'] }),
    ]);

    expect(toTrackValues(tracks, 'genre')).toEqual(['Hip-Hop']);
  });

  it('lists "\u00c9lan" once when two files store its accent in different ways', () => {
    const tracks = toLibraryTracks([
      toCatalogTrack('a.mp3', { artist: '\u00c9lan' }),
      toCatalogTrack('b.mp3', { artist: 'E\u0301lan' }),
    ]);

    expect(toTrackValues(tracks, 'artist')).toHaveLength(1);
  });

  it.each([
    ['artist', 'Ada'],
    ['album', 'Morning'],
    ['genre', 'Jazz'],
    ['mood', 'calm'],
    ['key', 'Am'],
    ['language', 'eng'],
  ] as const)('lists for %s only "%s", and offers no text condition', (property, value) => {
    const tracks = toLibraryTracks([
      toCatalogTrack('a.mp3', {
        title: 'Slow Kettle',
        artist: 'Ada',
        album: 'Morning',
        genres: ['Jazz'],
        mood: 'calm',
        key: 'Am',
        language: 'eng',
      }),
    ]);

    expect(toTrackValues(tracks, property)).toEqual([value]);
    expect(toListOperators(trackFieldSet, property)).toEqual([
      'isAnyOf',
      'isNoneOf',
      'isEmpty',
      'isNotEmpty',
    ]);
  });

  it('finds "Survivor" for the search " SURV "', () => {
    expect(toFoundListValues(['Ada', 'Survivor'], ' SURV ')).toEqual(['Survivor']);
  });

  it('adds a value that is not chosen, and removes a chosen value with other capital letters', () => {
    expect(toToggledListValues(['Rock'], 'Pop')).toEqual(['Rock', 'Pop']);
    expect(toToggledListValues(['Rock', 'Hip-Hop'], 'Hip-hop')).toEqual(['Rock']);
  });
});
