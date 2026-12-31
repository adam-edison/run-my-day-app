import { describe, expect, it } from 'vitest';

import {
  toLibraryQueue,
  toPlaylistQueue,
  toPreviousIndex,
  withoutCurrentTrack,
} from '../../src/music-queue/music-queue.helpers';
import { toCatalogOf, toFilesOf, toPlaces, toQueuedTitles } from '../_fixtures/music-queue/kitchen';

describe('tracks that play next', () => {
  it('plays the tracks below the pressed track of the library, as in the worked example', () => {
    const tracks = toCatalogOf('First Coffee', 'Green Hour', 'Harbor Lights', 'Slow Kettle');

    const queue = toLibraryQueue(tracks, 1);

    expect(toQueuedTitles(queue)).toEqual(['Green Hour', 'Harbor Lights', 'Slow Kettle']);
  });

  it('plays the playlist "Kitchen" in order, from the start or from the pressed track', () => {
    const titles = ['Sunday Socks', 'Second Cup', 'First Coffee', 'Lindenstrasse'];
    const kitchen = {
      id: 'kitchen',
      order: 'inOrder' as const,
      places: toPlaces(...titles),
      files: toFilesOf(toPlaces(...titles)),
      random: () => 0.5,
    };

    const fromStart = toPlaylistQueue({ ...kitchen, startKey: null });
    const fromFirstCoffee = toPlaylistQueue({ ...kitchen, startKey: 'First Coffee' });

    expect(toQueuedTitles(fromStart)).toEqual(titles);
    expect(toQueuedTitles(fromFirstCoffee)).toEqual(['First Coffee', 'Lindenstrasse']);
    expect(fromFirstCoffee.index).toBe(2);
  });

  it('plays each track of a shuffled playlist once, in the order that the random numbers give', () => {
    const titles = ['Sunday Socks', 'Second Cup', 'First Coffee', 'Lindenstrasse'];
    const numbers = [0.9, 0.2, 0.7, 0.1];

    const queue = toPlaylistQueue({
      id: 'kitchen',
      order: 'shuffle',
      places: toPlaces(...titles),
      startKey: null,
      files: toFilesOf(toPlaces(...titles)),
      random: () => numbers.shift() ?? 0,
    });

    expect(toQueuedTitles(queue)).toEqual([
      'Lindenstrasse',
      'Second Cup',
      'First Coffee',
      'Sunday Socks',
    ]);
  });

  it('plays the pressed track of a shuffled playlist first, and each other track once after it', () => {
    const titles = ['Sunday Socks', 'Second Cup', 'First Coffee', 'Lindenstrasse'];
    const numbers = [0.9, 0.2, 0.7];

    const queue = toPlaylistQueue({
      id: 'kitchen',
      order: 'shuffle',
      places: toPlaces(...titles),
      startKey: 'First Coffee',
      files: toFilesOf(toPlaces(...titles)),
      random: () => numbers.shift() ?? 0,
    });

    expect(queue.index).toBe(0);
    expect(toQueuedTitles(queue)).toEqual([
      'First Coffee',
      'Second Cup',
      'Lindenstrasse',
      'Sunday Socks',
    ]);
  });

  it('keeps both places of a track that is twice in a playlist', () => {
    const [socks, cup] = toPlaces('Sunday Socks', 'Second Cup');
    const again = { key: 'again', track: toPlaces('Sunday Socks')[0]?.track };
    const places = [socks, cup, again].flatMap(place =>
      place?.track === undefined ? [] : [{ key: place.key, track: place.track }]
    );

    const queue = toPlaylistQueue({
      id: 'kitchen',
      order: 'inOrder',
      places,
      startKey: 'again',
      files: toFilesOf(places),
      random: () => 0.5,
    });

    expect(queue.tracks.map(({ key }) => key)).toEqual(['Sunday Socks', 'Second Cup', 'again']);
    expect(queue.index).toBe(2);
  });

  it.each([
    [1, 10, 1],
    [1, 3, 0],
    [1, 2, 0],
    [0, 2, 0],
  ])('goes back from place %i at %i seconds to place %i', (index, seconds, expected) => {
    const queue = toLibraryQueue(toCatalogOf('Sunday Socks', 'Second Cup'), index);

    expect(toPreviousIndex(queue, seconds)).toBe(expected);
  });

  it('moves the next track into the place of a track that cannot be opened', () => {
    const queue = toLibraryQueue(toCatalogOf('Sunday Socks', 'Second Cup', 'First Coffee'), 1);

    const without = withoutCurrentTrack(queue);

    expect(toQueuedTitles(without)).toEqual(['First Coffee']);
    expect(without.index).toBe(1);
  });
});
