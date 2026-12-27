import { describe, expect, it } from 'vitest';

import { toFoundTracks } from '../../src/library-screen/library-tracks.helpers';
import {
  toCatalogTrack,
  toFilter,
  toFoundTracksInput,
  toRangeCondition,
} from '../_fixtures/library-screen/library-tracks';

describe('ranges in library filters', () => {
  it.each([
    [{ lowest: 120, highest: 140 }, ['Green Hour', 'Slow Kettle']],
    [{ lowest: 121, highest: 139 }, []],
    [{ lowest: 130 }, ['Green Hour']],
    [{ highest: 130 }, ['Slow Kettle']],
    [{ lowest: 140, highest: 120 }, []],
    [{}, ['First Coffee', 'Green Hour', 'Slow Kettle']],
  ])('finds for BPM is between %j the tracks %j', (range, titles) => {
    const tracks = [
      toCatalogTrack('a.mp3', { title: 'Slow Kettle', bpm: 120 }),
      toCatalogTrack('b.mp3', { title: 'Green Hour', bpm: 140 }),
      toCatalogTrack('c.mp3', { title: 'First Coffee', bpm: null }),
    ];
    const filter = toFilter(toRangeCondition('bpm', range));

    const found = toFoundTracks(toFoundTracksInput(tracks, { filter }));

    expect(found.map(track => track.shownTitle)).toEqual(titles);
  });

  it('finds the tracks of 3:00 and 4:00 for a length between 180 and 240 seconds', () => {
    const tracks = [
      toCatalogTrack('a.mp3', { title: 'Shorter', lengthInSeconds: 179 }),
      toCatalogTrack('b.mp3', { title: 'Three', lengthInSeconds: 180 }),
      toCatalogTrack('c.mp3', { title: 'Four', lengthInSeconds: 240.4 }),
      toCatalogTrack('d.mp3', { title: 'Longer', lengthInSeconds: 241 }),
    ];
    const filter = toFilter(toRangeCondition('length', { lowest: 180, highest: 240 }));

    const found = toFoundTracks(toFoundTracksInput(tracks, { filter }));

    expect(found.map(track => track.shownTitle)).toEqual(['Four', 'Three']);
  });

  it('finds the tracks from 1980 and 1989 for a year between 1980 and 1989', () => {
    const tracks = [
      toCatalogTrack('a.mp3', { title: 'First', year: 1980 }),
      toCatalogTrack('b.mp3', { title: 'Last', year: 1989 }),
      toCatalogTrack('c.mp3', { title: 'Later', year: 1990 }),
      toCatalogTrack('d.mp3', { title: 'No year', year: null }),
    ];
    const filter = toFilter(toRangeCondition('year', { lowest: 1980, highest: 1989 }));

    const found = toFoundTracks(toFoundTracksInput(tracks, { filter }));

    expect(found.map(track => track.shownTitle)).toEqual(['First', 'Last']);
  });

  it('finds the tracks in either range when a group matches any of its conditions', () => {
    const tracks = [
      toCatalogTrack('a.mp3', { title: 'Fast', bpm: 150, lengthInSeconds: 500 }),
      toCatalogTrack('b.mp3', { title: 'Short', bpm: 80, lengthInSeconds: 100 }),
      toCatalogTrack('c.mp3', { title: 'Neither', bpm: 80, lengthInSeconds: 500 }),
    ];
    const bpm = toRangeCondition('bpm', { lowest: 140, highest: 160 });
    const length = toRangeCondition('length', { lowest: 60, highest: 120 });
    const filter = toFilter({ type: 'group', match: 'any', conditions: [bpm, length] });

    const found = toFoundTracks(toFoundTracksInput(tracks, { filter }));

    expect(found.map(track => track.shownTitle)).toEqual(['Fast', 'Short']);
  });
});
