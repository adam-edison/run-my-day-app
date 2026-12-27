import { describe, expect, it } from 'vitest';

import { toFoundTracks } from '../../src/library-screen/library-tracks.helpers';
import {
  toCatalogTrack,
  toFilter,
  toFoundTracksInput,
} from '../_fixtures/library-screen/library-tracks';

describe('library search and filters', () => {
  it.each([
    ['isAnyOf', ['artist', 'genre'], ['Green Hour']],
    ['isAnyOf', ['artist', 'mood'], ['Green Hour', 'Slow Kettle']],
    ['isNoneOf', ['artist'], ['Slow Kettle']],
    ['isAnyOf', [], ['Green Hour', 'Slow Kettle']],
  ] as const)('lists for missing metadata %s %j the tracks %j', (operator, tags, titles) => {
    const allTags = {
      artist: 'Ada',
      album: 'Morning',
      genres: ['Jazz'],
      mood: 'calm',
      year: 2020,
      bpm: 90,
      key: 'Am',
      language: 'eng',
    };
    const tracks = [
      toCatalogTrack('a.mp3', { ...allTags, title: 'Slow Kettle', mood: null }),
      toCatalogTrack('b.mp3', { ...allTags, title: 'Green Hour', artist: null }),
    ];
    const filter = toFilter({
      type: 'condition',
      property: 'missingMetadata',
      operator,
      value: [...tags],
    });

    const found = toFoundTracks(toFoundTracksInput(tracks, { filter }));

    expect(found.map(track => track.shownTitle)).toEqual(titles);
  });

  it('counts a track with a cleaned-up file name as missing its title', () => {
    const tracks = [
      toCatalogTrack('01 - first coffee.mp3'),
      toCatalogTrack('b.mp3', { title: 'Green Hour' }),
    ];
    const filter = toFilter({
      type: 'condition',
      property: 'missingMetadata',
      operator: 'isAnyOf',
      value: ['title'],
    });

    const found = toFoundTracks(toFoundTracksInput(tracks, { filter }));

    expect(found.map(track => track.shownTitle)).toEqual(['First Coffee']);
  });

  it.each([
    ['first cof', 'First Coffee'],
    ['SURVIVOR', 'Burning Heart'],
    [' morning ', 'Slow Kettle'],
    ['\u00e9lan', '\u00c9lan Vital'],
    ['e\u0301lan', '\u00c9lan Vital'],
  ])('finds for the search "%s" only "%s"', (search, title) => {
    const tracks = [
      toCatalogTrack('01 - first coffee.mp3'),
      toCatalogTrack('b.mp3', { title: 'Burning Heart', artist: 'Survivor' }),
      toCatalogTrack('c.mp3', { title: 'Slow Kettle', album: 'Morning' }),
      toCatalogTrack('d.mp3', { title: 'Green Hour', genres: ['Jazz'] }),
      toCatalogTrack('e.mp3', { title: 'Night Drive', mood: 'energizing' }),
      toCatalogTrack('E\u0301lan vital.mp3'),
    ];

    const found = toFoundTracks(toFoundTracksInput(tracks, { search }));

    expect(found.map(track => track.shownTitle)).toEqual([title]);
  });

  it.each(['jazz', 'energizing'])(
    'lists no track for the search "%s" that is only in its genre or mood',
    search => {
      const tracks = [
        toCatalogTrack('d.mp3', { title: 'Green Hour', genres: ['Jazz'] }),
        toCatalogTrack('e.mp3', { title: 'Night Drive', mood: 'energizing' }),
      ];

      const found = toFoundTracks(toFoundTracksInput(tracks, { search }));

      expect(found).toEqual([]);
    }
  );

  it('finds the track added at 10 PM in New York on 2026-12-21 for that date', () => {
    const tracks = [
      toCatalogTrack('a.mp3', { title: 'Late', addedAt: '2026-12-22T03:00:00.000Z' }),
      toCatalogTrack('b.mp3', { title: 'Noon', addedAt: '2026-12-22T17:00:00.000Z' }),
    ];
    const filter = toFilter({
      type: 'condition',
      property: 'addedAt',
      operator: 'is',
      value: '2026-12-21',
    });

    const found = toFoundTracks(toFoundTracksInput(tracks, { filter }));

    expect(found.map(track => track.shownTitle)).toEqual(['Late']);
  });
});
