import { describe, expect, it } from 'vitest';

import { toKeyMove, toPlaceInTrack } from '../../src/music-player/seek.helpers';

describe('moving inside a track with the keyboard', () => {
  it.each([
    { key: 'ArrowRight', place: 65 },
    { key: 'ArrowUp', place: 65 },
    { key: 'ArrowLeft', place: 55 },
    { key: 'ArrowDown', place: 55 },
    { key: 'Home', place: 0 },
    { key: 'End', place: 180 },
    { key: 'Enter', place: 60 },
  ])('goes from 60 to $place seconds with $key in a track of 180 seconds', ({ key, place }) => {
    const move = toKeyMove(key);

    const moved = toPlaceInTrack(60 + move, 180);

    expect(moved).toBe(place);
  });

  it('stays inside the track near its start and its end', () => {
    expect(toPlaceInTrack(-2, 180)).toBe(0);
    expect(toPlaceInTrack(183, 180)).toBe(180);
  });
});
