import { describe, expect, it } from 'vitest';

import { toKeyMove, toSliderValue } from '../../src/form/slider.helpers';

describe('moving a slider with the keyboard', () => {
  it.each([
    { key: 'ArrowRight', place: 65 },
    { key: 'ArrowUp', place: 65 },
    { key: 'ArrowLeft', place: 55 },
    { key: 'ArrowDown', place: 55 },
    { key: 'Home', place: 0 },
    { key: 'End', place: 180 },
    { key: 'Enter', place: 60 },
  ])('goes from 60 to $place with $key on a slider that ends at 180', ({ key, place }) => {
    const move = toKeyMove(key);

    const moved = toSliderValue(60 + move, 180);

    expect(moved).toBe(place);
  });

  it('stays on the slider near its start and its end', () => {
    expect(toSliderValue(-2, 180)).toBe(0);
    expect(toSliderValue(183, 180)).toBe(180);
  });
});
