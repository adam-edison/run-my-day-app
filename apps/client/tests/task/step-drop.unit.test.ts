import { describe, expect, it } from 'vitest';

import { toDropSpot } from '../../src/task/step-drop.helpers';

describe('where a dragged step goes', () => {
  it('stays in its place while it is less than half over the next step', () => {
    const others = [
      { height: 50, groupKey: null },
      { height: 50, groupKey: null },
    ];

    expect(toDropSpot({ index: 0, height: 50, center: 25 }, others)).toEqual({
      index: 0,
      groupKey: null,
    });
    expect(toDropSpot({ index: 0, height: 50, center: 54 }, others)).toEqual({
      index: 0,
      groupKey: null,
    });
  });

  it('changes places with the steps that it passes on the way down and on the way up', () => {
    const others = [
      { height: 50, groupKey: null },
      { height: 50, groupKey: null },
    ];

    expect(toDropSpot({ index: 0, height: 50, center: 60 }, others)).toEqual({
      index: 1,
      groupKey: null,
    });
    expect(toDropSpot({ index: 0, height: 50, center: 125 }, others)).toEqual({
      index: 2,
      groupKey: null,
    });
    expect(toDropSpot({ index: 2, height: 50, center: 25 }, others)).toEqual({
      index: 0,
      groupKey: null,
    });
  });

  it('goes into the group from the first three quarters of its row on the way down', () => {
    const others = [
      { height: 50, groupKey: 'circuit' },
      { height: 50, groupKey: null },
    ];

    expect(
      [51, 70, 87].map(center => toDropSpot({ index: 0, height: 50, center }, others))
    ).toEqual([
      { index: 0, groupKey: 'circuit' },
      { index: 0, groupKey: 'circuit' },
      { index: 0, groupKey: 'circuit' },
    ]);
    expect(toDropSpot({ index: 0, height: 50, center: 90 }, others)).toEqual({
      index: 1,
      groupKey: null,
    });
  });

  it('goes into the group from the last three quarters of its row on the way up', () => {
    const others = [
      { height: 50, groupKey: null },
      { height: 50, groupKey: 'circuit' },
    ];

    expect(
      [99, 80, 63].map(center => toDropSpot({ index: 2, height: 50, center }, others))
    ).toEqual([
      { index: 2, groupKey: 'circuit' },
      { index: 2, groupKey: 'circuit' },
      { index: 2, groupKey: 'circuit' },
    ]);
    expect(toDropSpot({ index: 2, height: 50, center: 60 }, others)).toEqual({
      index: 1,
      groupKey: null,
    });
  });

  it('goes to the end when it is dragged below every row', () => {
    const others = [{ height: 50, groupKey: 'circuit' }];

    expect(toDropSpot({ index: 0, height: 50, center: 400 }, others)).toEqual({
      index: 1,
      groupKey: null,
    });
  });
});
