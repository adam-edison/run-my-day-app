import { describe, expect, it } from 'vitest';

import {
  toFoundTracks,
  toLibraryTracks,
  toTrackPage,
  toTracksPerPage,
} from '../../src/library-screen/library-tracks.helpers';
import { toCatalogTrack, toFoundTracksInput } from '../_fixtures/library-screen/library-tracks';

describe('library order and pages', () => {
  it.each([
    ['ascending', ['By Ada', 'By Zoe', 'No Artist']],
    ['descending', ['By Zoe', 'By Ada', 'No Artist']],
  ] as const)('puts a track with no artist last in %s artist order', (direction, titles) => {
    const tracks = [
      toCatalogTrack('a.mp3', { title: 'No Artist' }),
      toCatalogTrack('b.mp3', { title: 'By Zoe', artist: 'Zoe' }),
      toCatalogTrack('c.mp3', { title: 'By Ada', artist: 'Ada' }),
    ];

    const found = toFoundTracks(
      toFoundTracksInput(tracks, { sorts: [{ property: 'artist', direction }] })
    );

    expect(found.map(track => track.shownTitle)).toEqual(titles);
  });

  it('sorts by the genres of a track in the order of its file, with no genre last', () => {
    const tracks = [
      toCatalogTrack('a.mp3', { title: 'No Genre' }),
      toCatalogTrack('b.mp3', { title: 'Rock First', genres: ['Rock', 'Ambient'] }),
      toCatalogTrack('c.mp3', { title: 'Pop Only', genres: ['Pop'] }),
    ];

    const found = toFoundTracks(
      toFoundTracksInput(tracks, { sorts: [{ property: 'genre', direction: 'ascending' }] })
    );

    expect(found.map(track => track.shownTitle)).toEqual(['Pop Only', 'Rock First', 'No Genre']);
  });

  it('orders tracks by title and then by date added when no sort is chosen', () => {
    const tracks = [
      toCatalogTrack('late.mp3', { title: 'Same', addedAt: '2026-12-03T08:00:00.000Z' }),
      toCatalogTrack('early.mp3', { title: 'Same', addedAt: '2026-12-02T08:00:00.000Z' }),
      toCatalogTrack('04 - alpha.mp3'),
    ];

    const found = toFoundTracks(toFoundTracksInput(tracks, { sorts: [] }));

    expect(found.map(track => track.path)).toEqual(['04 - alpha.mp3', 'early.mp3', 'late.mp3']);
  });

  it.each([
    [1, 1, 100, 1],
    [3, 201, 250, 3],
    [9, 201, 250, 3],
  ])('shows for page %i of 250 tracks the tracks %i to %i on page %i', (requested, ...shown) => {
    const tracks = Array.from({ length: 250 }, (_, index) => toCatalogTrack(`${index}.mp3`));

    const page = toTrackPage(toLibraryTracks(tracks), requested, 100);

    expect([page.firstPosition, page.lastPosition, page.pageNumber]).toEqual(shown);
    expect(page.pageCount).toBe(3);
  });

  it.each([
    ['50', 50],
    ['500', 500],
    ['75', 100],
    [null, 100],
  ])('reads the saved tracks per page %j as %i', (saved, tracksPerPage) => {
    expect(toTracksPerPage(saved)).toBe(tracksPerPage);
  });
});
