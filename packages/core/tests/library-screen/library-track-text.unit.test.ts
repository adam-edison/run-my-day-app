import { describe, expect, it } from 'vitest';

import type { TrackFilter, TrackSort } from '../../src/library-screen/library-screen.domain';
import { toLibraryTracks, toTrackDay } from '../../src/library-screen/library-tracks.helpers';
import {
  toQueryProperties,
  toTrackQueryText,
  toTrackText,
} from '../../src/library-screen/track-text.helpers';
import {
  toCatalogTrack,
  toFilter,
  toRangeCondition,
} from '../_fixtures/library-screen/library-tracks';

describe('values of a track in the library list', () => {
  it.each<{ name: string; filter: TrackFilter; sorts: TrackSort[]; text: string }>([
    { name: 'no filter and no sort', filter: toFilter(), sorts: [], text: '' },
    {
      name: 'BPM is between 80 and 90',
      filter: toFilter(toRangeCondition('bpm', { lowest: 80, highest: 90 })),
      sorts: [],
      text: '88 BPM',
    },
    {
      name: 'BPM is at least 80 AND year is at least 2000',
      filter: toFilter(
        { type: 'condition', property: 'bpm', operator: 'greaterThanOrEqualTo', value: 80 },
        { type: 'condition', property: 'year', operator: 'greaterThanOrEqualTo', value: 2000 }
      ),
      sorts: [],
      text: '88 BPM · 2020',
    },
    {
      name: 'BPM is at least 80, sorted by mood and BPM',
      filter: toFilter({
        type: 'condition',
        property: 'bpm',
        operator: 'greaterThanOrEqualTo',
        value: 80,
      }),
      sorts: [
        { property: 'mood', direction: 'ascending' },
        { property: 'bpm', direction: 'descending' },
      ],
      text: '88 BPM',
    },
    {
      name: 'BPM is between no lowest and no highest',
      filter: toFilter(toRangeCondition('bpm', {})),
      sorts: [],
      text: '',
    },
    {
      name: 'a year in a group inside a group',
      filter: toFilter({
        type: 'group',
        match: 'any',
        conditions: [
          {
            type: 'group',
            match: 'all',
            conditions: [toRangeCondition('year', { lowest: 2000 })],
          },
          toRangeCondition('bpm', { highest: 90 }),
        ],
      }),
      sorts: [],
      text: '2020 · 88 BPM',
    },
    {
      name: 'the title, the artist, and the length, which the row always shows',
      filter: toFilter(toRangeCondition('length', { lowest: 60 })),
      sorts: [
        { property: 'title', direction: 'ascending' },
        { property: 'artist', direction: 'ascending' },
      ],
      text: '',
    },
    {
      name: 'a sort by genre and date added',
      filter: toFilter(),
      sorts: [
        { property: 'genre', direction: 'ascending' },
        { property: 'addedAt', direction: 'descending' },
      ],
      text: 'Piano, Folk · Added Dec 1',
    },
  ])('shows "$text" for $name', ({ filter, sorts, text }) => {
    const [track] = toLibraryTracks([
      toCatalogTrack('a.mp3', {
        title: 'Slow Kettle',
        artist: 'Mara Lindqvist',
        genres: ['Piano', 'Folk'],
        bpm: 88,
        year: 2020,
        mood: null,
        addedAt: '2026-12-01T17:00:00.000Z',
      }),
    ]);
    const day = toTrackDay({
      dayAndTimeHistory: [],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-22T17:00:00.000Z',
    });

    const properties = toQueryProperties(filter, sorts);

    expect(track && toTrackQueryText(track, properties, day)).toBe(text);
  });

  it('shows a made title, the year of an older date, and no text for a missing tag', () => {
    const [track] = toLibraryTracks([
      toCatalogTrack('01 - first coffee.mp3', {
        lengthInSeconds: 65.4,
        addedAt: '2025-03-04T17:00:00.000Z',
      }),
    ]);
    const day = toTrackDay({
      dayAndTimeHistory: [],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-22T17:00:00.000Z',
    });
    const properties = ['title', 'length', 'addedAt', 'genre', 'bpm', 'key'] as const;

    const texts = properties.map(property => track && toTrackText(track, property, day));

    expect(texts).toEqual(['First Coffee', '1:05', 'Mar 4 2025', '', '', '']);
  });
});
